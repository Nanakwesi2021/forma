import "server-only";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { TableName, Tables } from "@/lib/types";

/**
 * The only place that knows where data lives. Phase 1 keeps each table in a JSON file seeded from data/seed.
 * A Supabase adapter implements the same interface; see DATABASE_SCHEMA.md.
 */
export interface Store {
  list<K extends TableName>(table: K): Promise<Tables[K][]>;
  get<K extends TableName>(table: K, id: string): Promise<Tables[K] | undefined>;
  /** Runs `change` with exclusive access and writes back every table it returns. */
  transact<K extends TableName, R>(tables: K[], change: (draft: { [T in K]: Tables[T][] }) => R | Promise<R>): Promise<R>;
}

export const DATA_DIR = path.resolve(/* turbopackIgnore: true */ process.env.FORMA_DATA_DIR || path.join(process.cwd(), "data"));
const SEED_DIR = path.join(process.cwd(), "data", "seed");
const fileFor = (t: TableName) => path.join(DATA_DIR, "store", `${t}.json`);

type Cached = { mtime: number; rows: unknown[] };
const shared = globalThis as unknown as { formaCache?: Map<string, Cached>; formaLock?: Promise<unknown> };
const cache = (shared.formaCache ??= new Map());

async function read<K extends TableName>(table: K): Promise<Tables[K][]> {
  const saved = fileFor(table), seed = path.join(SEED_DIR, `${table}.json`);
  const savedAt = await stat(saved).then((s) => s.mtimeMs, () => 0);
  // untouched tables come from the seed, whose own date counts, so an updated seed is picked up without a restart
  const mtime = savedAt || (await stat(seed)).mtimeMs;
  const hit = cache.get(table);
  if (hit && hit.mtime === mtime) return hit.rows as Tables[K][];
  const rows = JSON.parse(await readFile(savedAt ? saved : seed, "utf8"));
  cache.set(table, { mtime, rows });
  return rows;
}

async function write(table: TableName, rows: unknown[]) {
  const file = fileFor(table);
  await mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(rows, null, 2), { mode: 0o600 });
  await rename(temp, file);
  cache.delete(table);
}

class FileStore implements Store {
  async list<K extends TableName>(table: K) { return structuredClone(await read(table)); }
  async get<K extends TableName>(table: K, id: string) {
    const row = (await read(table)).find((r) => r.id === id);
    return row && structuredClone(row);
  }
  async transact<K extends TableName, R>(tables: K[], change: (draft: { [T in K]: Tables[T][] }) => R | Promise<R>) {
    const run = async () => {
      const draft = {} as { [T in K]: Tables[T][] };
      for (const t of tables) draft[t] = await this.list(t);
      const result = await change(draft);
      for (const t of tables) await write(t, draft[t]);
      return result;
    };
    const next = (shared.formaLock ?? Promise.resolve()).then(run, run);
    shared.formaLock = next.catch(() => undefined);
    return next;
  }
}

export const store: Store = new FileStore();
