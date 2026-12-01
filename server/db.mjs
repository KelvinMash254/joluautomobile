import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const serverDirectory = dirname(fileURLToPath(import.meta.url));

export const now = () => new Date().toISOString();

export function createDatabase(databasePath = process.env.DATABASE_PATH ?? "data/jolu.sqlite") {
  const resolvedPath = databasePath === ":memory:" ? databasePath : resolve(databasePath);
  if (resolvedPath !== ":memory:") mkdirSync(dirname(resolvedPath), { recursive: true });

  const database = new DatabaseSync(resolvedPath);
  database.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  if (resolvedPath !== ":memory:") database.exec("PRAGMA journal_mode = WAL;");
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    )
  `);

  const migration = database.prepare("SELECT 1 FROM schema_migrations WHERE version = 1").get();
  if (!migration) {
    const schema = readFileSync(resolve(serverDirectory, "migrations", "001_initial.sql"), "utf8");
    database.exec("BEGIN IMMEDIATE");
    try {
      database.exec(schema);
      database.prepare("INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(1, now());
      database.exec("COMMIT");
    } catch (error) {
      database.exec("ROLLBACK");
      database.close();
      throw error;
    }
  }

  seedRoles(database);
  database.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now());
  database.prepare("DELETE FROM password_resets WHERE expires_at <= ?").run(now());
  return database;
}

function seedRoles(database) {
  const permissions = [
    "dashboard:read",
    "vehicles:write",
    "bookings:read",
    "bookings:write",
    "enquiries:read",
    "enquiries:write",
    "quotes:read",
    "quotes:write",
    "users:read",
    "users:write",
    "options:write",
    "content:write",
  ];
  database.prepare("INSERT OR IGNORE INTO roles (id, name) VALUES ('role-customer', 'customer')").run();
  database.prepare("INSERT OR IGNORE INTO roles (id, name) VALUES ('role-manager', 'manager')").run();
  database.prepare("INSERT OR IGNORE INTO roles (id, name) VALUES ('role-admin', 'admin')").run();

  const addPermission = database.prepare("INSERT OR IGNORE INTO permissions (id, name) VALUES (?, ?)");
  const getPermission = database.prepare("SELECT id FROM permissions WHERE name = ?");
  const addRolePermission = database.prepare(
    "INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)",
  );
  const rolePermissions = {
    manager: permissions.filter((permission) => permission !== "users:write"),
    admin: permissions,
  };
  for (const permission of permissions) {
    addPermission.run(`permission-${permission}`, permission);
    const permissionId = getPermission.get(permission).id;
    for (const roleName of ["manager", "admin"]) {
      if (rolePermissions[roleName].includes(permission)) {
        addRolePermission.run(`role-${roleName}`, permissionId);
      }
    }
  }
}

export function audit(database, actorId, action, entityType, entityId, details = {}) {
  database.prepare(`
    INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(randomUUID(), actorId ?? null, action, entityType, entityId ?? null, JSON.stringify(details), now());
}

export function jsonValue(value, fallback = {}) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
