import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadLocalEnv } from "./env.mjs";
import { audit, createDatabase, now } from "./db.mjs";
import {
  clearSessionCookie,
  cookieIsSecure,
  createSession,
  getSessionUser,
  hashPassword,
  hashToken,
  readSessionToken,
  setSessionCookie,
  verifyPassword,
} from "./security.mjs";

const serverDirectory = fileURLToPath(new URL(".", import.meta.url));
loadLocalEnv();
const maxJsonBytes = 1024 * 1024;
const maxImageBytes = 5 * 1024 * 1024;
const smtpConnectionTimeoutMs = 10_000;
const smtpGreetingTimeoutMs = 10_000;
const smtpSocketTimeoutMs = 15_000;
const smtpSendTimeoutMs = 30_000;
const imageTypes = new Map([
  ["image/jpeg", { extension: ".jpg", signature: (buffer) => buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff }],
  ["image/png", { extension: ".png", signature: (buffer) => buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) }],
  ["image/webp", { extension: ".webp", signature: (buffer) => buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP" }],
]);

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  response.end(body);
}

async function readJson(request) {
  if (!request.headers["content-type"]?.toLowerCase().startsWith("application/json")) {
    throw new HttpError(415, "Content-Type must be application/json.");
  }
  const declaredLength = Number(request.headers["content-length"] ?? 0);
  if (declaredLength > maxJsonBytes) throw new HttpError(413, "Request body is too large.");

  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > maxJsonBytes) throw new HttpError(413, "Request body is too large.");
    chunks.push(chunk);
  }
  if (length === 0) throw new HttpError(400, "A JSON request body is required.");
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!body || Array.isArray(body) || typeof body !== "object") {
      throw new HttpError(400, "The JSON request body must be an object.");
    }
    return body;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "The request body contains invalid JSON.");
  }
}

function cleanText(value, field, { required = false, max = 5000, min = 0 } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new HttpError(400, `${field} is required.`);
    return "";
  }
  if (typeof value !== "string") throw new HttpError(400, `${field} must be text.`);
  const text = value.trim();
  if (required && text.length < Math.max(min, 1)) throw new HttpError(400, `${field} is required.`);
  if (text.length < min) throw new HttpError(400, `${field} must be at least ${min} characters.`);
  if (text.length > max) throw new HttpError(400, `${field} must be ${max} characters or fewer.`);
  return text;
}

