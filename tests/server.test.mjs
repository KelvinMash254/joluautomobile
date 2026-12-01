import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after, before } from "node:test";
import { createAppServer } from "../server/index.mjs";
import { createDatabase, now } from "../server/db.mjs";
import { hashPassword } from "../server/security.mjs";

let app;
let baseUrl;
let adminCookie;
let customerCookie;
let customerId;
let workspace;
let createdVehicleId;
let rentalVehicleId;
const sentNotifications = [];

async function request(path, { method = "GET", body, cookie, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(method === "GET" ? {} : { Origin: baseUrl }),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = response.headers.get("content-type")?.includes("application/json")
    ? await response.json()
    : null;
  return { response, payload };
}

async function listenOnLoopback(server) {
  await new Promise((resolveListen, rejectListen) => {
    server.once("error", rejectListen);
    server.listen(0, "127.0.0.1", resolveListen);
  });
  return server.address().port;
}

async function signUp(email, fullName = "Test Customer") {
  const result = await request("/api/auth/register", {
    method: "POST",
    body: { email, fullName, password: "A-Long-Test-Password-123", role: "admin" },
  });
  assert.equal(result.response.status, 201);
  const cookie = result.response.headers.get("set-cookie")?.split(";")[0];
  assert.ok(cookie?.startsWith("jolu_session="));
  return { cookie, user: result.payload.user };
}

async function createVehicle(payload) {
  const result = await request("/api/admin/vehicles", {
    method: "POST",
    cookie: adminCookie,
    body: payload,
  });
  assert.equal(result.response.status, 201, JSON.stringify(result.payload));
  return result.payload.vehicle;
}

before(async () => {
  workspace = mkdtempSync(join(tmpdir(), "jolu-platform-"));
  const portProbe = createServer();
  await new Promise((resolveListen, rejectListen) => {
    portProbe.once("error", rejectListen);
    portProbe.listen(0, "127.0.0.1", resolveListen);
  });
  const port = portProbe.address().port;
  await new Promise((resolveClose, rejectClose) => portProbe.close((error) => error ? rejectClose(error) : resolveClose()));
  baseUrl = `http://127.0.0.1:${port}`;
  app = createAppServer({
    databasePath: join(workspace, "test.sqlite"),
    uploadsPath: join(workspace, "uploads"),
    publicPath: join(workspace, "missing-public"),
    appOrigins: baseUrl,
    mailer: async (notification) => {
      sentNotifications.push(notification);
      return "sent";
    },
  });
  const adminId = randomUUID();
  const timestamp = now();
  app.database.prepare(`
    INSERT INTO users (id, email, full_name, password_hash, role_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'role-admin', ?, ?)
  `).run(adminId, "admin@example.test", "Test Admin", await hashPassword("Another-Long-Password-123"), timestamp, timestamp);

  await new Promise((resolveListen, rejectListen) => {
    app.server.once("error", rejectListen);
    app.server.listen(port, "127.0.0.1", resolveListen);
  });
  const login = await request("/api/auth/login", {
    method: "POST",
    body: { email: "admin@example.test", password: "Another-Long-Password-123" },
  });
  assert.equal(login.response.status, 200);
  adminCookie = login.response.headers.get("set-cookie").split(";")[0];
});

after(async () => {
  if (app) await app.close();
  if (workspace) rmSync(workspace, { recursive: true, force: true });
});

test("SQLite migrations are idempotent and records persist after reopening", () => {
  const databasePath = join(workspace, "persistence.sqlite");
  const first = createDatabase(databasePath);
  first.prepare("INSERT INTO site_content (content_key, content_value, updated_at) VALUES (?, ?, ?)")
    .run("persistence_check", "saved", now());
  first.close();

  const reopened = createDatabase(databasePath);
  assert.equal(reopened.prepare("SELECT content_value FROM site_content WHERE content_key = ?")
    .get("persistence_check").content_value, "saved");
  assert.equal(reopened.prepare("SELECT COUNT(*) AS count FROM schema_migrations").get().count, 1);
  reopened.close();
});

test("health, authentication, and authorization work without exposing credential fields", async () => {
  const health = await request("/api/health");
  assert.equal(health.response.status, 200);
  assert.deepEqual(health.payload, { status: "ok", database: "connected" });

  const anonymousAdmin = await request("/api/admin/dashboard");
  assert.equal(anonymousAdmin.response.status, 401);

  const registration = await signUp("customer@example.test");
  customerCookie = registration.cookie;
  customerId = registration.user.id;
  assert.equal(registration.user.role, "customer");
  assert.equal(registration.user.email, "customer@example.test");
  assert.equal("passwordHash" in registration.user, false);

  const customerAdmin = await request("/api/admin/dashboard", { cookie: customerCookie });
  assert.equal(customerAdmin.response.status, 403);
  const me = await request("/api/auth/me", { cookie: customerCookie });
  assert.equal(me.payload.user.id, registration.user.id);
  const updatedProfile = await request("/api/me/profile", {
    method: "PATCH",
    cookie: customerCookie,
    body: { fullName: "Updated Customer", phone: "+254711111111" },
  });
  assert.equal(updatedProfile.response.status, 200);
  assert.equal(updatedProfile.payload.user.fullName, "Updated Customer");
  assert.equal(updatedProfile.payload.user.phone, "+254711111111");
  const invalidPassword = await request("/api/auth/register", {
    method: "POST",
    body: { email: "weak@example.test", fullName: "Weak Password", password: "short" },
  });
  assert.equal(invalidPassword.response.status, 400);
});

test("manager permissions stay scoped and deactivation revokes their session", async () => {
  const managerId = randomUUID();
  const timestamp = now();
  app.database.prepare(`
    INSERT INTO users (id, email, full_name, password_hash, role_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'role-manager', ?, ?)
  `).run(managerId, "manager@example.test", "Test Manager", await hashPassword("Manager-Test-Password-123"), timestamp, timestamp);

  const login = await request("/api/auth/login", {
    method: "POST",
    body: { email: "manager@example.test", password: "Manager-Test-Password-123" },
  });
  assert.equal(login.response.status, 200);
  const managerCookie = login.response.headers.get("set-cookie").split(";")[0];

  const users = await request("/api/admin/users", { cookie: managerCookie });
  assert.equal(users.response.status, 200);
  const forbiddenRoleChange = await request(`/api/admin/users/${customerId}`, {
    method: "PATCH",
    cookie: managerCookie,
    body: { role: "admin" },
  });
  assert.equal(forbiddenRoleChange.response.status, 403);

  const deactivated = await request(`/api/admin/users/${managerId}`, {
    method: "PATCH",
    cookie: adminCookie,
    body: { isActive: false },
  });
  assert.equal(deactivated.response.status, 200);
  const revokedSession = await request("/api/admin/dashboard", { cookie: managerCookie });
  assert.equal(revokedSession.response.status, 401);
});

test("inventory CRUD, query filters, and quote requests use persisted records", async () => {
  const unauthenticatedCreate = await request("/api/admin/vehicles", {
    method: "POST",
    body: { kind: "new", title: "Not allowed" },
  });
  assert.equal(unauthenticatedCreate.response.status, 401);

  const vehicle = await createVehicle({
    kind: "new",
    title: "Jolu Test Sedan",
    make: "Jolu",
    model: "Test Sedan",
    year: 2026,
    bodyType: "Sedan",
    description: "Test vehicle for API coverage.",
    price: 2500000,
    specifications: { transmission: "Automatic" },
    status: "available",
  });
  createdVehicleId = vehicle.id;
  assert.equal(vehicle.specifications.transmission, "Automatic");

  const filtered = await request("/api/vehicles?kind=new&make=Jolu&bodyType=sedan");
  assert.equal(filtered.response.status, 200);
  assert.equal(filtered.payload.pagination.total, 1);
  assert.equal(filtered.payload.items[0].id, vehicle.id);

  const option = await request("/api/admin/configuration-options", {
    method: "POST",
    cookie: adminCookie,
    body: { groupName: "Exterior", name: "Roof rails", price: 15000 },
  });
  assert.equal(option.response.status, 201);
  const configuration = await request("/api/configurations", {
    method: "POST",
    cookie: customerCookie,
    body: { vehicleId: vehicle.id, optionIds: [option.payload.id] },
  });
  assert.equal(configuration.response.status, 201);
  assert.equal(configuration.payload.configuration.price, 2515000);

  const quote = await request("/api/quotes", {
    method: "POST",
    cookie: customerCookie,
    body: { configurationId: configuration.payload.configuration.id, name: "Test Customer", email: "customer@example.test", phone: "+254700000000" },
  });
  assert.equal(quote.response.status, 201);
  const customerQuotes = await request("/api/me/quotes", { cookie: customerCookie });
  assert.equal(customerQuotes.payload.items.length, 1);
  const customerConfigurations = await request("/api/me/configurations", { cookie: customerCookie });
  assert.equal(customerConfigurations.payload.items.length, 1);

  const updatedContent = await request("/api/admin/content", {
    method: "PUT",
    cookie: adminCookie,
    body: { content: { about_title: "About the test dealership" } },
  });
  assert.equal(updatedContent.response.status, 200);
  const publicContent = await request("/api/content");
  assert.equal(publicContent.payload.content.about_title, "About the test dealership");

  const updated = await request(`/api/admin/vehicles/${vehicle.id}`, {
    method: "PATCH",
    cookie: adminCookie,
    body: { status: "sold" },
  });
  assert.equal(updated.response.status, 200);
  const publicList = await request("/api/vehicles?kind=new");
  assert.equal(publicList.payload.pagination.total, 0);
});

test("enquiries are validated, stored, and manageable by staff", async () => {
  const invalid = await request("/api/enquiries", {
    method: "POST",
    body: { name: "A", email: "bad", phone: "12", message: "x" },
  });
  assert.equal(invalid.response.status, 400);

  const created = await request("/api/enquiries", {
    method: "POST",
    cookie: customerCookie,
    body: {
      name: "Test Customer",
      email: "customer@example.test",
      phone: "+254700000000",
      subject: "Vehicle availability",
      message: "Please contact me about an available vehicle.",
    },
  });
  assert.equal(created.response.status, 201);

  const listed = await request("/api/admin/enquiries", { cookie: adminCookie });
  assert.equal(listed.response.status, 200);
  assert.equal(listed.payload.items.length, 1);
  const enquiryId = listed.payload.items[0].id;
  const updated = await request(`/api/admin/enquiries/${enquiryId}`, {
    method: "PATCH",
    cookie: adminCookie,
    body: { status: "in_progress" },
  });
  assert.equal(updated.payload.status, "in_progress");
});

test("rental booking requests calculate totals and reject overlapping dates", async () => {
  const vehicle = await createVehicle({
    kind: "rental",
    title: "Jolu Test Hire",
    make: "Jolu",
    model: "Test Hire",
    year: 2026,
    bodyType: "SUV",
    price: null,
    rentalRates: { daily: 8000, weekly: 50000 },
    status: "available",
  });
  rentalVehicleId = vehicle.id;
  const start = new Date(Date.now() + 10 * 86400000);
  const end = new Date(start.getTime() + 3 * 86400000);
  const startDate = start.toISOString().slice(0, 10);
  const endDate = end.toISOString().slice(0, 10);
  const bookingBody = {
    vehicleId: vehicle.id,
    name: "Test Customer",
    email: "customer@example.test",
    phone: "+254700000000",
    startDate,
    endDate,
  };
  const created = await request("/api/bookings", { method: "POST", body: bookingBody });
  assert.equal(created.response.status, 201, JSON.stringify(created.payload));
  assert.equal(created.payload.booking.estimatedTotal, 24000);

  const overlap = await request("/api/bookings", { method: "POST", body: bookingBody });
  assert.equal(overlap.response.status, 409);

  const updated = await request(`/api/admin/bookings/${created.payload.booking.id}`, {
    method: "PATCH",
    cookie: adminCookie,
    body: { status: "confirmed" },
  });
  assert.equal(updated.response.status, 200);

  await request(`/api/admin/bookings/${created.payload.booking.id}`, {
    method: "PATCH",
    cookie: adminCookie,
    body: { status: "rejected" },
  });
  const secondRequest = await request("/api/bookings", { method: "POST", body: bookingBody });
  assert.equal(secondRequest.response.status, 201);
  const conflictingConfirmation = await request(`/api/admin/bookings/${created.payload.booking.id}`, {
    method: "PATCH",
    cookie: adminCookie,
    body: { status: "confirmed" },
  });
  assert.equal(conflictingConfirmation.response.status, 409);
});

test("state-changing requests reject cross-origin browser submissions", async () => {
  const rejected = await request("/api/enquiries", {
    method: "POST",
    body: {
      name: "Test Customer",
      email: "customer@example.test",
      phone: "+254700000000",
      message: "Please contact me regarding the dealership.",
    },
    headers: { Origin: "https://attacker.example" },
  });
  assert.equal(rejected.response.status, 403);
});

test("image upload validates MIME signatures and serves uploads from isolated paths", async () => {
  const unauthorizedForm = new FormData();
  unauthorizedForm.append("image", new Blob([Buffer.from("not an image")], { type: "image/png" }), "unauthorized.png");
  const unauthorized = await fetch(`${baseUrl}/api/admin/vehicles/${rentalVehicleId}/images`, {
    method: "POST",
    headers: { Origin: baseUrl },
    body: unauthorizedForm,
  });
  assert.equal(unauthorized.status, 401);

  const form = new FormData();
  form.append("image", new Blob([Buffer.from("not an image")], { type: "image/png" }), "invalid.png");
  const invalid = await fetch(`${baseUrl}/api/admin/vehicles/${rentalVehicleId}/images`, {
    method: "POST",
    headers: { Cookie: adminCookie, Origin: baseUrl },
    body: form,
  });
  assert.equal(invalid.status, 415);

  const png = Buffer.alloc(33);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(png);
  const form2 = new FormData();
  form2.append("image", new Blob([png], { type: "image/png" }), "vehicle.png");
  form2.append("altText", "Vehicle test image");
  const uploaded = await fetch(`${baseUrl}/api/admin/vehicles/${rentalVehicleId}/images`, {
    method: "POST",
    headers: { Cookie: adminCookie, Origin: baseUrl },
    body: form2,
  });
  assert.equal(uploaded.status, 201);
  const image = (await uploaded.json()).image;
  assert.match(image.url, /^\/uploads\/[0-9a-f-]{36}\.png$/);
  const fetched = await fetch(`${baseUrl}${image.url}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.headers.get("content-type"), "image/png");
  const deleted = await request(`/api/admin/vehicles/${rentalVehicleId}/images/${image.id}`, {
    method: "DELETE",
    cookie: adminCookie,
  });
  assert.equal(deleted.response.status, 200);
  const missingImage = await fetch(`${baseUrl}${image.url}`);
  assert.equal(missingImage.status, 404);
});

test("invalid reset links do not change a password", async () => {
  const invalid = await request("/api/auth/password-reset/confirm", {
    method: "POST",
    body: { token: "invalid-token", password: "Another-Long-Password-123" },
  });
  assert.equal(invalid.response.status, 400);
});

test("configured password reset mails a one-time link and revokes existing sessions", async () => {
  const oldSettings = {
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_FROM: process.env.SMTP_FROM,
  };
  process.env.SMTP_HOST = "smtp.example.test";
  process.env.SMTP_FROM = "Jolu <no-reply@example.test>";
  try {
    const sentBefore = sentNotifications.length;
    const result = await request("/api/auth/password-reset/request", {
      method: "POST",
      body: { email: "customer@example.test" },
    });
    assert.equal(result.response.status, 200);
    assert.equal(sentNotifications.length, sentBefore + 1);
    assert.equal(sentNotifications.at(-1).recipient, "customer@example.test");
    assert.ok(sentNotifications.at(-1).message.includes(`${baseUrl}/password-reset?token=`));
    const tokenMatch = sentNotifications.at(-1).message.match(/[?&]token=([A-Za-z0-9_-]+)/);
    assert.ok(tokenMatch);

    const reset = await request("/api/auth/password-reset/confirm", {
      method: "POST",
      body: { token: tokenMatch[1], password: "A-Different-Long-Password-456" },
    });
    assert.equal(reset.response.status, 200);
    const oldSession = await request("/api/me/enquiries", { cookie: customerCookie });
    assert.equal(oldSession.response.status, 401);
    const oldLogin = await request("/api/auth/login", {
      method: "POST",
      body: { email: "customer@example.test", password: "A-Long-Test-Password-123" },
    });
    assert.equal(oldLogin.response.status, 401);
    const newLogin = await request("/api/auth/login", {
      method: "POST",
      body: { email: "customer@example.test", password: "A-Different-Long-Password-456" },
    });
    assert.equal(newLogin.response.status, 200);
  } finally {
    if (oldSettings.SMTP_HOST === undefined) delete process.env.SMTP_HOST;
    else process.env.SMTP_HOST = oldSettings.SMTP_HOST;
    if (oldSettings.SMTP_FROM === undefined) delete process.env.SMTP_FROM;
    else process.env.SMTP_FROM = oldSettings.SMTP_FROM;
  }
});

test("admin enquiry, booking, quote, and user lists paginate and retain filters", async () => {
  const paginationCustomer = await signUp("pagination@example.test", "Pagination Customer");
  const vehicle = await createVehicle({
    kind: "new",
    title: "Pagination Test Vehicle",
    make: "Jolu",
    model: "Pagination",
    year: 2026,
    bodyType: "SUV",
    price: 2500000,
    status: "available",
  });

  for (let index = 0; index < 2; index += 1) {
    const enquiry = await request("/api/enquiries", {
      method: "POST",
      body: {
        name: "Pagination Customer",
        email: "pagination@example.test",
        phone: "+254700000000",
        subject: `Pagination enquiry ${index}`,
        message: "Please contact me about this vehicle.",
      },
    });
    assert.equal(enquiry.response.status, 201);

    const quote = await request("/api/quotes", {
      method: "POST",
      cookie: paginationCustomer.cookie,
      body: {
        vehicleId: vehicle.id,
        name: "Pagination Customer",
        email: "pagination@example.test",
        phone: "+254700000000",
        message: `Pagination quote ${index}`,
      },
    });
    assert.equal(quote.response.status, 201);
  }

  const lists = [
    { path: "/api/admin/enquiries", minimumTotal: 3 },
    { path: "/api/admin/bookings", minimumTotal: 2 },
    { path: "/api/admin/quotes", minimumTotal: 3 },
    { path: "/api/admin/users", minimumTotal: 4 },
  ];
  for (const list of lists) {
    const firstPage = await request(`${list.path}?page=1&limit=1`, { cookie: adminCookie });
    const secondPage = await request(`${list.path}?page=2&limit=1`, { cookie: adminCookie });
    assert.equal(firstPage.response.status, 200);
    assert.equal(secondPage.response.status, 200);
    assert.equal(firstPage.payload.pagination.page, 1);
    assert.equal(firstPage.payload.pagination.pageSize, 1);
    assert.ok(firstPage.payload.pagination.total >= list.minimumTotal);
    assert.equal(firstPage.payload.pagination.pages, firstPage.payload.pagination.total);
    assert.equal(secondPage.payload.pagination.page, 2);
    assert.notEqual(firstPage.payload.items[0].id, secondPage.payload.items[0].id);
  }

  const filtered = await request("/api/admin/enquiries?status=new&page=1&limit=1", { cookie: adminCookie });
  assert.equal(filtered.payload.pagination.total, 2);
  assert.ok(filtered.payload.items.every((item) => item.status === "new"));

  const outOfRange = await request("/api/admin/users?page=999999&limit=1", { cookie: adminCookie });
  assert.equal(outOfRange.payload.pagination.page, outOfRange.payload.pagination.pages);
  const invalidPageSize = await request("/api/admin/quotes?page=1&limit=101", { cookie: adminCookie });
  assert.equal(invalidPageSize.response.status, 400);
});

test("slow SMTP greeting is bounded and does not discard a customer enquiry", async () => {
  const oldSettings = {};
  const settingNames = ["SMTP_HOST", "SMTP_PORT", "SMTP_FROM", "SMTP_SECURE", "SMTP_USER", "SMTP_PASS", "NOTIFICATION_EMAIL"];
  for (const name of settingNames) oldSettings[name] = process.env[name];

  const smtpSockets = new Set();
  const smtpServer = createServer((socket) => {
    smtpSockets.add(socket);
    socket.once("close", () => smtpSockets.delete(socket));
  });
  let slowApp;
  try {
    const smtpPort = await listenOnLoopback(smtpServer);
    process.env.SMTP_HOST = "127.0.0.1";
    process.env.SMTP_PORT = String(smtpPort);
    process.env.SMTP_FROM = "Jolu <no-reply@example.test>";
    process.env.SMTP_SECURE = "false";
    process.env.NOTIFICATION_EMAIL = "staff@example.test";
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;

    const apiPortProbe = createServer();
    const apiPort = await listenOnLoopback(apiPortProbe);
    await new Promise((resolveClose, rejectClose) => apiPortProbe.close((error) => error ? rejectClose(error) : resolveClose()));
    const origin = `http://127.0.0.1:${apiPort}`;
    slowApp = createAppServer({
      databasePath: join(workspace, "smtp-timeout.sqlite"),
      uploadsPath: join(workspace, "smtp-uploads"),
      publicPath: join(workspace, "missing-public"),
      appOrigins: origin,
    });
    await new Promise((resolveListen, rejectListen) => {
      slowApp.server.once("error", rejectListen);
      slowApp.server.listen(apiPort, "127.0.0.1", resolveListen);
    });

    const startedAt = Date.now();
    const response = await fetch(`${origin}/api/enquiries`, {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "SMTP Timeout Customer",
        email: "customer@example.test",
        phone: "+254700000000",
        subject: "SMTP timeout test",
        message: "Please keep this enquiry even if email delivery is slow.",
      }),
    });
    const payload = await response.json();
    const elapsed = Date.now() - startedAt;
    assert.equal(response.status, 201);
    assert.equal(payload.notificationEmail, "failed");
    assert.ok(elapsed >= 9_000 && elapsed < 20_000, `SMTP response took ${elapsed}ms`);
    assert.equal(slowApp.database.prepare("SELECT COUNT(*) AS count FROM enquiries").get().count, 1);
  } finally {
    if (slowApp) await slowApp.close();
    for (const socket of smtpSockets) socket.destroy();
    if (smtpServer.listening) {
      await new Promise((resolveClose, rejectClose) => smtpServer.close((error) => error ? rejectClose(error) : resolveClose()));
    }
    for (const name of settingNames) {
      if (oldSettings[name] === undefined) delete process.env[name];
      else process.env[name] = oldSettings[name];
    }
  }
});
