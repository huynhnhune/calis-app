import type { LocalDb } from '../../apps/web/src/shared/api/local/localDbTypes.ts';
import { seed } from '../../apps/web/src/shared/api/local/seed.ts';

export async function resetDemoGroup(db: LocalDb, demoEmail: string, stamp: string): Promise<{ groupId: string; leaderId: string }> {
  const [account] = await db.admin<{ id: string }>(`select id from auth.users where lower(email) = lower($1)`, [demoEmail]);
  if (!account) throw new Error('demo account not found: sign in once with it first');
  const id = account.id;

  const [membership] = await db.admin<{ group_id: string }>(`select group_id from public.memberships where user_id = $1`, [id]);
  if (membership) {
    const [{ others }] = await db.admin<{ others: number }>(
      `select count(*)::int as others
         from public.memberships m
         join auth.users u on u.id = m.user_id
        where m.group_id = $1 and m.user_id <> $2 and u.email not like '%@demo.calis.invalid'`,
      [membership.group_id, id],
    );
    if (others > 0) throw new Error('the demo account is in a real group; nothing was changed');
    await db.admin(`delete from public.memberships where user_id = $1`, [id]);
  }

  for (const table of ['day_entries', 'fitness_tests', 'body_metrics', 'skill_progress', 'member_plans']) {
    await db.admin(`delete from public.${table} where user_id = $1`, [id]);
  }

  await seed(db, { leader: id, email: (n) => `demo-${stamp}-${n}@demo.calis.invalid` });
  const [{ group_id }] = await db.admin<{ group_id: string }>(`select group_id from public.memberships where user_id = $1`, [id]);
  return { groupId: group_id, leaderId: id };
}
