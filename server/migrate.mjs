import { createDatabase } from "./db.mjs";
import { loadLocalEnv } from "./env.mjs";

loadLocalEnv();
const database = createDatabase();
database.close();
console.info("Database migrations are up to date.");
