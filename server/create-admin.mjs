import { randomUUID } from "node:crypto";
import { createDatabase, now } from "./db.mjs";
import { loadLocalEnv } from "./env.mjs";
import { hashPassword } from "./security.mjs";

loadLocalEnv();
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const fullName = process.env.ADMIN_NAME?.trim();

if (!email || !password) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in the environment before creating an administrator.");
  process.exitCode = 1;
} else {
  const database = createDatabase();
  try {
    const exists = database.prepare("SELECT 1 FROM users WHERE email = ?").get(email);
    if (exists) throw new Error("A user with that email already exists; no account was changed.");
    const createdAt = now();
    database.prepare(`
      INSERT INTO users (id, email, full_name, password_hash, role_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'role-admin', ?, ?)
    `).run(randomUUID(), email, fullName || email.split("@")[0], await hashPassword(password), createdAt, createdAt);
    console.log("Administrator account created.");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    database.close();
  }
}
