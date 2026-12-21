// Trial mode database: the production migrations running in PGlite inside the page
// (knowledge/decisions/e2e-trial-mode.md). Loaded only when VITE_LOCAL_DB is set.
import { PGlite } from '@electric-sql/pglite';
import shim from '../../../../../../supabase/tests/shim.sql?raw';
import type { LocalDb } from './localDbTypes';

export type { LocalDb, Row, Tx } from './localDbTypes';

const migrations = import.meta.glob('../../../../../../supabase/migrations/*.sql', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export async function openLocalDb(): Promise<LocalDb> {
  // Dates, times and timestamps stay strings and numerics become numbers, as PostgREST returns them.
  const keep = (v: string) => v;
  const pg = new PGlite({ parsers: { 1082: keep, 1083: keep, 1114: keep, 1184: keep, 1700: (v: string) => Number(v) } });
  await pg.exec(shim);
  for (const file of Object.keys(migrations).sort()) {
    if (/supabase_only/.test(file)) continue;
    try {
      await pg.exec(migrations[file]!);
    } catch (e) {
      throw new Error(`migration ${file.split('/').pop()} failed: ${(e as Error).message}`);
    }
  }
  return {
    async admin(sql, params = []) {
      return pg.transaction(async (tx) => (params.length ? (await tx.query(sql, params)).rows : (await tx.exec(sql)).at(-1)?.rows ?? []) as never);
    },
    async as(userId, fn) {
      return pg.transaction(async (tx) => {
        await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId]);
        await tx.exec('set local role authenticated');
        return fn(tx);
      });
    },
  };
}
