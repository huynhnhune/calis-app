import { TestDb } from './harness';

export interface Group {
  db: TestDb;
  id: string;
  leader: string;
  /** Adds a member through the real invite flow, optionally setting their level. */
  member(name: string, level?: 'base' | 'mid' | 'adv'): Promise<string>;
}

/** A fresh database with one group led by Phi Le, "today" pinned to Thursday 2026-11-26. */
export async function setupGroup(today = '2026-11-26'): Promise<Group> {
  const db = await TestDb.create();
  await db.setToday(today);
  const leader = await db.account('phi@example.com');
  const [{ id }] = await db.admin<{ id: string }>(
    `select public.bootstrap_group('Calis Lê Văn Tám', $1, 'Phi Le') as id`, [leader]);
  let n = 0;
  return {
    db, id, leader,
    async member(name, level) {
      const uid = await db.account(`m${++n}@example.com`);
      const [{ code }] = await db.as<{ code: string }>(leader, `select public.create_invite() as code`);
      await db.as(uid, `select public.join_group($1, $2)`, [code, name]);
      if (level && level !== 'base') await db.as(leader, `select public.set_level($1, $2)`, [uid, level]);
      return uid;
    },
  };
}
