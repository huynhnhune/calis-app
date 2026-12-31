-- Capability: workout-library (openspec/specs/workout-library/spec.md). Change add-exercises: Chin-up, Kettlebell swing, Squat jump and Sit-up join the exercise list.

do $$
begin
  if exists (select 1 from public.exercises where name in ('Chin-up', 'Kettlebell swing', 'Squat jump', 'Sit-up')) then
    raise exception 'exercise name already in the list' using errcode = 'P0001';
  end if;
end $$;

insert into public.exercises (id, name, unit) values
  ('chinup', 'Chin-up', 'rep'), ('kb_swing', 'Kettlebell swing', 'rep'),
  ('squat_jump', 'Squat jump', 'rep'), ('situp', 'Sit-up', 'rep');
