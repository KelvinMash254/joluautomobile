import { createHash, randomBytes, scrypt as callbackScrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { now } from "./db.mjs";

const scrypt = promisify(callbackScrypt);
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password) {
  if (typeof password !== "string" || password.length < 12 || password.length > 256) {
    throw new Error("Password must be between 12 and 256 characters.");
  }
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$32768$8$1$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyPassword(password, encodedHash) {
  if (typeof password !== "string" || password.length > 256 || typeof encodedHash !== "string") return false;
  const [algorithm, n, r, p, saltValue, keyValue] = encodedHash.split("$");
  if (algorithm !== "scrypt" || n !== "32768" || r !== "8" || p !== "1" || !saltValue || !keyValue) {
    return false;
  }
  const salt = Buffer.from(saltValue, "base64url");
  const expected = Buffer.from(keyValue, "base64url");
  if (salt.length !== 16 || expected.length !== 64) return false;
  const actual = await scrypt(password, salt, expected.length, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return timingSafeEqual(expected, actual);
}

export function createSession(database, userId) {
  const token = randomBytes(32).toString("base64url");
  const createdAt = now();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_MS).toISOString();
  database.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
    VALUES (?, ?, ?, ?)
  `).run(hashToken(token), userId, expiresAt, createdAt);
  return { token, expiresAt };
}

export function setSessionCookie(response, token, secure) {
  const attributes = [
    `jolu_session=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${Math.floor(SESSION_MAX_AGE_MS / 1000)}`,
  ];
  if (secure) attributes.push("Secure");
  response.setHeader("Set-Cookie", attributes.join("; "));
}

export function clearSessionCookie(response, secure) {
  const attributes = ["jolu_session=", "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (secure) attributes.push("Secure");
  response.setHeader("Set-Cookie", attributes.join("; "));
}

export function readSessionToken(request) {
  const cookieHeader = request.headers.cookie ?? "";
  const cookie = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith("jolu_session="));
  if (!cookie) return null;
  const token = cookie.slice("jolu_session=".length);
  return /^[A-Za-z0-9_-]{40,60}$/.test(token) ? token : null;
}

export function getSessionUser(database, token) {
  if (!token) return null;
  const row = database.prepare(`
    SELECT users.id, users.email, users.full_name, users.phone, users.is_active, roles.name AS role
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    JOIN roles ON roles.id = users.role_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `).get(hashToken(token), now());
  if (!row || row.is_active !== 1) return null;

  const permissions = database.prepare(`
    SELECT permissions.name
    FROM role_permissions
    JOIN permissions ON permissions.id = role_permissions.permission_id
    JOIN roles ON roles.id = role_permissions.role_id
    WHERE roles.name = ?
  `).all(row.role).map((permission) => permission.name);
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone,
    role: row.role,
    permissions,
  };
}

export function cookieIsSecure() {
  return process.env.NODE_ENV === "production";
}
