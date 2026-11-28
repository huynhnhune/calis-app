-- Capabilities: workout-library and workout-assignment
-- (openspec/specs/workout-library/spec.md, openspec/specs/workout-assignment/spec.md)

create table public.exercises (
  id text primary key,
  name text not null,
  unit text not null check (unit in ('rep', 's'))
);
insert into public.exercises (id, name, unit) values
  ('pushup', 'Push-up', 'rep'), ('incline', 'Incline push-up', 'rep'), ('pullup', 'Pull-up', 'rep'),
  ('arow', 'Australian row', 'rep'), ('dips', 'Dips', 'rep'), ('squat', 'Squat', 'rep'),
  ('pistol', 'Pistol squat (mỗi chân)', 'rep'), ('pike', 'Pike push-up', 'rep'), ('mu_neg', 'Muscle-up negative', 'rep'),
  ('legraise', 'Leg raise', 'rep'), ('lunge', 'Lunge (mỗi chân)', 'rep'), ('band_pull', 'Band pull-apart', 'rep'),
  ('deadbug', 'Dead bug (mỗi bên)', 'rep'), ('vup', 'V-up', 'rep'),
  ('plank', 'Plank', 's'), ('sideplank', 'Side plank (mỗi bên)', 's'), ('hollow', 'Hollow body hold', 's'),
  ('hang', 'Dead hang', 's'), ('lsit', 'L-sit', 's'), ('tfl', 'Tuck front lever', 's'), ('hs', 'Handstand tựa tường', 's'),
  ('wrist', 'Khởi động cổ tay', 's'), ('joints', 'Xoay khớp vai, hông', 's'), ('stretch', 'Giãn cơ toàn thân', 's');

create table public.combos (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  code text not null check (length(trim(code)) between 1 and 12),
  parts jsonb not null, -- [{ "exercise": "pullup", "reps": 5 }, ...]
  created_at timestamptz not null default now()
);
create unique index combos_code on public.combos (group_id, lower(code));

create type public.lesson_section as enum ('warm', 'skill', 'main', 'acc', 'cool');

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  note text,
  created_at timestamptz not null default now()
);

create table public.lesson_items (
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  position int not null,
  section public.lesson_section not null,
  exercise_id text references public.exercises (id),
  combo_id uuid references public.combos (id) on delete cascade,
  sets int not null check (sets > 0),
  reps int not null default 1 check (reps > 0),
  primary key (lesson_id, position),
  check ((exercise_id is null) <> (combo_id is null))
);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  day date not null,
  target_level public.member_level,
  target_user uuid references public.profiles (id) on delete cascade,
  note text,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  check ((target_level is null) <> (target_user is null))
);
create unique index assignments_level_day on public.assignments (group_id, day, target_level) where target_level is not null;
create unique index assignments_user_day on public.assignments (group_id, day, target_user) where target_user is not null;

create table public.assignment_items (
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  position int not null,
  section public.lesson_section not null default 'main',
  exercise_id text references public.exercises (id),
  combo_id uuid references public.combos (id) on delete set null,
  sets int not null check (sets > 0),
  reps int not null default 1 check (reps > 0),
  primary key (assignment_id, position)
);

alter table public.exercises enable row level security;
alter table public.combos enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_items enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_items enable row level security;

create policy exercises_read on public.exercises for select using (auth.uid() is not null);
create policy combos_read on public.combos for select using (group_id = public.my_group());
create policy lessons_read on public.lessons for select using (group_id = public.my_group());
create policy lesson_items_read on public.lesson_items for select
  using (exists (select 1 from public.lessons l where l.id = lesson_id and l.group_id = public.my_group()));
create policy assignments_read on public.assignments for select using (group_id = public.my_group());
create policy assignment_items_read on public.assignment_items for select
  using (exists (select 1 from public.assignments a where a.id = assignment_id and a.group_id = public.my_group()));

