import postgres from 'postgres';
import type { LocalDb, Row, Tx } from '../../apps/web/src/shared/api/local/localDbTypes.ts';
import { resetDemoGroup } from './demo-group.ts';

const { DATABASE_URL, DEMO_EMAIL } = process.env;
if (!DATABASE_URL || !DEMO_EMAIL) {
  console.error('Set DATABASE_URL and DEMO_EMAIL');
  process.exit(1);
}

const sql = postgres(DATABASE_URL, {
  max: 1,
  prepare: false,
  types: {
    keep: { to: 25, from: [1082, 1083, 1114, 1184], serialize: (x: string) => x, parse: (x: string) => x },
    num: { to: 1700, from: [1700], serialize: String, parse: Number },
  },
});

const db: LocalDb = {
  async admin<T extends Row = Row>(q: string, p: unknown[] = []): Promise<T[]> {
    return (await sql.begin((tx) => tx.unsafe(q, p as never[]))) as unknown as T[];
  },
  async as<T>(uid: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
    return sql.begin(async (tx) => {
      await tx.unsafe(`select set_config('request.jwt.claim.sub', $1, true)`, [uid]);
      await tx.unsafe('set local role authenticated');
      return fn({
        query: async (q, p = []) => {
          const r = await tx.unsafe(q, p as never[]);
          return { rows: [...r] as never[], fields: (r.columns ?? []).map((c) => ({ name: c.name })) };
        },
      });
    });
  },
};

try {
  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const { groupId } = await resetDemoGroup(db, DEMO_EMAIL, stamp);
  console.log(`Demo group ${groupId} is ready for ${DEMO_EMAIL}`);
} finally {
  await sql.end();
}
