// Sample group for trial mode: Phi Le and nine members, a park session today, a different workout per level today
// (as in the prototype) and the one each level did last, a few days planned ahead, Đông's own workout and "Core 30 ngày", and "Thử thách 23 ngày", where Đông can no longer reach the minimum, and "Chăm chỉ 30 ngày", the consistency challenge Đông checks in on days 1 and 3.
import type { LocalDb, Tx } from './localDbTypes';

const MEMBERS: Array<[string, 'base' | 'mid' | 'adv']> = [
  ['Leo', 'adv'], ['Đông', 'mid'], ['Becky', 'mid'], ['Phát', 'mid'], ['Như', 'base'],
  ['Quậy', 'base'], ['Đài', 'base'], ['Ngọc', 'mid'], ['Nhật', 'adv'],
];
type Level = 'base' | 'mid' | 'adv';
type SeedItem = { section: string; exercise: string | null; combo: string | null; sets: number; reps: number };
const row = (exercise: string, sets: number, reps: number, section = 'main'): SeedItem => ({ section, exercise, combo: null, sets, reps });
const PULL_DAY = [row('joints', 1, 60, 'warm'), row('pullup', 3, 8), row('pushup', 3, 12), row('stretch', 1, 60, 'cool')];
const PUSH_DAY = [row('wrist', 1, 120, 'warm'), row('hs', 5, 30, 'skill'), row('pushup', 4, 12), row('dips', 4, 8), row('stretch', 1, 300, 'cool')];
// Default level plans from the migrations, and the days the leader gives Đông.
const BASE_PLAN = [1, 3, 5];
const MID_PLAN = [1, 2, 4, 5, 6];
const DONG_DAYS = [1, 4, 6];
const EXERCISE: Record<string, [name: string, unit: 'rep' | 's']> = {
  incline: ['Incline push-up', 'rep'], squat: ['Squat', 'rep'], plank: ['Plank', 's'], pushup: ['Push-up', 'rep'],
  dips: ['Dips', 'rep'], pike: ['Pike push-up', 'rep'], hs: ['Handstand tựa tường', 's'],
};

const one = async <T>(tx: Tx, sql: string, params: unknown[] = []) => (await tx.query<T>(sql, params)).rows[0]!;
async function insertRows(db: LocalDb, table: string, columns: string[], rows: unknown[][]): Promise<void> {
  if (!rows.length) return;
  const width = columns.length;
  const values = rows.map((row, i) => `(${row.map((_, j) => `$${i * width + j + 1}`).join(', ')})`).join(', ');
  await db.admin(`insert into public.${table} (${columns.join(', ')}) values ${values}`, rows.flat());
}