-- ---------- items ----------
-- Validates an item list [{section, exercise | combo, sets, reps}] and returns it sorted by section
-- (warm, skill, main, acc, cool), keeping the given order inside a section.
create or replace function public.normalise_items(p_group uuid, p_items jsonb)
returns table (n_pos int, n_section public.lesson_section, n_exercise text, n_combo uuid, n_sets int, n_reps int)
language plpgsql stable security definer set search_path = public as $$
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'add at least one exercise' using errcode = 'P0001';
  end if;
  if exists (select 1 from jsonb_array_elements(p_items) e
              where ((e->>'exercise') is null) = ((e->>'combo') is null)
                 or ((e->>'exercise') is not null and not exists (select 1 from exercises x where x.id = e->>'exercise'))
                 or ((e->>'combo') is not null and not exists (select 1 from combos c where c.id = (e->>'combo')::uuid and c.group_id = p_group))
                 or coalesce((e->>'sets')::int, 0) < 1) then
    raise exception 'every item needs one known exercise or combo and at least one set' using errcode = 'P0001';
  end if;
  return query
    select (row_number() over (order by coalesce(e.value->>'section', 'main')::lesson_section, e.ordinality))::int,
           coalesce(e.value->>'section', 'main')::lesson_section,
           e.value->>'exercise', (e.value->>'combo')::uuid,
           (e.value->>'sets')::int, greatest(coalesce((e.value->>'reps')::int, 1), 1)
      from jsonb_array_elements(p_items) with ordinality e;
end $$;

