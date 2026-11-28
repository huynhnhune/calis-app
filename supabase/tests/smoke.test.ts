import { describe, expect, it } from 'vitest';
import { TestDb } from './harness';

describe('test harness', () => {
  it('enforces row-level security for signed-in users', async () => {
    const db = await TestDb.create();
    const a = await db.account('a@example.com');
    const b = await db.account('b@example.com');
    await db.admin(`create table public.notes (owner uuid, body text);
      alter table public.notes enable row level security;
      create policy own on public.notes for select using (owner = auth.uid());`);
    await db.admin(`insert into public.notes values ($1, 'a'), ($2, 'b')`, [a, b]);
    const rows = await db.as<{ body: string }>(a, `select body from public.notes`);
    expect(rows.map((r) => r.body)).toEqual(['a']);
    await db.close();
  });
});
