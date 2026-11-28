// Sample group for trial mode: Phi Le and nine members, a park session today, today's lesson, "Core 30 ngày".
import type { LocalDb, Tx } from './localDb';

const MEMBERS: Array<[string, 'base' | 'mid' | 'adv']> = [
  ['Becky', 'mid'], ['Leo', 'adv'], ['Đông', 'mid'], ['Đài', 'base'], ['Quậy', 'base'],
  ['Phát', 'mid'], ['Như', 'base'], ['Ngọc', 'mid'], ['Nhật', 'adv'],
];
const LESSON = [
  { section: 'warm', exercise: 'joints', combo: null, sets: 1, reps: 60 },
  { section: 'main', exercise: 'pullup', combo: null, sets: 3, reps: 8 },
  { section: 'main', exercise: 'pushup', combo: null, sets: 3, reps: 12 },
  { section: 'cool', exercise: 'stretch', combo: null, sets: 1, reps: 60 },
];

const one = async <T>(tx: Tx, sql: string, params: unknown[] = []) => (await tx.query<T>(sql, params)).rows[0]!;

/** Returns member ids by display name. */
export async function seed(db: LocalDb): Promise<Record<string, string>> {
  const account = async (email: string) =>
    (await db.admin<{ id: string }>(`insert into auth.users (id, email) values (gen_random_uuid(), $1) returning id`, [email]))[0]!.id;
  const ids: Record<string, string> = {};
  const phi = (ids['Phi Le'] = await account('phi@trial.local'));
  const [{ id: group }] = await db.admin<{ id: string }>(`select public.bootstrap_group('Calis Lê Văn Tám', $1, 'Phi Le') as id`, [phi]) as [{ id: string }];
  await db.as(phi, (tx) => tx.query(`select public.set_level($1, 'adv')`, [phi]));

  let n = 0;
  for (const [name, level] of MEMBERS) {
    const id = (ids[name] = await account(`m${++n}@trial.local`));
    const { code } = await db.as(phi, (tx) => one<{ code: string }>(tx, `select public.create_invite() as code`));
    await db.as(id, (tx) => tx.query(`select public.join_group($1, $2)`, [code, name]));
    if (level !== 'base') await db.as(phi, (tx) => tx.query(`select public.set_level($1, $2)`, [id, level]));
  }

  await db.admin(`select public.ensure_fixed_sessions($1)`, [group]);
  const today = (await db.admin<{ t: string }>(`select public.app_today()::text as t`))[0]!.t;
  const { id: session } = await db.as(phi, async (tx) => {
    const s = (await tx.query<{ id: string }>(`select id from public.sessions where day = $1::date order by start_time limit 1`, [today])).rows[0];
    return s ?? one<{ id: string }>(tx, `select public.add_session($1::date, '18:00', 'Buổi tập chung', null, null) as id`, [today]);
  });
  for (const name of ['Becky', 'Đông']) await db.as(ids[name]!, (tx) => tx.query(`select public.answer_session($1, true)`, [session]));

  await db.as(phi, async (tx) => {
    await tx.query(`select public.save_lesson(null, 'Pull day A', 'Giữ lưng thẳng.', $1::jsonb)`, [JSON.stringify(LESSON)]);
    for (const level of ['base', 'mid', 'adv']) {
      await tx.query('savepoint a');
      try {
        await tx.query(`select public.assign_workout($1::member_level, null, array[$2::date], $3::jsonb, 'Nghỉ 90 giây giữa các hiệp.')`,
          [level, today, JSON.stringify(LESSON)]);
        await tx.query('release savepoint a');
      } catch {
        await tx.query('rollback to savepoint a'); // nobody of this level trains today
      }
    }
    await tx.query(`select public.create_challenge($1::jsonb)`, [JSON.stringify({
      name: 'Core 30 ngày', type: 'commit', min_rate: 0.75, penalty: 'Bao nước cả nhóm một buổi',
      start_day: addDays(today, -5), end_day: addDays(today, 24),
    })]);
  });
  return ids;
}

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
