import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { MIGRATIONS } from "./migrations";

type Db = Database.Database;

const globalForDb = globalThis as unknown as { __db?: Db };

function open(): Db {
  const file = process.env.DATABASE_PATH ?? "./data/app.db";
  if (file !== ":memory:") fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  migrate(db);
  return db;
}

export function migrate(db: Db): void {
  db.exec("CREATE TABLE IF NOT EXISTS schema_migrations (id INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)");
  const applied = new Set(
    (db.prepare("SELECT id FROM schema_migrations").all() as { id: number }[]).map((r) => r.id),
  );
  for (const m of MIGRATIONS) {
    if (applied.has(m.id)) continue;
    // The pragma cannot change inside a transaction, so it is switched around it.
    if (m.rebuildsTable) db.pragma("foreign_keys = OFF");
    try {
      db.transaction(() => {
        db.exec(m.sql);
        if (m.rebuildsTable) {
          const broken = db.pragma("foreign_key_check") as unknown[];
          if (broken.length > 0) throw new Error(`Migration ${m.id} breaks foreign keys`);
        }
        db.prepare("INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)").run(m.id, new Date().toISOString());
      })();
    } finally {
      if (m.rebuildsTable) db.pragma("foreign_keys = ON");
    }
  }
}

/** Single connection per process, reused across hot reloads in development. */
export function getDb(): Db {
  if (!globalForDb.__db) globalForDb.__db = open();
  return globalForDb.__db;
}

export function createTestDb(): Db {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  migrate(db);
  return db;
}
