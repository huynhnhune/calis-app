import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import type { Tx } from '../../apps/web/src/shared/api/local/localDbTypes.ts';

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, '..', 'migrations');

/** Migrations that need Supabase-only schemas (storage) are applied in Supabase, not in PGlite. */
const SKIP = /supabase_only/;

export type Row = Record<string, unknown>;

export class TestDb {
  private constructor(private readonly pg: PGlite) {}

  static async create(): Promise<TestDb> {
    const pg = new PGlite();
    await pg.exec(readFileSync(join(here, 'shim.sql'), 'utf8'));
    for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith('.sql') && !SKIP.test(f)).sort()) {
      try {
        await pg.exec(readFileSync(join(migrationsDir, file), 'utf8'));
      } catch (e) {
        throw new Error(`migration ${file} failed: ${(e as Error).message}`);
      }
    }
    return new TestDb(pg);
  }

  /** Runs SQL as the database owner (like a migration, cron job or the SQL editor). */
  async admin<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
    await this.pg.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
    if (params.length === 0) {
      const results = await this.pg.exec(sql); // allows several statements
      return (results.at(-1)?.rows ?? []) as T[];
    }
    return (await this.pg.query<T>(sql, params)).rows;
  }

  /** Runs SQL as a signed-in user, with row-level security enforced. */
  async as<T extends Row = Row>(userId: string, sql: string, params: unknown[] = []): Promise<T[]> {
    await this.pg.exec(`reset role;`);
    await this.pg.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId]);
    await this.pg.exec(`set role authenticated;`);
    try {
      return (await this.pg.query<T>(sql, params)).rows;
    } finally {
      await this.pg.exec(`reset role;`);
    }
  }

  /** Runs SQL as a request without a signed-in user (the anon role), with row-level security enforced. */
  async anon<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
    await this.pg.exec(`reset role;`);
    await this.pg.query(`select set_config('request.jwt.claim.sub', '', false)`);
    await this.pg.exec(`set role anon;`);
    try {
      return (await this.pg.query<T>(sql, params)).rows;
    } finally {
      await this.pg.exec(`reset role;`);
    }
  }

  async asTx<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
    await this.pg.exec(`reset role;`);
    return this.pg.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId]);
      await tx.exec('set local role authenticated');
      return fn(tx);
    });
  }

  /** Pins "today" (Asia/Ho_Chi_Minh) for the rest of the test. */
  async setToday(isoDate: string): Promise<void> {
    await this.pg.exec(`reset role;`);
    await this.pg.query(`select set_config('app.today', $1, false)`, [isoDate]);
  }

  /** Creates a sign-in account (auth.users) and returns its id. */
  async account(email: string): Promise<string> {
    const [row] = await this.admin<{ id: string }>(
      `insert into auth.users (id, email) values (gen_random_uuid(), $1) returning id`, [email]);
    return row!.id;
  }

  async close(): Promise<void> {
    await this.pg.close();
  }
}

/** Expects a promise to be rejected with a message containing `fragment`. */
export async function rejects(p: Promise<unknown>, fragment: RegExp | string): Promise<void> {
  try {
    await p;
  } catch (e) {
    const msg = (e as Error).message;
    if (typeof fragment === 'string' ? msg.includes(fragment) : fragment.test(msg)) return;
    throw new Error(`rejected with "${msg}", expected ${fragment}`);
  }
  throw new Error(`expected rejection matching ${fragment}, but it succeeded`);
}