-- ---------- combos ----------
create or replace function public.save_combo(p_id uuid, p_code text, p_parts jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader(); id uuid := p_id;
begin
  if p_parts is null or jsonb_array_length(p_parts) = 0
     or exists (select 1 from jsonb_array_elements(p_parts) e
                 where not exists (select 1 from exercises x where x.id = e->>'exercise') or coalesce((e->>'reps')::int, 0) < 1) then
    raise exception 'a combo needs at least one known exercise with repetitions' using errcode = 'P0001';
  end if;
  begin
    if id is null then
      insert into combos (group_id, code, parts) values (g, trim(p_code), p_parts) returning combos.id into id;
    else
      update combos set code = trim(p_code), parts = p_parts where combos.id = p_id and group_id = g;
      if not found then raise exception 'combo not found' using errcode = 'P0002'; end if;
    end if;
  exception when unique_violation then
    raise exception 'a combo with this code already exists' using errcode = 'P0001';
  end;
  return id;
end $$;

create or replace function public.delete_combo(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  delete from combos where id = p_id and group_id = g;
end $$;

create or replace function public.combo_totals(p_combo uuid, p_rounds int)
returns table (exercise_id text, total numeric)
language sql stable security definer set search_path = public as $$
  select e->>'exercise', sum((e->>'reps')::numeric * p_rounds)
    from combos c, jsonb_array_elements(c.parts) e
   where c.id = p_combo and c.group_id = my_group()
   group by 1
$$;

-- ---------- lessons ----------
create or replace function public.save_lesson(p_id uuid, p_name text, p_note text, p_items jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader(); id uuid := p_id;
begin
  if id is null then
    insert into lessons (group_id, name, note) values (g, trim(p_name), nullif(trim(p_note), '')) returning lessons.id into id;
  else
    update lessons set name = trim(p_name), note = nullif(trim(p_note), '') where lessons.id = p_id and group_id = g;
    if not found then raise exception 'lesson not found' using errcode = 'P0002'; end if;
    delete from lesson_items where lesson_id = id;
  end if;
  insert into lesson_items (lesson_id, position, section, exercise_id, combo_id, sets, reps)
  select id, n.n_pos, n.n_section, n.n_exercise, n.n_combo, n.n_sets, n.n_reps from normalise_items(g, p_items) n;
  return id;
end $$;

create or replace function public.duplicate_lesson(p_id uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader(); src lessons; id uuid;
begin
  select * into src from lessons where lessons.id = p_id and group_id = g;
  if not found then raise exception 'lesson not found' using errcode = 'P0002'; end if;
  insert into lessons (group_id, name, note) values (g, src.name || ' (bản sao)', src.note) returning lessons.id into id;
  insert into lesson_items (lesson_id, position, section, exercise_id, combo_id, sets, reps)
  select id, position, section, exercise_id, combo_id, sets, reps from lesson_items where lesson_id = p_id;
  return id;
end $$;

create or replace function public.delete_lesson(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  delete from lessons where id = p_id and group_id = g;
end $$;

-- ---------- assignments ----------
-- A member rests on a day if they confirmed rest, or did not confirm training on a planned rest day.
create or replace function public.is_resting(p_user uuid, p_day date) returns boolean
language sql stable security definer set search_path = public as $$
  select case (select mode from day_entries where user_id = p_user and day = p_day)
           when 'rest' then true when 'park' then false when 'self' then false
           else not is_training_day(p_user, p_day) end
$$;

create or replace function public.assign_workout(p_level public.member_level, p_user uuid, p_days date[], p_items jsonb, p_note text)
returns int language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader(); d date; n int := 0; aid uuid;
begin
  if (p_level is null) = (p_user is null) then raise exception 'choose a level or one member' using errcode = 'P0001'; end if;
  if p_user is not null and group_of(p_user) is distinct from g then raise exception 'not a member of your group' using errcode = 'P0001'; end if;
  perform normalise_items(g, p_items); -- validate once
  foreach d in array p_days loop
    if d < app_today() then raise exception 'cannot assign a day in the past' using errcode = 'P0001'; end if;
    continue when not exists (
      select 1 from memberships m
       where m.group_id = g and (m.user_id = p_user or (p_user is null and m.level = p_level))
         and not is_resting(m.user_id, d));
    delete from assignments where group_id = g and day = d
       and target_level is not distinct from p_level and target_user is not distinct from p_user;
    insert into assignments (group_id, day, target_level, target_user, note, created_by)
    values (g, d, p_level, p_user, nullif(trim(p_note), ''), auth.uid()) returning id into aid;
    insert into assignment_items (assignment_id, position, section, exercise_id, combo_id, sets, reps)
    select aid, x.n_pos, x.n_section, x.n_exercise, x.n_combo, x.n_sets, x.n_reps from normalise_items(g, p_items) x;
    n := n + 1;
  end loop;
  if n = 0 then raise exception 'nobody trains on the selected days' using errcode = 'P0001'; end if;
  return n;
end $$;

create or replace function public.delete_assignment(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  delete from assignments where id = p_id and group_id = g;
end $$;

-- The assignment items as JSON, with names and units, in order.
create or replace function public.assignment_items_json(p_assignment uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'position', i.position, 'section', i.section, 'exercise', i.exercise_id, 'combo', i.combo_id,
           'sets', i.sets, 'reps', i.reps,
           'name', coalesce(x.name, c.code), 'unit', coalesce(x.unit, 'round'),
           'parts', c.parts) order by i.position), '[]')
    from assignment_items i
    left join exercises x on x.id = i.exercise_id
    left join combos c on c.id = i.combo_id
   where i.assignment_id = p_assignment
$$;

-- The workout a member gets on a day: their personal assignment, otherwise their level's.
create or replace function public.assignment_for(p_user uuid, p_day date)
returns table (id uuid, target_level public.member_level, target_user uuid, note text, items jsonb)
language sql stable security definer set search_path = public as $$
  select a.id, a.target_level, a.target_user, a.note, assignment_items_json(a.id)
    from assignments a
    join memberships m on m.user_id = p_user and m.group_id = a.group_id
   where a.day = p_day and (a.target_user = p_user or a.target_level = m.level)
     and (auth.uid() is null or m.group_id = my_group())
   order by (a.target_user is not null) desc
   limit 1
$$;

create or replace function public.my_assignment(p_day date)
returns table (id uuid, target_level public.member_level, target_user uuid, note text, items jsonb)
language sql stable security definer set search_path = public as $$
  select * from assignment_for(auth.uid(), p_day)
$$;

-- For each day and level: assigned, missing (someone trains, no workout) or rest (nobody trains).
create or replace function public.plan_overview(p_from date default null, p_days int default 7)
returns table (day date, level public.member_level, state text)
language sql stable security definer set search_path = public as $$
  with g as (select my_group() as id),
       days as (select d::date as day from generate_series(coalesce(p_from, app_today()), coalesce(p_from, app_today()) + (p_days - 1), interval '1 day') d),
       levels as (select unnest(enum_range(null::member_level)) as level)
  select days.day, levels.level,
         case when exists (select 1 from assignments a, g where a.group_id = g.id and a.day = days.day and a.target_level = levels.level) then 'assigned'
              when exists (select 1 from memberships m, g where m.group_id = g.id and m.level = levels.level and not is_resting(m.user_id, days.day)) then 'missing'
              else 'rest' end
    from days cross join levels
   order by 1, 2
$$;

create or replace function public.unassigned_days(p_from date default null, p_days int default 7) returns int
language sql stable security definer set search_path = public as $$
  select count(distinct day)::int from plan_overview(p_from, p_days) where state = 'missing'
$$;