function normalizeEmail(value) {
  const email = cleanText(value, "Email", { required: true, max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Enter a valid email address.");
  return email;
}

function normalizePhone(value) {
  const phone = cleanText(value, "Phone number", { required: true, max: 32, min: 7 });
  if (!/^[+()\d.\-\s]+$/.test(phone) || !/\d{7,}/.test(phone)) {
    throw new HttpError(400, "Enter a valid phone number.");
  }
  return phone;
}

async function passwordHashFromInput(value) {
  if (typeof value !== "string" || value.length < 12 || value.length > 256) {
    throw new HttpError(400, "Password must be between 12 and 256 characters.");
  }
  return hashPassword(value);
}

function validPrice(value, field, { optional = false } = {}) {
  if (optional && (value === null || value === undefined || value === "")) return null;
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > 1_000_000_000
    || Math.abs(Math.round(amount * 100) - amount * 100) > 1e-8) {
    throw new HttpError(400, `${field} must be a non-negative amount with at most two decimal places.`);
  }
  return Math.round(amount * 100);
}

function validDate(value, field) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new HttpError(400, `${field} must be a date in YYYY-MM-DD format.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, `${field} is not a valid date.`);
  }
  return value;
}

function parseJson(value, fallback = {}) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role,
    permissions: user.permissions,
  };
}

function getVehicle(database, id, includeUnavailable = false) {
  const row = database.prepare(`
    SELECT * FROM vehicles WHERE id = ? ${includeUnavailable ? "" : "AND status = 'available'"}
  `).get(id);
  if (!row) return null;
  const images = database.prepare(`
    SELECT id, '/uploads/' || storage_key AS url, alt_text AS altText, sort_order AS sortOrder
    FROM vehicle_images WHERE vehicle_id = ? ORDER BY sort_order, created_at
  `).all(id);
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    make: row.make,
    model: row.model,
    year: row.year,
    bodyType: row.body_type,
    description: row.description,
    price: row.price_cents === null ? null : row.price_cents / 100,
    currency: row.currency,
    specifications: parseJson(row.specifications_json),
    rentalRates: parseJson(row.rental_rates_json),
    status: row.status,
    images,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function listVehicles(database, searchParams, { includeAll = false } = {}) {
  const conditions = [];
  const values = [];
  const kind = searchParams.get("kind");
  if (kind && ["new", "used", "rental"].includes(kind)) {
    conditions.push("kind = ?");
    values.push(kind);
  } else if (kind) {
    throw new HttpError(400, "Vehicle kind must be new, used, or rental.");
  }
  const status = searchParams.get("status");
  if (includeAll) {
    if (status) {
      if (!["draft", "available", "reserved", "sold", "unavailable"].includes(status)) {
        throw new HttpError(400, "Unknown vehicle status.");
      }
      conditions.push("status = ?");
      values.push(status);
    }
  } else {
    conditions.push("status = 'available'");
  }
  const make = searchParams.get("make");
  if (make) {
    conditions.push("lower(make) = lower(?)");
    values.push(cleanText(make, "Make", { max: 80 }));
  }
  const bodyType = searchParams.get("bodyType");
  if (bodyType) {
    conditions.push("lower(body_type) = lower(?)");
    values.push(cleanText(bodyType, "Body type", { max: 80 }));
  }
  const search = searchParams.get("q");
  if (search) {
    const escaped = cleanText(search, "Search", { max: 100 }).replace(/[\\%_]/g, "\\$&");
    conditions.push("(title LIKE ? ESCAPE '\\' OR make LIKE ? ESCAPE '\\' OR model LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')");
    values.push(`%${escaped}%`, `%${escaped}%`, `%${escaped}%`, `%${escaped}%`);
  }
  const minPrice = searchParams.get("minPrice");
  const maxPrice = searchParams.get("maxPrice");
  if (minPrice !== null) {
    conditions.push("price_cents >= ?");
    values.push(validPrice(minPrice, "Minimum price"));
  }
  if (maxPrice !== null) {
    conditions.push("price_cents <= ?");
    values.push(validPrice(maxPrice, "Maximum price"));
  }

  const sortOptions = {
    newest: "created_at DESC",
    price_asc: "price_cents ASC",
    price_desc: "price_cents DESC",
    year_desc: "year DESC, created_at DESC",
  };
  const sort = searchParams.get("sort") ?? "newest";
  if (!sortOptions[sort]) throw new HttpError(400, "Unknown sort option.");
  const page = Math.max(1, Math.min(10000, Number(searchParams.get("page") ?? 1) || 1));
  const pageSize = Math.max(1, Math.min(100, Number(searchParams.get("limit") ?? 24) || 24));
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const total = database.prepare(`SELECT COUNT(*) AS count FROM vehicles ${whereClause}`).get(...values).count;
  const rows = database.prepare(`
    SELECT id FROM vehicles ${whereClause}
    ORDER BY ${sortOptions[sort]}
    LIMIT ? OFFSET ?
  `).all(...values, pageSize, (page - 1) * pageSize);
  return {
    items: rows.map((row) => getVehicle(database, row.id, true)),
    pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
  };
}

function validateSpecifications(value) {
  if (value === undefined || value === null) return {};
  if (Array.isArray(value) || typeof value !== "object") {
    throw new HttpError(400, "Specifications must be an object of labels and values.");
  }
  const entries = Object.entries(value);
  if (entries.length > 50) throw new HttpError(400, "A vehicle may have at most 50 specifications.");
  return Object.fromEntries(entries.map(([key, specValue]) => [
    cleanText(key, "Specification name", { required: true, max: 60 }),
    cleanText(String(specValue), "Specification value", { required: true, max: 200 }),
  ]));
}

function validateRentalRates(value) {
  if (value === undefined || value === null) return {};
  if (Array.isArray(value) || typeof value !== "object") {
    throw new HttpError(400, "Rental rates must be an object.");
  }
  const rates = {};
  for (const key of ["daily", "weekly", "monthly"]) {
    if (value[key] !== undefined && value[key] !== null && value[key] !== "") {
      rates[key] = validPrice(value[key], `${key} rental rate`);
    }
  }
  return rates;
}

function validateVehicle(input, existing = null) {
  const get = (key, fallback) => input[key] === undefined ? fallback : input[key];
  const kind = get("kind", existing?.kind);
  if (!["new", "used", "rental"].includes(kind)) throw new HttpError(400, "Vehicle kind must be new, used, or rental.");
  const status = get("status", existing?.status ?? "draft");
  if (!["draft", "available", "reserved", "sold", "unavailable"].includes(status)) {
    throw new HttpError(400, "Unknown vehicle status.");
  }
  const yearValue = get("year", existing?.year);
  const year = Number(yearValue);
  if (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear() + 2) {
    throw new HttpError(400, "Enter a valid vehicle year.");
  }
  const rates = validateRentalRates(get("rentalRates", parseJson(existing?.rental_rates_json)));
  if (kind === "rental" && !rates.daily) {
    throw new HttpError(400, "A daily rental rate is required for a hire vehicle.");
  }
  const currency = cleanText(get("currency", existing?.currency ?? "KES"), "Currency", { required: true, max: 3 }).toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new HttpError(400, "Currency must be a three-letter ISO currency code.");
  return {
    kind,
    title: cleanText(get("title", existing?.title), "Title", { required: true, max: 150 }),
    make: cleanText(get("make", existing?.make), "Make", { required: true, max: 80 }),
    model: cleanText(get("model", existing?.model), "Model", { required: true, max: 100 }),
    year,
    bodyType: cleanText(get("bodyType", existing?.body_type), "Body type", { required: true, max: 80 }),
    description: cleanText(get("description", existing?.description ?? ""), "Description", { max: 5000 }),
    priceCents: validPrice(
      get("price", existing ? (existing.price_cents === null ? null : existing.price_cents / 100) : null),
      "Price",
      { optional: true },
    ),
    currency,
    specifications: validateSpecifications(get("specifications", parseJson(existing?.specifications_json))),
    rentalRates: Object.fromEntries(Object.entries(rates).map(([key, cents]) => [key, cents / 100])),
    rentalRatesCents: rates,
    status,
  };
}

function recordNotification({ recipient, userId, title, message }) {
  const mailSettings = ["SMTP_HOST", "SMTP_FROM"].every((key) => process.env[key]?.trim());
  const destination = recipient ?? process.env.NOTIFICATION_EMAIL?.trim();
  if (!destination || !mailSettings) return { status: "not_configured" };
  return { status: "pending", recipient: destination, userId, title, message };
}

async function deliverNotification(notification) {
  if (notification.status !== "pending") return notification.status;
  const port = Number(process.env.SMTP_PORT ?? 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("SMTP_PORT must be a valid port.");
  const module = await import("nodemailer");
  const nodemailer = module.default ?? module;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    connectionTimeout: smtpConnectionTimeoutMs,
    greetingTimeout: smtpGreetingTimeoutMs,
    socketTimeout: smtpSocketTimeoutMs,
  });
  let timeout;
  try {
    await Promise.race([
      transport.sendMail({
        from: process.env.SMTP_FROM,
        to: notification.recipient,
        subject: notification.title,
        text: notification.message,
      }),
      new Promise((_, reject) => {
        timeout = setTimeout(() => {
          transport.close();
          reject(new Error("SMTP delivery exceeded the 30 second deadline."));
        }, smtpSendTimeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timeout);
    transport.close();
  }
  return "sent";
}

function userFromRequest(database, request) {
  return getSessionUser(database, readSessionToken(request));
}

function requireUser(database, request) {
  const user = userFromRequest(database, request);
  if (!user) throw new HttpError(401, "Please sign in to continue.");
  return user;
}

function requirePermission(database, request, permission) {
  const user = requireUser(database, request);
  if (!user.permissions.includes(permission)) throw new HttpError(403, "You do not have permission to perform this action.");
  return user;
}

function enforceSameOrigin(request, appOrigins) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) return;
  const origin = request.headers.origin;
  if (!origin) return;
  let normalized;
  try {
    normalized = new URL(origin).origin;
  } catch {
    throw new HttpError(403, "Request origin is not allowed.");
  }
  if (!appOrigins.has(normalized)) throw new HttpError(403, "Request origin is not allowed.");
}

function applySecurityHeaders(response, isProduction) {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  );
  if (isProduction) response.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
}

function createRateLimiter() {
  const counters = new Map();
  return (key, limit, windowMs) => {
    const timestamp = Date.now();
    const entry = counters.get(key);
    if (!entry || entry.expiresAt <= timestamp) {
      counters.set(key, { count: 1, expiresAt: timestamp + windowMs });
      if (counters.size > 5000) {
        for (const [storedKey, storedEntry] of counters) {
          if (storedEntry.expiresAt <= timestamp) counters.delete(storedKey);
        }
      }
      return;
    }
    entry.count += 1;
    if (entry.count > limit) throw new HttpError(429, "Too many requests. Please try again later.");
  };
}

function rateLimitKey(request, action) {
  return `${request.socket.remoteAddress ?? "unknown"}:${action}`;
}

function validateImage(buffer, mediaType) {
  const definition = imageTypes.get(mediaType);
  if (!definition || buffer.length < 12 || !definition.signature(buffer)) {
    throw new HttpError(415, "Only valid JPEG, PNG, and WebP images are accepted.");
  }
  return definition.extension;
}

async function readMultipart(request) {
  const contentType = request.headers["content-type"] ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data;")) {
    throw new HttpError(415, "Upload must use multipart/form-data.");
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of request) {
    total += chunk.length;
    if (total > maxImageBytes + 64 * 1024) throw new HttpError(413, "Image exceeds the 5 MB upload limit.");
    chunks.push(chunk);
  }
  const body = Buffer.concat(chunks);
  const formRequest = new Request("http://localhost/upload", {
    method: "POST",
    headers: { "content-type": contentType },
    body,
  });
  let form;
  try {
    form = await formRequest.formData();
  } catch {
    throw new HttpError(400, "The upload form is invalid.");
  }
  const file = form.get("image");
  if (!file || typeof file.arrayBuffer !== "function") throw new HttpError(400, "Choose an image file to upload.");
  if (file.size < 1 || file.size > maxImageBytes) throw new HttpError(413, "Image must be no larger than 5 MB.");
  const buffer = Buffer.from(await file.arrayBuffer());
  return {
    buffer,
    mediaType: file.type,
    altText: cleanText(form.get("altText") ?? "", "Image description", { max: 250 }),
  };
}

function parseStatus(input, allowed, field = "Status") {
  if (!allowed.includes(input)) throw new HttpError(400, `${field} is invalid.`);
  return input;
}

function parseAdminPagination(searchParams) {
  const page = Number(searchParams.get("page") ?? 1);
  const pageSize = Number(searchParams.get("limit") ?? 25);
  if (!Number.isSafeInteger(page) || page < 1 || page > 1_000_000) {
    throw new HttpError(400, "Page must be a positive integer no greater than 1000000.");
  }
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new HttpError(400, "Page size must be an integer between 1 and 100.");
  }
  return { page, pageSize };
}

function adminPagination(total, requested) {
  const pages = Math.ceil(total / requested.pageSize);
  const page = Math.min(requested.page, Math.max(pages, 1));
  return {
    page,
    pageSize: requested.pageSize,
    total,
    pages,
    offset: (page - 1) * requested.pageSize,
  };
}

function formatEnquiry(row) {
  return { id: row.id, name: row.name, email: row.email, phone: row.phone, subject: row.subject, message: row.message, status: row.status, createdAt: row.created_at };
}

function formatBooking(row) {
  return {
    id: row.id,
    vehicleId: row.vehicle_id,
    vehicleTitle: row.vehicle_title ?? "",
    customerName: row.customer_name,
    email: row.email,
    phone: row.phone,
    startDate: row.start_date,
    endDate: row.end_date,
    dailyRate: row.daily_rate_cents / 100,
    total: row.total_cents / 100,
    currency: row.currency,
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at,
  };
}

function formatQuote(row) {
  return {
    id: row.id,
    vehicleId: row.vehicle_id,
    vehicleTitle: row.vehicle_title ?? "",
    configurationId: row.configuration_id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function createAppServer({
  databasePath,
  uploadsPath = process.env.UPLOADS_PATH ?? "uploads",
  publicPath = resolve(serverDirectory, "..", "dist"),
  appOrigins = process.env.APP_ORIGIN ?? "http://localhost:8080,http://127.0.0.1:8080",
  mailer = deliverNotification,
} = {}) {
  const database = createDatabase(databasePath);
  const resolvedUploadsPath = resolve(uploadsPath);
  mkdirSync(resolvedUploadsPath, { recursive: true });
  const allowedOrigins = new Set(appOrigins.split(",").map((origin) => {
    try {
      return new URL(origin.trim()).origin;
    } catch {
      throw new Error(`Invalid APP_ORIGIN entry: ${origin}`);
    }
  }));
  const rateLimit = createRateLimiter();
  const isProduction = process.env.NODE_ENV === "production";
  const sessionCleanup = setInterval(() => {
    const timestamp = now();
    database.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(timestamp);
    database.prepare("DELETE FROM password_resets WHERE expires_at <= ?").run(timestamp);
  }, 60 * 60 * 1000);
  sessionCleanup.unref();

  const sendNotification = async (data) => {
    const notification = recordNotification(data);
    if (notification.status !== "pending") return notification.status;
    try {
      return await mailer(notification);
    } catch (error) {
      console.error("Email notification failed after the request was saved:", error.message);
      return "failed";
    }
  };

  const server = createServer(async (request, response) => {
    applySecurityHeaders(response, isProduction);
    const startedAt = Date.now();
    try {
      const requestUrl = new URL(request.url ?? "/", "http://localhost");
      const pathname = requestUrl.pathname;
      if (pathname.startsWith("/api/")) {
        enforceSameOrigin(request, allowedOrigins);
        await routeApi(request, response, pathname, requestUrl.searchParams);
      } else {
        serveStatic(request, response, pathname, publicPath, resolvedUploadsPath);
      }
    } catch (error) {
      if (response.headersSent) {
        response.destroy(error);
      } else {
        const status = error instanceof HttpError ? error.status : 500;
        if (status === 500) console.error("Unhandled API error:", error);
        sendJson(response, status, {
          error: {
            message: status === 500 ? "An unexpected server error occurred." : error.message,
            ...(error.details ? { details: error.details } : {}),
          },
        });
      }
    } finally {
      if (request.url?.startsWith("/api/")) {
        console.info(`${request.method} ${request.url.split("?")[0]} ${response.statusCode || 200} ${Date.now() - startedAt}ms`);
      }
    }
  });

  async function routeApi(request, response, pathname, searchParams) {
    const method = request.method ?? "GET";
    const user = userFromRequest(database, request);
    const secureCookie = cookieIsSecure();

    if (pathname === "/api/health" && method === "GET") {
      return sendJson(response, 200, { status: "ok", database: "connected" });
    }

    if (pathname === "/api/auth/me" && method === "GET") {
      return sendJson(response, 200, { user: user ? publicUser(user) : null });
    }

    if (pathname === "/api/auth/register" && method === "POST") {
      rateLimit(rateLimitKey(request, "register"), 8, 60 * 60 * 1000);
      const body = await readJson(request);
      const fullName = cleanText(body.fullName, "Full name", { required: true, min: 2, max: 120 });
      const email = normalizeEmail(body.email);
      const phone = body.phone ? normalizePhone(body.phone) : "";
      const passwordHash = await passwordHashFromInput(body.password);
      const id = randomUUID();
      const createdAt = now();
      try {
        database.prepare(`
          INSERT INTO users (id, email, full_name, phone, password_hash, role_id, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, 'role-customer', ?, ?)
        `).run(id, email, fullName, phone, passwordHash, createdAt, createdAt);
      } catch (error) {
        if (error.code === "ERR_SQLITE_CONSTRAINT_UNIQUE") throw new HttpError(409, "An account already exists for that email.");
        throw error;
      }
      const session = createSession(database, id);
      setSessionCookie(response, session.token, secureCookie);
      audit(database, id, "account.register", "user", id);
      return sendJson(response, 201, { user: publicUser(getSessionUser(database, session.token)) });
    }

    if (pathname === "/api/auth/login" && method === "POST") {
      rateLimit(rateLimitKey(request, "login"), 10, 15 * 60 * 1000);
      const body = await readJson(request);
      const email = normalizeEmail(body.email);
      const password = typeof body.password === "string" ? body.password : "";
      const row = database.prepare(`
        SELECT users.id, users.password_hash, users.is_active
        FROM users WHERE users.email = ?
      `).get(email);
      const passwordValid = await verifyPassword(password, row?.password_hash);
      if (!row || row.is_active !== 1 || !passwordValid) {
        throw new HttpError(401, "Email or password is incorrect.");
      }
      const session = createSession(database, row.id);
      setSessionCookie(response, session.token, secureCookie);
      audit(database, row.id, "account.login", "user", row.id);
      return sendJson(response, 200, { user: publicUser(getSessionUser(database, session.token)) });
    }

    if (pathname === "/api/auth/logout" && method === "POST") {
      const token = readSessionToken(request);
      if (token) database.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
      clearSessionCookie(response, secureCookie);
      return sendJson(response, 200, { success: true });
    }

    if (pathname === "/api/auth/password-reset/request" && method === "POST") {
      rateLimit(rateLimitKey(request, "password-reset"), 5, 60 * 60 * 1000);
      const body = await readJson(request);
      const email = normalizeEmail(body.email);
      const emailConfigured = ["SMTP_HOST", "SMTP_FROM"].every((key) => process.env[key]?.trim());
      if (!emailConfigured) {
        return sendJson(response, 503, { error: { message: "Password reset delivery is not configured. Please contact the dealership." } });
      }
      const account = database.prepare("SELECT id, email FROM users WHERE email = ? AND is_active = 1").get(email);
      if (account) {
        const token = randomBytes(32).toString("base64url");
        const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
        database.prepare("DELETE FROM password_resets WHERE user_id = ?").run(account.id);
        database.prepare(`
          INSERT INTO password_resets (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)
        `).run(hashToken(token), account.id, expiresAt, now());
        const origin = [...allowedOrigins][0];
        const emailStatus = await sendNotification({
          recipient: account.email,
          userId: account.id,
          title: "Reset your Jolu Automobile password",
          message: `Use this link within 30 minutes to reset your password: ${origin}/password-reset?token=${encodeURIComponent(token)}`,
        });
        if (emailStatus !== "sent") {
          database.prepare("DELETE FROM password_resets WHERE user_id = ?").run(account.id);
          return sendJson(response, 503, { error: { message: "Password reset email could not be sent. Please contact the dealership." } });
        }
      }
      return sendJson(response, 200, { message: "If an active account exists for that email, a reset link has been sent." });
    }

    if (pathname === "/api/auth/password-reset/confirm" && method === "POST") {
      rateLimit(rateLimitKey(request, "password-reset-confirm"), 8, 60 * 60 * 1000);
      const body = await readJson(request);
      const token = cleanText(body.token, "Reset token", { required: true, max: 100 });
      const passwordHash = await passwordHashFromInput(body.password);
      const tokenHash = hashToken(token);
      const reset = database.prepare(`
        SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > ?
      `).get(tokenHash, now());
      if (!reset) throw new HttpError(400, "This reset link is invalid or has expired.");
      database.exec("BEGIN IMMEDIATE");
      try {
        database.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
          .run(passwordHash, now(), reset.user_id);
        database.prepare("DELETE FROM password_resets WHERE user_id = ?").run(reset.user_id);
        database.prepare("DELETE FROM sessions WHERE user_id = ?").run(reset.user_id);
        audit(database, reset.user_id, "account.password_reset", "user", reset.user_id);
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
      return sendJson(response, 200, { message: "Your password has been reset. Sign in with your new password." });
    }

    if (pathname === "/api/vehicles" && method === "GET") {
      return sendJson(response, 200, listVehicles(database, searchParams));
    }

    if (pathname === "/api/configuration-options" && method === "GET") {
      const options = database.prepare(`
        SELECT id, group_name AS groupName, name, description, price_cents / 100.0 AS price, sort_order AS sortOrder
        FROM configuration_options WHERE enabled = 1 ORDER BY group_name, sort_order, name
      `).all();
      return sendJson(response, 200, { items: options });
    }

    if (pathname === "/api/content" && method === "GET") {
      const content = database.prepare("SELECT content_key, content_value FROM site_content").all();
      return sendJson(response, 200, {
        content: Object.fromEntries(content.map((entry) => [entry.content_key, entry.content_value])),
      });
    }

    if (pathname === "/api/enquiries" && method === "POST") {
      rateLimit(rateLimitKey(request, "enquiry"), 20, 60 * 60 * 1000);
      const body = await readJson(request);
      const userId = user?.id ?? null;
      const id = randomUUID();
      const createdAt = now();
      const name = cleanText(body.name, "Name", { required: true, min: 2, max: 120 });
      const email = normalizeEmail(body.email);
      const phone = normalizePhone(body.phone);
      const subject = cleanText(body.subject ?? "General enquiry", "Subject", { required: true, max: 150 });
      const message = cleanText(body.message, "Message", { required: true, min: 10, max: 5000 });
      database.prepare(`
        INSERT INTO enquiries (id, user_id, name, email, phone, subject, message, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)
      `).run(id, userId, name, email, phone, subject, message, createdAt, createdAt);
      const emailStatus = await sendNotification({
        userId,
        title: `Website enquiry: ${subject}`,
        message: `From: ${name}\nEmail: ${email}\nPhone: ${phone}\n\n${message}`,
      });
      return sendJson(response, 201, { enquiry: { id, status: "new" }, notificationEmail: emailStatus });
    }

    if (pathname === "/api/bookings" && method === "POST") {
      rateLimit(rateLimitKey(request, "booking"), 10, 60 * 60 * 1000);
      const body = await readJson(request);
      const vehicle = body.vehicleId ? getVehicle(database, String(body.vehicleId), true) : null;
      if (!vehicle || vehicle.kind !== "rental" || vehicle.status !== "available") {
        throw new HttpError(404, "This rental vehicle is not available.");
      }
      const startDate = validDate(body.startDate, "Start date");
      const endDate = validDate(body.endDate, "End date");
      if (startDate < new Date().toISOString().slice(0, 10)) throw new HttpError(400, "Start date cannot be in the past.");
      if (endDate <= startDate) throw new HttpError(400, "End date must be after the start date.");
      const days = Math.ceil((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86400000);
      if (days > 365) throw new HttpError(400, "A booking cannot exceed 365 days.");
      const ratesCents = Object.fromEntries(Object.entries(vehicle.rentalRates).map(([key, value]) => [key, Math.round(value * 100)]));
      const dailyRate = ratesCents.daily;
      if (!dailyRate) throw new HttpError(409, "This rental vehicle has no daily rate configured.");
      const weeks = Math.floor(days / 7);
      const remainingDays = days % 7;
      const weeklyRate = ratesCents.weekly;
      const dailyTotal = days * dailyRate;
      const weeklyTotal = weeklyRate && weeks > 0 ? weeks * weeklyRate + remainingDays * dailyRate : dailyTotal;
      const monthlyRate = ratesCents.monthly;
      const months = Math.floor(days / 30);
      const remainingAfterMonths = days % 30;
      const monthlyTotal = monthlyRate && months > 0
        ? months * monthlyRate + (weeklyRate
          ? Math.floor(remainingAfterMonths / 7) * weeklyRate + (remainingAfterMonths % 7) * dailyRate
          : remainingAfterMonths * dailyRate)
        : dailyTotal;
      const estimatedTotal = Math.min(dailyTotal, weeklyTotal, monthlyTotal);
      const id = randomUUID();
      const createdAt = now();
      const name = cleanText(body.name, "Name", { required: true, min: 2, max: 120 });
      const email = normalizeEmail(body.email);
      const phone = normalizePhone(body.phone);
      const notes = cleanText(body.notes ?? "", "Notes", { max: 2000 });
      database.exec("BEGIN IMMEDIATE");
      try {
        const overlap = database.prepare(`
          SELECT 1 FROM rental_bookings
          WHERE vehicle_id = ? AND status IN ('pending', 'confirmed')
            AND start_date < ? AND end_date > ?
          LIMIT 1
        `).get(vehicle.id, endDate, startDate);
        if (overlap) throw new HttpError(409, "This vehicle is already requested for dates that overlap your booking.");
        database.prepare(`
          INSERT INTO rental_bookings
            (id, user_id, vehicle_id, customer_name, email, phone, start_date, end_date, daily_rate_cents,
             total_cents, currency, notes, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
        `).run(id, user?.id ?? null, vehicle.id, name, email, phone, startDate, endDate,
          dailyRate, estimatedTotal, vehicle.currency, notes, createdAt, createdAt);
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
      const notificationEmail = await sendNotification({
        userId: user?.id ?? null,
        title: `Rental booking request: ${vehicle.title}`,
        message: `${name} requested ${vehicle.title} from ${startDate} to ${endDate}.\nEmail: ${email}\nPhone: ${phone}`,
      });
      return sendJson(response, 201, {
        booking: { id, status: "pending", estimatedTotal: estimatedTotal / 100, currency: vehicle.currency },
        notificationEmail,
      });
    }

    if (pathname.startsWith("/api/vehicles/") && method === "GET") {
      const id = pathname.slice("/api/vehicles/".length);
      const vehicle = getVehicle(database, id);
      if (!vehicle) throw new HttpError(404, "Vehicle not found.");
      return sendJson(response, 200, { vehicle });
    }

    if (pathname === "/api/configurations" && method === "POST") {
      const customer = requireUser(database, request);
      const body = await readJson(request);
      const vehicle = body.vehicleId ? getVehicle(database, String(body.vehicleId)) : null;
      if (!vehicle || vehicle.kind === "rental" || vehicle.price === null) {
        throw new HttpError(400, "Choose an available vehicle with a listed price.");
      }
      if (!Array.isArray(body.optionIds) || body.optionIds.length > 50) {
        throw new HttpError(400, "Choose valid configuration options.");
      }
      const optionIds = [...new Set(body.optionIds.map((id) => cleanText(id, "Option", { required: true, max: 80 })))];
      const optionRows = optionIds.length
        ? database.prepare(`SELECT id, name, price_cents FROM configuration_options WHERE enabled = 1 AND id IN (${optionIds.map(() => "?").join(",")})`).all(...optionIds)
        : [];
      if (optionRows.length !== optionIds.length) throw new HttpError(400, "One or more selected options are no longer available.");
      const optionTotal = optionRows.reduce((total, option) => total + option.price_cents, 0);
      const priceCents = Math.round(vehicle.price * 100) + optionTotal;
      const id = randomUUID();
      const createdAt = now();
      database.prepare(`
        INSERT INTO configurations (id, user_id, vehicle_id, selected_options_json, price_cents, currency, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, customer.id, vehicle.id, JSON.stringify(optionRows.map((option) => ({ id: option.id, name: option.name }))),
        priceCents, vehicle.currency, createdAt, createdAt);
      return sendJson(response, 201, { configuration: { id, vehicleId: vehicle.id, selectedOptions: optionRows, price: priceCents / 100, currency: vehicle.currency } });
    }

    if (pathname === "/api/quotes" && method === "POST") {
      const customer = requireUser(database, request);
      const body = await readJson(request);
      const configurationId = body.configurationId ? cleanText(body.configurationId, "Configuration", { max: 80 }) : null;
      let vehicleId = body.vehicleId ? cleanText(body.vehicleId, "Vehicle", { max: 80 }) : null;
      if (configurationId) {
        const configuration = database.prepare("SELECT vehicle_id FROM configurations WHERE id = ? AND user_id = ?").get(configurationId, customer.id);
        if (!configuration) throw new HttpError(404, "Saved configuration not found.");
        vehicleId = configuration.vehicle_id;
      }
      const vehicle = vehicleId ? getVehicle(database, vehicleId) : null;
      if (!vehicle || vehicle.kind === "rental") throw new HttpError(400, "Choose a vehicle available for sale.");
      const id = randomUUID();
      const createdAt = now();
      const name = cleanText(body.name ?? customer.fullName, "Name", { required: true, max: 120 });
      const email = normalizeEmail(body.email ?? customer.email);
      const phone = normalizePhone(body.phone);
      const message = cleanText(body.message ?? "", "Message", { max: 2000 });
      database.prepare(`
        INSERT INTO quote_requests
          (id, user_id, vehicle_id, configuration_id, name, email, phone, message, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, customer.id, vehicle.id, configurationId, name, email, phone, message, createdAt, createdAt);
      const notificationEmail = await sendNotification({
        userId: customer.id,
        title: `Quote request: ${vehicle.title}`,
        message: `${name} requested a quote for ${vehicle.title}.\nEmail: ${email}\nPhone: ${phone}\n${message}`,
      });
      return sendJson(response, 201, { quote: { id, status: "new" }, notificationEmail });
    }

    if (pathname.startsWith("/api/me/")) {
      const customer = requireUser(database, request);
      const resource = pathname.slice("/api/me/".length);
      if (resource === "profile" && method === "PATCH") {
        const body = await readJson(request);
        const fullName = cleanText(body.fullName, "Full name", { required: true, min: 2, max: 120 });
        const phone = body.phone === undefined || body.phone === "" ? "" : normalizePhone(body.phone);
        database.prepare("UPDATE users SET full_name = ?, phone = ?, updated_at = ? WHERE id = ?")
          .run(fullName, phone, now(), customer.id);
        audit(database, customer.id, "account.profile_update", "user", customer.id);
        return sendJson(response, 200, { user: publicUser(getSessionUser(database, readSessionToken(request))) });
      }
      if (method !== "GET") throw new HttpError(405, "Method not allowed.");
      if (resource === "enquiries") {
        const rows = database.prepare("SELECT * FROM enquiries WHERE user_id = ? ORDER BY created_at DESC").all(customer.id);
        return sendJson(response, 200, { items: rows.map(formatEnquiry) });
      }
      if (resource === "bookings") {
        const rows = database.prepare(`
          SELECT rental_bookings.*, vehicles.title AS vehicle_title FROM rental_bookings
          JOIN vehicles ON vehicles.id = rental_bookings.vehicle_id
          WHERE rental_bookings.user_id = ? ORDER BY rental_bookings.created_at DESC
        `).all(customer.id);
        return sendJson(response, 200, { items: rows.map(formatBooking) });
      }
      if (resource === "quotes") {
        const rows = database.prepare(`
          SELECT quote_requests.*, vehicles.title AS vehicle_title FROM quote_requests
          JOIN vehicles ON vehicles.id = quote_requests.vehicle_id
          WHERE quote_requests.user_id = ? ORDER BY quote_requests.created_at DESC
        `).all(customer.id);
        return sendJson(response, 200, { items: rows.map(formatQuote) });
      }
      if (resource === "configurations") {
        const items = database.prepare(`
          SELECT configurations.*, vehicles.title AS vehicle_title, vehicles.make, vehicles.model
          FROM configurations JOIN vehicles ON vehicles.id = configurations.vehicle_id
          WHERE configurations.user_id = ? ORDER BY configurations.updated_at DESC
        `).all(customer.id).map((row) => ({
          id: row.id, vehicleId: row.vehicle_id, vehicleTitle: row.vehicle_title,
          make: row.make, model: row.model, price: row.price_cents / 100, currency: row.currency,
          selectedOptions: parseJson(row.selected_options_json, []), createdAt: row.created_at,
        }));
        return sendJson(response, 200, { items });
      }
      throw new HttpError(404, "Customer resource not found.");
    }

    if (pathname.startsWith("/api/admin/")) {
      await routeAdmin(request, response, pathname, searchParams);
      return;
    }

    throw new HttpError(404, "API endpoint not found.");
  }

  async function routeAdmin(request, response, pathname, searchParams) {
    const method = request.method ?? "GET";
    const permissionFor = {
      dashboard: "dashboard:read",
      vehicles: "vehicles:write",
      enquiries: method === "GET" ? "enquiries:read" : "enquiries:write",
      bookings: method === "GET" ? "bookings:read" : "bookings:write",
      quotes: method === "GET" ? "quotes:read" : "quotes:write",
      users: method === "GET" ? "users:read" : "users:write",
      "configuration-options": "options:write",
      content: method === "GET" ? "dashboard:read" : "content:write",
    };
    const section = pathname.split("/")[3];
    const permission = permissionFor[section];
    if (!permission) throw new HttpError(404, "Admin endpoint not found.");
    const actor = requirePermission(database, request, permission);

    if (pathname === "/api/admin/dashboard" && method === "GET") {
      const count = (table, where = "") => database.prepare(`SELECT COUNT(*) AS count FROM ${table} ${where}`).get().count;
      const recentEnquiries = database.prepare("SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 5").all();
      const recentBookings = database.prepare(`
        SELECT rental_bookings.*, vehicles.title AS vehicle_title FROM rental_bookings
        JOIN vehicles ON vehicles.id = rental_bookings.vehicle_id
        ORDER BY rental_bookings.created_at DESC LIMIT 5
      `).all();
      return sendJson(response, 200, {
        summary: {
          vehicles: count("vehicles", "WHERE status = 'available'"),
          enquiries: count("enquiries", "WHERE status IN ('new', 'in_progress')"),
          bookings: count("rental_bookings", "WHERE status IN ('pending', 'confirmed')"),
          quotes: count("quote_requests", "WHERE status IN ('new', 'in_progress', 'quoted')"),
          customers: count("users", "WHERE role_id = 'role-customer' AND is_active = 1"),
        },
        recentEnquiries: recentEnquiries.map(formatEnquiry),
        recentBookings: recentBookings.map(formatBooking),
      });
    }

    if (pathname === "/api/admin/vehicles" && method === "GET") {
      return sendJson(response, 200, listVehicles(database, searchParams, { includeAll: true }));
    }

    if (pathname === "/api/admin/vehicles" && method === "POST") {
      const body = await readJson(request);
      const vehicle = validateVehicle(body);
      const id = randomUUID();
      const timestamp = now();
      database.prepare(`
        INSERT INTO vehicles
          (id, kind, title, make, model, year, body_type, description, price_cents, currency, specifications_json,
           rental_rates_json, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, vehicle.kind, vehicle.title, vehicle.make, vehicle.model, vehicle.year, vehicle.bodyType,
        vehicle.description, vehicle.priceCents, vehicle.currency, JSON.stringify(vehicle.specifications),
        JSON.stringify(vehicle.rentalRates), vehicle.status, timestamp, timestamp);
      audit(database, actor.id, "vehicle.create", "vehicle", id);
      return sendJson(response, 201, { vehicle: getVehicle(database, id, true) });
    }

    const vehicleMatch = pathname.match(/^\/api\/admin\/vehicles\/([0-9a-f-]{36})$/i);
    if (vehicleMatch && method === "PATCH") {
      const existing = database.prepare("SELECT * FROM vehicles WHERE id = ?").get(vehicleMatch[1]);
      if (!existing) throw new HttpError(404, "Vehicle not found.");
      const vehicle = validateVehicle(await readJson(request), existing);
      database.prepare(`
        UPDATE vehicles SET kind = ?, title = ?, make = ?, model = ?, year = ?, body_type = ?, description = ?,
          price_cents = ?, currency = ?, specifications_json = ?, rental_rates_json = ?, status = ?, updated_at = ?
        WHERE id = ?
      `).run(vehicle.kind, vehicle.title, vehicle.make, vehicle.model, vehicle.year, vehicle.bodyType,
        vehicle.description, vehicle.priceCents, vehicle.currency, JSON.stringify(vehicle.specifications),
        JSON.stringify(vehicle.rentalRates), vehicle.status, now(), existing.id);
      audit(database, actor.id, "vehicle.update", "vehicle", existing.id, { status: vehicle.status });
      return sendJson(response, 200, { vehicle: getVehicle(database, existing.id, true) });
    }

    if (vehicleMatch && method === "DELETE") {
      const result = database.prepare("UPDATE vehicles SET status = 'unavailable', updated_at = ? WHERE id = ?")
        .run(now(), vehicleMatch[1]);
      if (result.changes === 0) throw new HttpError(404, "Vehicle not found.");
      audit(database, actor.id, "vehicle.archive", "vehicle", vehicleMatch[1]);
      return sendJson(response, 200, { success: true });
    }

    const uploadMatch = pathname.match(/^\/api\/admin\/vehicles\/([0-9a-f-]{36})\/images$/i);
    if (uploadMatch && method === "POST") {
      const vehicle = database.prepare("SELECT id FROM vehicles WHERE id = ?").get(uploadMatch[1]);
      if (!vehicle) throw new HttpError(404, "Vehicle not found.");
      const image = await readMultipart(request);
      const extension = validateImage(image.buffer, image.mediaType);
      const storageKey = `${randomUUID()}${extension}`;
      const imagePath = join(resolvedUploadsPath, storageKey);
      const imageId = randomUUID();
      try {
        const { writeFileSync } = await import("node:fs");
        writeFileSync(imagePath, image.buffer, { flag: "wx" });
        database.prepare(`
          INSERT INTO vehicle_images (id, vehicle_id, storage_key, alt_text, sort_order, created_at)
          VALUES (?, ?, ?, ?, COALESCE((SELECT MAX(sort_order) + 1 FROM vehicle_images WHERE vehicle_id = ?), 0), ?)
        `).run(imageId, vehicle.id, storageKey, image.altText, vehicle.id, now());
      } catch (error) {
        if (existsSync(imagePath)) unlinkSync(imagePath);
        throw error;
      }
      audit(database, actor.id, "vehicle.image_upload", "vehicle", vehicle.id, { imageId });
      return sendJson(response, 201, { image: { id: imageId, url: `/uploads/${storageKey}`, altText: image.altText } });
    }

    const deleteImageMatch = pathname.match(/^\/api\/admin\/vehicles\/([0-9a-f-]{36})\/images\/([0-9a-f-]{36})$/i);
    if (deleteImageMatch && method === "DELETE") {
      const image = database.prepare("SELECT id, storage_key FROM vehicle_images WHERE id = ? AND vehicle_id = ?")
        .get(deleteImageMatch[2], deleteImageMatch[1]);
      if (!image) throw new HttpError(404, "Vehicle image not found.");
      database.prepare("DELETE FROM vehicle_images WHERE id = ?").run(image.id);
      const imagePath = resolve(resolvedUploadsPath, image.storage_key);
      if (imagePath.startsWith(`${resolvedUploadsPath}${sep}`) && existsSync(imagePath)) unlinkSync(imagePath);
      audit(database, actor.id, "vehicle.image_delete", "vehicle", deleteImageMatch[1], { imageId: image.id });
      return sendJson(response, 200, { success: true });
    }

    if (pathname === "/api/admin/enquiries" && method === "GET") {
      const requestedPage = parseAdminPagination(searchParams);
      const status = searchParams.get("status");
      const filterStatus = status ? parseStatus(status, ["new", "in_progress", "resolved", "closed"]) : null;
      const whereClause = filterStatus ? "WHERE status = ?" : "";
      const filterValues = filterStatus ? [filterStatus] : [];
      const total = database.prepare(`SELECT COUNT(*) AS count FROM enquiries ${whereClause}`).get(...filterValues).count;
      const pagination = adminPagination(total, requestedPage);
      const rows = database.prepare(`
        SELECT * FROM enquiries ${whereClause}
        ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?
      `).all(...filterValues, pagination.pageSize, pagination.offset);
      const { offset, ...pageInfo } = pagination;
      return sendJson(response, 200, { items: rows.map(formatEnquiry), pagination: pageInfo });
    }

    const enquiryMatch = pathname.match(/^\/api\/admin\/enquiries\/([0-9a-f-]{36})$/i);
    if (enquiryMatch && method === "PATCH") {
      const body = await readJson(request);
      const status = parseStatus(body.status, ["new", "in_progress", "resolved", "closed"]);
      const result = database.prepare("UPDATE enquiries SET status = ?, updated_at = ? WHERE id = ?")
        .run(status, now(), enquiryMatch[1]);
      if (!result.changes) throw new HttpError(404, "Enquiry not found.");
      audit(database, actor.id, "enquiry.status", "enquiry", enquiryMatch[1], { status });
      return sendJson(response, 200, { id: enquiryMatch[1], status });
    }

    if (pathname === "/api/admin/bookings" && method === "GET") {
      const requestedPage = parseAdminPagination(searchParams);
      const total = database.prepare("SELECT COUNT(*) AS count FROM rental_bookings").get().count;
      const pagination = adminPagination(total, requestedPage);
      const rows = database.prepare(`
        SELECT rental_bookings.*, vehicles.title AS vehicle_title FROM rental_bookings
        JOIN vehicles ON vehicles.id = rental_bookings.vehicle_id
        ORDER BY rental_bookings.created_at DESC, rental_bookings.id DESC LIMIT ? OFFSET ?
      `).all(pagination.pageSize, pagination.offset);
      const { offset, ...pageInfo } = pagination;
      return sendJson(response, 200, { items: rows.map(formatBooking), pagination: pageInfo });
    }

    const bookingMatch = pathname.match(/^\/api\/admin\/bookings\/([0-9a-f-]{36})$/i);
    if (bookingMatch && method === "PATCH") {
      const body = await readJson(request);
      const status = parseStatus(body.status, ["pending", "confirmed", "rejected", "cancelled", "completed"]);
      const booking = database.prepare("SELECT vehicle_id, start_date, end_date FROM rental_bookings WHERE id = ?")
        .get(bookingMatch[1]);
      if (!booking) throw new HttpError(404, "Booking not found.");
      if (status === "confirmed") {
        database.exec("BEGIN IMMEDIATE");
        try {
          const overlap = database.prepare(`
            SELECT 1 FROM rental_bookings
            WHERE vehicle_id = ? AND id <> ? AND status IN ('pending', 'confirmed')
              AND start_date < ? AND end_date > ?
            LIMIT 1
          `).get(booking.vehicle_id, bookingMatch[1], booking.end_date, booking.start_date);
          if (overlap) throw new HttpError(409, "This vehicle already has an overlapping pending or confirmed booking.");
          database.prepare("UPDATE rental_bookings SET status = ?, updated_at = ? WHERE id = ?")
            .run(status, now(), bookingMatch[1]);
          audit(database, actor.id, "booking.status", "booking", bookingMatch[1], { status });
          database.exec("COMMIT");
        } catch (error) {
          database.exec("ROLLBACK");
          throw error;
        }
      } else {
        database.prepare("UPDATE rental_bookings SET status = ?, updated_at = ? WHERE id = ?")
          .run(status, now(), bookingMatch[1]);
        audit(database, actor.id, "booking.status", "booking", bookingMatch[1], { status });
      }
      return sendJson(response, 200, { id: bookingMatch[1], status });
    }

    if (pathname === "/api/admin/quotes" && method === "GET") {
      const requestedPage = parseAdminPagination(searchParams);
      const total = database.prepare("SELECT COUNT(*) AS count FROM quote_requests").get().count;
      const pagination = adminPagination(total, requestedPage);
      const rows = database.prepare(`
        SELECT quote_requests.*, vehicles.title AS vehicle_title FROM quote_requests
        JOIN vehicles ON vehicles.id = quote_requests.vehicle_id
        ORDER BY quote_requests.created_at DESC, quote_requests.id DESC LIMIT ? OFFSET ?
      `).all(pagination.pageSize, pagination.offset);
      const { offset, ...pageInfo } = pagination;
      return sendJson(response, 200, { items: rows.map(formatQuote), pagination: pageInfo });
    }

    const quoteMatch = pathname.match(/^\/api\/admin\/quotes\/([0-9a-f-]{36})$/i);
    if (quoteMatch && method === "PATCH") {
      const body = await readJson(request);
      const status = parseStatus(body.status, ["new", "in_progress", "quoted", "accepted", "declined", "closed"]);
      const result = database.prepare("UPDATE quote_requests SET status = ?, updated_at = ? WHERE id = ?")
        .run(status, now(), quoteMatch[1]);
      if (!result.changes) throw new HttpError(404, "Quote request not found.");
      audit(database, actor.id, "quote.status", "quote", quoteMatch[1], { status });
      return sendJson(response, 200, { id: quoteMatch[1], status });
    }

    if (pathname === "/api/admin/users" && method === "GET") {
      const requestedPage = parseAdminPagination(searchParams);
      const total = database.prepare("SELECT COUNT(*) AS count FROM users").get().count;
      const pagination = adminPagination(total, requestedPage);
      const items = database.prepare(`
        SELECT users.id, users.email, users.full_name AS fullName, roles.name AS role, users.is_active AS isActive,
          users.created_at AS createdAt
        FROM users JOIN roles ON roles.id = users.role_id
        ORDER BY users.created_at DESC, users.id DESC LIMIT ? OFFSET ?
      `).all(pagination.pageSize, pagination.offset);
      const { offset, ...pageInfo } = pagination;
      return sendJson(response, 200, { items, pagination: pageInfo });
    }

    const userMatch = pathname.match(/^\/api\/admin\/users\/([0-9a-f-]{36})$/i);
    if (userMatch && method === "PATCH") {
      const body = await readJson(request);
      const existing = database.prepare("SELECT id FROM users WHERE id = ?").get(userMatch[1]);
      if (!existing) throw new HttpError(404, "User not found.");
      if (actor.id === existing.id) throw new HttpError(400, "You cannot change your own account role or status.");
      const role = body.role === undefined ? null : parseStatus(body.role, ["customer", "manager", "admin"], "Role");
      const isActive = body.isActive === undefined ? null : Boolean(body.isActive);
      if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
        throw new HttpError(400, "isActive must be a boolean.");
      }
      const roleId = role ? database.prepare("SELECT id FROM roles WHERE name = ?").get(role).id : null;
      database.prepare(`
        UPDATE users SET role_id = COALESCE(?, role_id), is_active = COALESCE(?, is_active), updated_at = ? WHERE id = ?
      `).run(roleId, isActive === null ? null : Number(isActive), now(), existing.id);
      if (isActive === false) database.prepare("DELETE FROM sessions WHERE user_id = ?").run(existing.id);
      audit(database, actor.id, "user.update", "user", existing.id, { role, isActive });
      return sendJson(response, 200, { success: true });
    }

    if (pathname === "/api/admin/configuration-options" && method === "GET") {
      const items = database.prepare(`
        SELECT id, group_name AS groupName, name, description, price_cents / 100.0 AS price,
          enabled, sort_order AS sortOrder FROM configuration_options ORDER BY group_name, sort_order, name
      `).all();
      return sendJson(response, 200, { items });
    }

    if (pathname === "/api/admin/configuration-options" && method === "POST") {
      const body = await readJson(request);
      const id = randomUUID();
      const timestamp = now();
      const groupName = cleanText(body.groupName, "Option group", { required: true, max: 60 });
      const name = cleanText(body.name, "Option name", { required: true, max: 100 });
      const description = cleanText(body.description ?? "", "Description", { max: 500 });
      const priceCents = validPrice(body.price ?? 0, "Option price");
      const sortOrder = Number.isInteger(body.sortOrder) ? Math.min(10000, Math.max(0, body.sortOrder)) : 0;
      database.prepare(`
        INSERT INTO configuration_options (id, group_name, name, description, price_cents, enabled, sort_order, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, groupName, name, description, priceCents, body.enabled === false ? 0 : 1, sortOrder, timestamp, timestamp);
      audit(database, actor.id, "configuration_option.create", "configuration_option", id);
      return sendJson(response, 201, { id });
    }

    const optionMatch = pathname.match(/^\/api\/admin\/configuration-options\/([0-9a-f-]{36})$/i);
    if (optionMatch && method === "PATCH") {
      const body = await readJson(request);
      const existing = database.prepare("SELECT * FROM configuration_options WHERE id = ?").get(optionMatch[1]);
      if (!existing) throw new HttpError(404, "Configuration option not found.");
      const groupName = cleanText(body.groupName ?? existing.group_name, "Option group", { required: true, max: 60 });
      const name = cleanText(body.name ?? existing.name, "Option name", { required: true, max: 100 });
      const description = cleanText(body.description ?? existing.description, "Description", { max: 500 });
      const priceCents = body.price === undefined ? existing.price_cents : validPrice(body.price, "Option price");
      if (body.enabled !== undefined && typeof body.enabled !== "boolean") throw new HttpError(400, "enabled must be a boolean.");
      const enabled = body.enabled === undefined ? existing.enabled : Number(body.enabled);
      const sortOrder = Number.isInteger(body.sortOrder) ? Math.min(10000, Math.max(0, body.sortOrder)) : existing.sort_order;
      database.prepare(`
        UPDATE configuration_options SET group_name = ?, name = ?, description = ?, price_cents = ?, enabled = ?,
          sort_order = ?, updated_at = ? WHERE id = ?
      `).run(groupName, name, description, priceCents, enabled, sortOrder, now(), existing.id);
      audit(database, actor.id, "configuration_option.update", "configuration_option", existing.id);
      return sendJson(response, 200, { success: true });
    }

    if (pathname === "/api/admin/content" && method === "GET") {
      const items = database.prepare("SELECT content_key, content_value, updated_at FROM site_content ORDER BY content_key").all();
      return sendJson(response, 200, { items });
    }

    if (pathname === "/api/admin/content" && method === "PUT") {
      const body = await readJson(request);
      if (!body.content || Array.isArray(body.content) || typeof body.content !== "object") {
        throw new HttpError(400, "Content must be an object keyed by content name.");
      }
      const entries = Object.entries(body.content);
      if (entries.length > 100) throw new HttpError(400, "At most 100 content values may be updated at once.");
      const upsert = database.prepare(`
        INSERT INTO site_content (content_key, content_value, updated_at) VALUES (?, ?, ?)
        ON CONFLICT(content_key) DO UPDATE SET content_value = excluded.content_value, updated_at = excluded.updated_at
      `);
      database.exec("BEGIN IMMEDIATE");
      try {
        for (const [key, value] of entries) {
          const contentKey = cleanText(key, "Content key", { required: true, max: 100 });
          const contentValue = cleanText(value, contentKey, { max: 10000 });
          upsert.run(contentKey, contentValue, now());
        }
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
      audit(database, actor.id, "content.update", "site_content", null, { keys: entries.map(([key]) => key) });
      return sendJson(response, 200, { success: true });
    }

    throw new HttpError(404, "Admin endpoint not found.");
  }

  return {
    server,
    database,
    close() {
    return new Promise((resolveClose, rejectClose) => {
      server.close((error) => {
        if (error) {
          rejectClose(error);
          return;
        }
        clearInterval(sessionCleanup);
        database.close();
        resolveClose();
      });
    });
    },
  };
}

function serveStatic(request, response, pathname, publicPath, uploadsPath) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    throw new HttpError(404, "Not found.");
  }
  if (pathname.startsWith("/uploads/")) {
    const name = pathname.slice("/uploads/".length);
    if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(name)) throw new HttpError(404, "Image not found.");
    const filePath = resolve(uploadsPath, name);
    if (!filePath.startsWith(`${uploadsPath}${sep}`) || !existsSync(filePath)) throw new HttpError(404, "Image not found.");
    const contentType = name.endsWith(".png") ? "image/png" : name.endsWith(".webp") ? "image/webp" : "image/jpeg";
    response.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    });
    return request.method === "HEAD" ? response.end() : createReadStream(filePath).pipe(response);
  }

  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const safeRelativePath = requestedPath.replace(/^[/\\]+/, "");
  const filePath = resolve(publicPath, safeRelativePath);
  if (!filePath.startsWith(`${resolve(publicPath)}${sep}`) || !existsSync(filePath) || !statSync(filePath).isFile()) {
    const indexPath = resolve(publicPath, "index.html");
    if (!existsSync(indexPath)) throw new HttpError(404, "The production frontend has not been built. Run npm run build.");
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
    return request.method === "HEAD" ? response.end() : createReadStream(indexPath).pipe(response);
  }
  const contentTypes = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".ico": "image/x-icon",
    ".webp": "image/webp",
  };
  const cacheControl = extname(filePath) === ".html" ? "no-cache" : "public, max-age=31536000, immutable";
  response.writeHead(200, {
    "Content-Type": contentTypes[extname(filePath).toLowerCase()] ?? "application/octet-stream",
    "Cache-Control": cacheControl,
    "X-Content-Type-Options": "nosniff",
  });
  if (request.method === "HEAD") return response.end();
  return createReadStream(filePath).pipe(response);
}

const isMainModule = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMainModule) {
  if (process.env.NODE_ENV === "production") {
    if (!process.env.APP_ORIGIN || !process.env.APP_ORIGIN.split(",").every((origin) => origin.trim().startsWith("https://"))) {
      throw new Error("Production requires APP_ORIGIN to contain HTTPS origins.");
    }
  }
  const port = Number(process.env.API_PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("API_PORT must be a valid port.");
  const app = createAppServer();
  app.server.listen(port, "127.0.0.1", () => {
    console.info(`Jolu Automobile API listening on http://127.0.0.1:${port}`);
  });
  const shutdown = () => {
    app.close();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
