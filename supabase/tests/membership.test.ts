// spec: openspec/specs/membership/spec.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TestDb, rejects } from './harness';

let db: TestDb;
let phi: string; // leader
let group: string;

async function newMember(email: string, name: string): Promise<string> {
  const id = await db.account(email);
  const [{ code }] = await db.as<{ code: string }>(phi, `select public.create_invite() as code`);
  await db.as(id, `select public.join_group($1, $2)`, [code, name]);
  return id;
}

beforeEach(async () => {
  db = await TestDb.create();
  phi = await db.account('phi@example.com');
  [{ id: group }] = await db.admin<{ id: string }>(
    `select public.bootstrap_group('Calis Lê Văn Tám', $1, 'Phi Le') as id`, [phi]);
});
afterEach(() => db.close());

describe('Requirement: One leader per group', () => {
  it('Group is created with its first leader', async () => {
    const rows = await db.as<{ role: string }>(phi, `select role from public.memberships where user_id = $1`, [phi]);
    expect(rows[0]?.role).toBe('leader');
  });

  it('Joining never creates a second leader', async () => {
    const leo = await newMember('leo@example.com', 'Leo');
    const rows = await db.as<{ role: string }>(leo, `select role from public.memberships where user_id = $1`, [leo]);
    expect(rows[0]?.role).toBe('member');
  });
});

describe('Requirement: Invite codes', () => {
  it('Leader creates a code', async () => {
    const [{ code }] = await db.as<{ code: string }>(phi, `select public.create_invite() as code`);
    expect(code).toMatch(/^LVT-[A-Z2-9]{4}$/);
    const [inv] = await db.as<{ days: number }>(phi,
      `select round(extract(epoch from expires_at - now()) / 86400) as days from public.invites where code = $1`, [code]);
    expect(Number(inv?.days)).toBe(7);

    await db.as(phi, `select public.create_invite()`);
    const late = await db.account('late@example.com');
    await rejects(db.as(late, `select public.join_group($1, 'Late')`, [code]), 'invite code is invalid');
  });

  it('A member cannot create codes', async () => {
    const leo = await newMember('leo@example.com', 'Leo');
    await rejects(db.as(leo, `select public.create_invite()`), 'only the leader');
  });
});

describe('Requirement: Joining with a code', () => {
  it('Valid code', async () => {
    const leo = await newMember('leo@example.com', 'Leo');
    const rows = await db.as<{ level: string; group_id: string }>(leo,
      `select level, group_id from public.memberships where user_id = $1`, [leo]);
    expect(rows[0]).toEqual({ level: 'base', group_id: group });
  });

  it('Expired code', async () => {
    const [{ code }] = await db.as<{ code: string }>(phi, `select public.create_invite() as code`);
    await db.admin(`update public.invites set expires_at = now() - interval '1 day' where code = $1`, [code]);
    const leo = await db.account('leo@example.com');
    await rejects(db.as(leo, `select public.join_group($1, 'Leo')`, [code]), 'invite code has expired');
    const rows = await db.admin(`select 1 from public.memberships where user_id = $1`, [leo]);
    expect(rows).toHaveLength(0);
  });

  it('Already a member', async () => {
    const [{ code }] = await db.as<{ code: string }>(phi, `select public.create_invite() as code`);
    await db.as(phi, `select public.join_group($1, 'Phi Le')`, [code]);
    const rows = await db.as<{ role: string; level: string }>(phi,
      `select role, level from public.memberships where user_id = $1`, [phi]);
    expect(rows[0]).toEqual({ role: 'leader', level: 'adv' });
  });
});

describe('Requirement: Levels', () => {
  it('Leader changes a level', async () => {
    const dong = await newMember('dong@example.com', 'Đông');
    await db.as(phi, `select public.set_level($1, 'mid')`, [dong]);
    const rows = await db.as<{ level: string }>(dong, `select level from public.memberships where user_id = $1`, [dong]);
    expect(rows[0]?.level).toBe('mid');
  });

  it('Member tries to change a level', async () => {
    const leo = await newMember('leo@example.com', 'Leo');
    await rejects(db.as(leo, `select public.set_level($1, 'adv')`, [leo]), 'only the leader');
    await db.as(leo, `update public.memberships set level = 'adv' where user_id = $1`, [leo]);
    const rows = await db.admin<{ level: string }>(`select level from public.memberships where user_id = $1`, [leo]);
    expect(rows[0]?.level).toBe('base');
  });
});

describe('Requirement: Group visibility', () => {
  it('Reading another group', async () => {
    const other = await db.account('other@example.com');
    const [{ id: otherGroup }] = await db.admin<{ id: string }>(
      `select public.bootstrap_group('Another group', $1, 'Other') as id`, [other]);
    const leo = await newMember('leo@example.com', 'Leo');
    expect(await db.as(leo, `select * from public.memberships where group_id = $1`, [otherGroup])).toHaveLength(0);
    expect(await db.as(leo, `select * from public.profiles where id = $1`, [other])).toHaveLength(0);
    expect(await db.as(leo, `select * from public.memberships where group_id = $1`, [group])).toHaveLength(2);
  });
});