/** Returns member ids by display name. */
export async function seed(db: LocalDb, opts: { leader?: string; email?: (n: number) => string } = {}): Promise<Record<string, string>> {
  const account = async (email: string) =>
    (await db.admin<{ id: string }>(`insert into auth.users (id, email) values (gen_random_uuid(), $1) returning id`, [email]))[0]!.id;
  const ids: Record<string, string> = {};
  const phi = (ids['Phi Le'] = opts.leader ?? await account('phi@trial.local'));
  const [{ id: group }] = await db.admin<{ id: string }>(`select public.bootstrap_group('Calis Lê Văn Tám', $1, 'Phi Le') as id`, [phi]) as [{ id: string }];
  await db.as(phi, (tx) => tx.query(`select public.set_level($1, 'adv')`, [phi]));

  let n = 0;
  for (const [name, level] of MEMBERS) {
    const k = ++n;
    const id = (ids[name] = await account(opts.email ? opts.email(k) : `m${k}@trial.local`));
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

  const samples = await db.as(phi, async (tx) => {
    await tx.query(`select public.save_lesson(null, 'Pull day A', 'Giữ lưng thẳng.', $1::jsonb)`, [JSON.stringify(PULL_DAY)]);
    await tx.query(`select public.save_lesson(null, 'Push day A', 'Khởi động cổ tay kỹ trước handstand.', $1::jsonb)`, [JSON.stringify(PUSH_DAY)]);
    await tx.query(`select public.save_lesson(null, 'Chân và core', 'Pistol squat có thể bám cột để giữ thăng bằng.', $1::jsonb)`, [JSON.stringify([
      { section: 'warm', exercise: 'joints', combo: null, sets: 1, reps: 120 },
      { section: 'main', exercise: 'squat', combo: null, sets: 4, reps: 15 },
      { section: 'main', exercise: 'pistol', combo: null, sets: 3, reps: 5 },
      { section: 'acc', exercise: 'legraise', combo: null, sets: 3, reps: 12 },
      { section: 'cool', exercise: 'stretch', combo: null, sets: 1, reps: 300 },
    ])]);
    const combo = await one<{ id: string }>(tx, `select public.save_combo(null, '5md', $1::jsonb) as id`, [JSON.stringify([
      { exercise: 'pullup', reps: 5 }, { exercise: 'pushup', reps: 10 },
    ])]);
    await tx.query(`select public.save_lesson(null, 'Circuit 5md', 'Làm liền 5 pull-up rồi 10 push-up là 1 vòng.', $1::jsonb)`, [JSON.stringify([
      { section: 'warm', exercise: 'joints', combo: null, sets: 1, reps: 120 },
      { section: 'main', exercise: null, combo: combo.id, sets: 10, reps: 1 },
      { section: 'acc', exercise: 'hollow', combo: null, sets: 3, reps: 30 },
      { section: 'cool', exercise: 'stretch', combo: null, sets: 1, reps: 300 },
    ])]);
    const coreLesson = await one<{ id: string }>(tx, `select public.save_lesson(null, 'Core 30 ngày', 'Khoảng 15 phút mỗi ngày.', $1::jsonb) as id`, [JSON.stringify([
      { section: 'warm', exercise: 'joints', combo: null, sets: 1, reps: 90 },
      { section: 'main', exercise: 'hollow', combo: null, sets: 3, reps: 30 },
      { section: 'main', exercise: 'plank', combo: null, sets: 3, reps: 45 },
      { section: 'main', exercise: 'sideplank', combo: null, sets: 2, reps: 30 },
      { section: 'acc', exercise: 'deadbug', combo: null, sets: 3, reps: 10 },
      { section: 'cool', exercise: 'stretch', combo: null, sets: 1, reps: 180 },
    ])]);

    // Each level has its own workout and note today (the same ones as the prototype); a level resting that day gets none.
    // Ahead, Nâng cao has tomorrow's workout and Nền tảng its next training day; the other days are left for the leader.
    const assignLevel = async (level: Level, day: string, note: string, items: SeedItem[]) => {
      await tx.query('savepoint a');
      try {
        await tx.query(`select public.assign_workout($1::member_level, null, array[$2::date], $3::jsonb, $4)`,
          [level, day, JSON.stringify(items), note]);
        await tx.query('release savepoint a');
      } catch {
        await tx.query('rollback to savepoint a'); // nobody of this level trains that day
      }
    };
    await assignLevel('base', today, 'Tập chậm, xuống 3 giây ở mỗi rep. Ưu tiên đúng form hơn số rep.',
      [row('arow', 3, 10), row('incline', 3, 10), row('squat', 3, 15), row('plank', 3, 30, 'acc')]);
    await assignLevel('mid', today, 'Nghỉ 2 phút giữa các hiệp pull-up và dips.',
      [row('pullup', 4, 6), row('dips', 4, 8), row('pike', 3, 8), row('hollow', 3, 30, 'acc')]);
    await assignLevel('adv', today, 'Muscle-up negative: hạ người 5 giây, kiểm soát đoạn chuyển qua xà.', [
      { section: 'main', exercise: null, combo: combo.id, sets: 10, reps: 1 },
      row('mu_neg', 4, 3), row('tfl', 4, 12), row('pistol', 3, 5), row('lsit', 4, 15, 'acc'),
    ]);
    await assignLevel('adv', addDays(today, 1), 'Khởi động cổ tay kỹ trước handstand.', PUSH_DAY);
    await assignLevel('base', nextTrainingDay(today, BASE_PLAN), 'Incline tăng lên 12 rep, vẫn giữ nhịp chậm.',
      [row('arow', 3, 10), row('incline', 3, 12), row('squat', 3, 20), row('hollow', 3, 20, 'acc')]);
    const coreChallenge = await one<{ id: string }>(tx, `select public.create_challenge($1::jsonb) as id`, [JSON.stringify({
      name: 'Core 30 ngày', type: 'commit', min_rate: 0.75, penalty: 'Bao nước cả nhóm một buổi',
      // Started two days ago so the sample check-ins below fall inside it (a check-in before the start would rank above 100%).
      start_day: addDays(today, -2), end_day: addDays(today, 27), lesson_id: coreLesson.id,
    })]);
    // Đông has 12 of the 23 days and 10 days remain, so 96% is out of reach (challenges: "Minimum no longer reachable").
    const minimumChallenge = await one<{ id: string }>(tx, `select public.create_challenge($1::jsonb) as id`, [JSON.stringify({
      name: 'Thử thách 23 ngày', type: 'commit', min_rate: 0.96, penalty: 'Bao nước cả nhóm một buổi',
      start_day: addDays(today, -13), end_day: addDays(today, 9),
    })]);
    const totalChallenge = await one<{ id: string }>(tx, `select public.create_challenge($1::jsonb) as id`, [JSON.stringify({
      name: `${monthName(today)} – 7.000 Push-up`, type: 'total', exercise_id: 'pushup', target: 700, team_target: 7000,
      start_day: addDays(today, -15), end_day: addDays(today, 15), penalty: 'Người về chót bao cà phê.',
    })]);
    const progressChallenge = await one<{ id: string }>(tx, `select public.create_challenge($1::jsonb) as id`, [JSON.stringify({
      name: 'Treo xà lâu hơn', type: 'progress', exercise_id: 'hang', start_day: addDays(today, -15), end_day: addDays(today, 15),
      description: 'So sánh thời gian dead hang đầu kỳ và cuối kỳ.',
    })]);
    const futureChallenge = await one<{ id: string }>(tx, `select public.create_challenge($1::jsonb) as id`, [JSON.stringify({
      name: `${monthName(addDays(today, 35))} – Không bỏ buổi`, type: 'consistency', target: 26,
      start_day: addDays(today, 7), end_day: addDays(today, 37),
    })]);
    const consistencyChallenge = await one<{ id: string }>(tx, `select public.create_challenge($1::jsonb) as id`, [JSON.stringify({
      name: 'Chăm chỉ 30 ngày', type: 'consistency', target: 26, start_day: addDays(today, -4), end_day: addDays(today, 25),
    })]);
    const endedChallenge = await one<{ id: string }>(tx, `select public.create_challenge($1::jsonb) as id`, [JSON.stringify({
      name: `${monthName(addDays(today, -45))} – Squat 3.000`, type: 'total', exercise_id: 'squat', target: 500, team_target: 3000,
      start_day: addDays(today, -60), end_day: addDays(today, -31),
    })]);
    return { coreChallenge: coreChallenge.id, minimumChallenge: minimumChallenge.id, totalChallenge: totalChallenge.id,
      progressChallenge: progressChallenge.id, futureChallenge: futureChallenge.id, consistencyChallenge: consistencyChallenge.id,
      endedChallenge: endedChallenge.id };
  });
  await seedChallengeProgress(db, ids, samples, today);
  await seedProfileHistory(db, ids, today, group);
  await seedSessions(db, phi, ids, group, today);
  await seedFeed(db, ids, group, samples, today);
  await db.as(phi, (tx) => tx.query('select public.leader_set_training_days($1, $2::smallint[])', [ids['Đông'], DONG_DAYS]));
  // Đông's shoulder still hurts (he skipped dips last time), so the next day he trains (today when he comes to the
  // park session) has a workout of his own without dips.
  await db.as(phi, async (tx) => {
    for (let offset = 0; offset < 7; offset++) {
      await tx.query('savepoint d');
      try {
        await tx.query(`select public.assign_workout(null::member_level, $1::uuid, array[$2::date], $3::jsonb, $4)`, [
          ids['Đông'], addDays(today, offset),
          JSON.stringify([row('pullup', 4, 6), row('band_pull', 3, 15), row('squat', 4, 15), row('hollow', 3, 30, 'acc')]),
          'Vai trái còn hơi đau nên bỏ dips và pike. Nếu đau tăng thì dừng và báo anh.',
        ]);
        await tx.query('release savepoint d');
        return;
      } catch {
        await tx.query('rollback to savepoint d'); // Đông rests that day
      }
    }
  });
  return ids;
}

async function seedChallengeProgress(
  db: LocalDb,
  ids: Record<string, string>,
  challenges: { coreChallenge: string; minimumChallenge: string; totalChallenge: string; progressChallenge: string; futureChallenge: string; consistencyChallenge: string; endedChallenge: string },
  today: string,
): Promise<void> {
  const all = ['Phi Le', ...MEMBERS.map(([name]) => name)];
  const core = ['Phi Le', 'Nhật', 'Đài', 'Đông'];
  const progress = ['Phi Le', 'Leo', 'Đông', 'Becky', 'Phát', 'Như', 'Nhật', 'Ngọc'];
  const future = ['Phi Le', 'Đông', 'Phát', 'Như', 'Becky', 'Đài', 'Nhật'];
  const steady = ['Phi Le', 'Đông', 'Nhật'];
  const ended = ['Phi Le', 'Leo', 'Đông', 'Phát', 'Như', 'Quậy'];
  const baseline = [95, 88, 52, 40, 60, 25, 70, 30];
  const membershipRows = [
    ...core.map((name) => [challenges.coreChallenge, ids[name]!, null]),
    ...[[challenges.minimumChallenge, ids['Đông']!, null]],
    ...all.map((name) => [challenges.totalChallenge, ids[name]!, null]),
    ...progress.map((name, i) => [challenges.progressChallenge, ids[name]!, baseline[i]!]),
    ...future.map((name) => [challenges.futureChallenge, ids[name]!, null]),
    ...steady.map((name) => [challenges.consistencyChallenge, ids[name]!, null]),
    ...ended.map((name) => [challenges.endedChallenge, ids[name]!, null]),
  ];
  await insertRows(db, 'challenge_members', ['challenge_id', 'user_id', 'baseline'], membershipRows);

  const coreEntries = ['Phi Le', 'Nhật', 'Đài'].flatMap((name, i) => [
    [challenges.coreChallenge, ids[name]!, addDays(today, -2), 1],
    ...(i < 2 ? [[challenges.coreChallenge, ids[name]!, addDays(today, -1), 1]] : []),
  ]);
  const minimumEntries = Array.from({ length: 12 }, (_, i) => [challenges.minimumChallenge, ids['Đông']!, addDays(today, -13 + i), 1]);
  const totalEntries = all.flatMap((name, i) => [
    [challenges.totalChallenge, ids[name]!, addDays(today, -10), [160, 130, 120, 110, 100, 90, 85, 75, 65, 55][i]!],
    [challenges.totalChallenge, ids[name]!, addDays(today, -1), [110, 100, 90, 85, 80, 75, 70, 65, 60, 55][i]!],
  ]);
  const progressEntries = progress.map((name, i) => [
    challenges.progressChallenge, ids[name]!, addDays(today, -1), baseline[i]! + [23, 16, 18, 18, 6, 16, 22, 14][i]!,
  ]);
  const steadyEntries = [
    [challenges.consistencyChallenge, ids['Đông']!, addDays(today, -4), 1],
    [challenges.consistencyChallenge, ids['Đông']!, addDays(today, -2), 1],
    ...[-4, -3, -2, -1].map((offset) => [challenges.consistencyChallenge, ids['Phi Le']!, addDays(today, offset), 1]),
    [challenges.consistencyChallenge, ids['Nhật']!, addDays(today, -4), 1],
  ];
  const endedEntries = ended.map((name, i) => [
    challenges.endedChallenge, ids[name]!, addDays(today, -40), [300, 240, 230, 260, 200, 150][i]!,
  ]);
  await insertRows(db, 'challenge_entries', ['challenge_id', 'user_id', 'day', 'value'],
    [...coreEntries, ...minimumEntries, ...totalEntries, ...progressEntries, ...steadyEntries, ...endedEntries]);
}

async function seedProfileHistory(db: LocalDb, ids: Record<string, string>, today: string, group: string): Promise<void> {
  const profiles: Array<[string, 'base' | 'mid' | 'adv']> = [['Phi Le', 'adv'], ...MEMBERS];
  const records: Record<'base' | 'mid' | 'adv', Record<string, number[]>> = {
    base: { pushup: [9, 13, 16], pullup: [1, 2, 3], dips: [3, 5, 6], plank: [40, 52, 62], hang: [25, 34, 41] },
    mid: { pushup: [24, 27, 30], pullup: [6, 8, 9], dips: [10, 12, 14], plank: [75, 90, 100], hang: [50, 60, 70] },
    adv: { pushup: [35, 39, 42], pullup: [13, 15, 16], dips: [18, 20, 22], plank: [120, 138, 150], hang: [90, 104, 112] },
  };
  const measuredDays = [-90, -45, -5];
  const testRows = profiles.flatMap(([name, level]) =>
    Object.entries(records[level]).flatMap(([test, values]) =>
      values.map((value, i) => [ids[name]!, test, value, addDays(today, measuredDays[i]!)])));
  await insertRows(db, 'fitness_tests', ['user_id', 'test', 'value', 'measured_on'], testRows);

  const bodyRows = profiles.flatMap(([name, level]) => {
    const weight = level === 'adv' ? [72, 71, 70.5] : level === 'mid' ? [65, 64, 63.5] : [58, 57, 56.5];
    return (['weight', 'waist', 'chest', 'arm', 'rhr'] as const).flatMap((metric, metricIndex) => {
      const start = metric === 'weight' ? weight[0]! : metric === 'waist' ? 82 + metricIndex : metric === 'chest' ? 94 + metricIndex : metric === 'arm' ? 31 + metricIndex : 72 + metricIndex;
      const change = metric === 'rhr' ? -3 : metric === 'chest' || metric === 'arm' ? 1 : -2;
      return [0, 1, 2].map((i) => [ids[name]!, metric, start + change * i / 2, addDays(today, measuredDays[i]!)]);
    });
  });
  await insertRows(db, 'body_metrics', ['user_id', 'metric', 'value', 'measured_on'], bodyRows);

  // The last workout of each level before today, so "bài đã giao gần đây" and the start of a new workout have something
  // real to show. Members' history on those days matches it; Đông skipped the dips (sore shoulder) on the Trung cấp one.
  const skipDay = previousTrainingDay(today, MID_PLAN);
  const past: Record<Level, { day: string; note: string; items: Array<[string, number, number]> }> = {
    base: { day: previousTrainingDay(today, BASE_PLAN), note: 'Giữ hông thẳng khi plank.', items: [['incline', 3, 10], ['squat', 3, 15], ['plank', 3, 30]] },
    mid: { day: skipDay, note: 'Khóa khuỷu tay ở trên mỗi rep.', items: [['pushup', 4, 12], ['dips', 4, 8], ['pike', 3, 8]] },
    adv: { day: addDays(today, -1), note: 'Handstand tựa tường: siết bụng, mắt nhìn giữa hai tay.', items: [['pushup', 4, 15], ['dips', 4, 10], ['hs', 5, 30]] },
  };
  for (const [level, workout] of Object.entries(past)) {
    const assignment = (await db.admin<{ id: string }>(
      `insert into public.assignments (group_id, day, target_level, note, created_by)
       values ($1, $2::date, $3::member_level, $4, $5) returning id`,
      [group, workout.day, level, workout.note, ids['Phi Le']],
    ))[0]!.id;
    await insertRows(db, 'assignment_items', ['assignment_id', 'position', 'section', 'exercise_id', 'combo_id', 'sets', 'reps'],
      workout.items.map(([exercise, sets, reps], i) => [assignment, i + 1, 'main', exercise, null, sets, reps]));
  }
  const snapshotOf = (items: Array<[string, number, number]>) => items.map(([exercise, sets, reps], i) => ({
    position: i + 1, section: 'main', exercise, combo: null, sets, reps, name: EXERCISE[exercise]![0], unit: EXERCISE[exercise]![1], parts: null,
  }));

  const historyRows: unknown[][] = [];
  for (const [name, level] of profiles) {
    const plan = level === 'adv' ? [0, 1, 2, 3, 4, 5, 6] : level === 'mid' ? MID_PLAN : BASE_PLAN;
    const historyItems = level === 'base'
      ? [
        { position: 1, section: 'warm', exercise: 'joints', combo: null, sets: 1, reps: 60, name: 'Xoay khớp vai, hông', unit: 's', parts: null },
        { position: 2, section: 'main', exercise: 'incline', combo: null, sets: 3, reps: 10, name: 'Incline push-up', unit: 'rep', parts: null },
        { position: 3, section: 'main', exercise: 'squat', combo: null, sets: 3, reps: 15, name: 'Squat', unit: 'rep', parts: null },
      ]
      : level === 'mid'
        ? [
          { position: 1, section: 'warm', exercise: 'joints', combo: null, sets: 1, reps: 60, name: 'Xoay khớp vai, hông', unit: 's', parts: null },
          { position: 2, section: 'main', exercise: 'pullup', combo: null, sets: 4, reps: 6, name: 'Pull-up', unit: 'rep', parts: null },
          { position: 3, section: 'main', exercise: 'dips', combo: null, sets: 4, reps: 8, name: 'Dips', unit: 'rep', parts: null },
        ]
        : [
          { position: 1, section: 'warm', exercise: 'joints', combo: null, sets: 1, reps: 60, name: 'Xoay khớp vai, hông', unit: 's', parts: null },
          { position: 2, section: 'main', exercise: 'pullup', combo: null, sets: 3, reps: 8, name: 'Pull-up', unit: 'rep', parts: null },
          { position: 3, section: 'main', exercise: 'pushup', combo: null, sets: 3, reps: 12, name: 'Push-up', unit: 'rep', parts: null },
        ];
    const offsets = name === 'Leo' || name === 'Phi Le'
      ? Array.from({ length: 23 }, (_, i) => i + 1)
      : Array.from({ length: 28 }, (_, i) => i + 1).filter((offset) => {
        const day = new Date(`${addDays(today, -offset)}T00:00:00Z`).getUTCDay();
        return plan.includes(day) && offset % 3 !== 0;
      });
    for (const offset of new Set([...offsets, ...(name === 'Đông' ? [betweenDays(today, skipDay)] : [])])) {
      const day = addDays(today, -offset);
      const isSkip = name === 'Đông' && day === skipDay;
      const items = past[level].day === day ? snapshotOf(past[level].items) : historyItems;
      const progress = isSkip
        ? [{ done: true, skip: null }, { done: false, skip: 'Vai trái còn đau' }, { done: true, skip: null }]
        : items.map(() => ({ done: true, skip: null }));
      historyRows.push([
        ids[name]!, group, day, 'self', JSON.stringify(progress),
        new Date(`${day}T12:00:00Z`).toISOString(),
        isSkip ? null : JSON.stringify({ items, progress }),
      ]);
    }
  }
  await insertRows(db, 'day_entries', ['user_id', 'group_id', 'day', 'mode', 'progress', 'completed_at', 'snapshot'], historyRows);
}

async function seedSessions(db: LocalDb, phi: string, ids: Record<string, string>, group: string, today: string): Promise<void> {
  await db.as(phi, async (tx) => {
    await one<{ id: string }>(tx, `select public.add_session($1::date, '06:00', 'Test chỉ số 2 tuần/lần', 'Test max push-up, pull-up, dips và plank.', 'Công viên') as id`,
      [addDays(today, 5)]);
    const cancelled = await one<{ id: string }>(tx, `select public.add_session($1::date, '18:00', 'Buổi tập chung', null, null) as id`,
      [addDays(today, 9)]);
    await tx.query(`select public.cancel_session($1, 'Công viên đóng cửa do có sự kiện')`, [cancelled.id]);
  });

  const pastDay = addDays(today, -7);
  const past = (await db.admin<{ id: string }>(
    `insert into public.sessions (group_id, day, start_time, title, plan, kind)
     values ($1, $2::date, '18:00', 'Push day', 'Push-up, dips và handstand.', 'fixed') returning id`,
    [group, pastDay],
  ))[0]!.id;
  const attendees = ['Phi Le', 'Leo', 'Đông', 'Becky', 'Phát', 'Như', 'Nhật'];
  await insertRows(db, 'rsvps', ['session_id', 'user_id', 'going'], attendees.map((name) => [past, ids[name]!, true]));
  await insertRows(db, 'checkins', ['session_id', 'user_id'], attendees.map((name) => [past, ids[name]!]));
  // The check-in trigger stamps its feed events with now(); move them to that session so they sit below this week's news.
  await db.admin(`update public.feed_events set created_at = ($1::date + time '19:00') at time zone 'Asia/Ho_Chi_Minh'
                   where kind = 'checkin' and payload->>'session_id' = $2`, [pastDay, past]);
}

async function seedFeed(
  db: LocalDb,
  ids: Record<string, string>,
  group: string,
  challenges: { totalChallenge: string },
  today: string,
): Promise<void> {
  const stories = [
    { who: 'Đông', kind: 'pr', payload: { test: 'dips', value: 15, previous: 13 }, age: 2,
      reactions: { fire: ['Phi Le', 'Như', 'Becky'], muscle: ['Leo'] },
      comments: [{ who: 'Phi Le', body: 'Form chuẩn rồi, tuần sau thử dips đeo tạ nhé.' }] },
    { who: 'Becky', kind: 'challenge_rank', payload: { challenge_id: challenges.totalChallenge, rank: 5 }, age: 5,
      reactions: { clap: ['Như', 'Đông'], wow: ['Phát'] },
      comments: [{ who: 'Phát', body: 'Mai lấy lại hạng 😤' }] },
    { who: 'Phi Le', kind: 'skill', payload: { skill: 'front_lever', stage: 3 }, age: 26,
      reactions: { fire: ['Leo', 'Đông', 'Becky', 'Phát', 'Như', 'Quậy', 'Nhật', 'Đài', 'Ngọc'], wow: ['Quậy'] }, comments: [] },
    { who: 'Như', kind: 'streak', payload: { days: 28 }, age: 30,
      reactions: { fire: ['Phi Le', 'Becky'], clap: ['Leo', 'Quậy'] }, comments: [] },
    { who: 'Leo', kind: 'checkin', payload: { session_id: 'sample' }, age: 60,
      reactions: { muscle: ['Leo', 'Đông', 'Phát', 'Như'] }, comments: [{ who: 'Quậy', body: 'Tuần này em đi được rồi.' }] },
  ];
  const reactionRows: unknown[][] = [];
  const commentRows: unknown[][] = [];
  const emoji = { fire: 'fire', muscle: 'muscle', clap: 'clap', wow: 'wow' } as const;
  for (const story of stories) {
    const event = (await db.admin<{ id: string }>(
      `insert into public.feed_events (group_id, actor, kind, payload, created_at)
       values ($1, $2, $3, $4::jsonb, $5::timestamptz) returning id`,
      [group, ids[story.who]!, story.kind, JSON.stringify(story.payload), new Date(Date.now() - story.age * 3_600_000).toISOString()],
    ))[0]!;
    for (const [reaction, names] of Object.entries(story.reactions)) {
      for (const name of names) reactionRows.push([event.id, ids[name]!, emoji[reaction as keyof typeof emoji]]);
    }
    story.comments.forEach((comment, i) => commentRows.push([
      event.id, ids[comment.who]!, comment.body, new Date(Date.now() - (story.age - i) * 3_600_000).toISOString(),
    ]));
  }
  await insertRows(db, 'reactions', ['event_id', 'user_id', 'emoji'], reactionRows);
  await insertRows(db, 'comments', ['event_id', 'user_id', 'body', 'created_at'], commentRows);

  await insertRows(db, 'skill_progress', ['user_id', 'skill', 'stage', 'best', 'achieved_on', 'verified_by'], [
    [ids['Phi Le'], 'front_lever', 3, '3 × 8s', addDays(today, -1), ids['Phi Le']],
    [ids['Phi Le'], 'planche', 1, '12s', addDays(today, -6), ids['Phi Le']],
    [ids['Leo'], 'handstand', 2, '25s', addDays(today, -9), ids['Phi Le']],
    [ids['Đông'], 'muscle_up', 1, '4 rep', addDays(today, -8), null],
  ]);
}

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function monthName(iso: string): string {
  return `Tháng ${Number(iso.slice(5, 7))}`;
}

function betweenDays(from: string, to: string): number {
  return Math.round((new Date(`${from}T00:00:00Z`).getTime() - new Date(`${to}T00:00:00Z`).getTime()) / 86_400_000);
}

function weekdayOf(iso: string): number {
  return new Date(`${iso}T00:00:00Z`).getUTCDay();
}

/** The first day after `from` that falls on one of the weekdays. */
function nextTrainingDay(from: string, weekdays: number[]): string {
  for (let offset = 1; offset <= 7; offset++) {
    const day = addDays(from, offset);
    if (weekdays.includes(weekdayOf(day))) return day;
  }
  throw new Error('No next training day found');
}

function previousTrainingDay(today: string, weekdays: number[]): string {
  for (let offset = 1; offset <= 7; offset++) {
    const day = addDays(today, -offset);
    if (weekdays.includes(new Date(`${day}T00:00:00Z`).getUTCDay())) return day;
  }
  throw new Error('No previous training day found');
}
