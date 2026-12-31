import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { createClient } from "@libsql/client";
import { count, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { todayIST } from "@/lib/dates";
import * as schema from "./schema";
import { buildSeed } from "./seed-data";

// On Vercel only /tmp is writable. Everywhere else, use a local file.
const defaultUrl = () => (process.env.VERCEL ? "file:/tmp/demo.db" : "file:./data/demo.db");

function connect(url: string) {
  if (url.startsWith("file:")) mkdirSync(dirname(url.slice("file:".length)), { recursive: true });
  return drizzle(createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN }), { schema });
}

export type Db = ReturnType<typeof connect>;

/** Clears every table and puts the sample data back, all or nothing. */
export async function resetDemoData(db: Db, today: string = todayIST()) {
  const seed = buildSeed(today);
  await db.batch([
    db.delete(schema.weeklyMetrics),
    db.delete(schema.checkIns),
    db.delete(schema.issues),
    db.delete(schema.feedback),
    db.delete(schema.growthIdeas),
    db.delete(schema.ruleSettings),
    db.delete(schema.accounts),
    // Restart numbering, so links like /issues/1 still work after a reset.
    db.run(sql`DELETE FROM sqlite_sequence`),
    db.insert(schema.accounts).values(seed.accounts),
    db.insert(schema.weeklyMetrics).values(seed.weeklyMetrics),
    db.insert(schema.checkIns).values(seed.checkIns),
    db.insert(schema.issues).values(seed.issues),
    db.insert(schema.feedback).values(seed.feedback),
  ]);
}

/** Opens the database, creates the tables, and seeds it if it is empty. */
export async function openDb(url: string = process.env.DATABASE_URL || defaultUrl()): Promise<Db> {
  const db = connect(url);
  await migrate(db, { migrationsFolder: join(process.cwd(), "drizzle") });
  const [{ n }] = await db.select({ n: count() }).from(schema.accounts);
  if (n === 0) await resetDemoData(db);
  return db;
}

// One connection per server process, kept across hot reloads in dev.
const store = globalThis as unknown as { __demoDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  store.__demoDb ??= openDb().catch((error) => {
    store.__demoDb = undefined; // let the next request try again
    throw error;
  });
  return store.__demoDb;
}
