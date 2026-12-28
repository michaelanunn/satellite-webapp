-- Raise short text-input limits so names, groups, titles, and thoughts can hold more.
-- Ran

do $$
declare c text;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.people'::regclass and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%char_length(btrim(name))%'
        or pg_get_constraintdef(oid) ilike '%char_length(handle)%'
        or pg_get_constraintdef(oid) ilike '%char_length(city)%'
      )
  loop
    execute format('alter table public.people drop constraint %I', c);
  end loop;

  for c in
    select conname from pg_constraint
    where conrelid = 'public.groups'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%char_length(btrim(name))%'
  loop
    execute format('alter table public.groups drop constraint %I', c);
  end loop;

  for c in
    select conname from pg_constraint
    where conrelid = 'public.goals'::regclass and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%char_length(btrim(title))%'
        or pg_get_constraintdef(oid) ilike '%char_length(one_liner)%'
      )
  loop
    execute format('alter table public.goals drop constraint %I', c);
  end loop;

  for c in
    select conname from pg_constraint
    where conrelid = 'public.user_settings'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%char_length(btrim(orbit_name))%'
  loop
    execute format('alter table public.user_settings drop constraint %I', c);
  end loop;

  for c in
    select conname from pg_constraint
    where conrelid = 'public.person_thoughts'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%char_length(btrim(body))%'
  loop
    execute format('alter table public.person_thoughts drop constraint %I', c);
  end loop;

  for c in
    select conname from pg_constraint
    where conrelid = 'public.quotes'::regclass and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%char_length(btrim(body))%'
        or pg_get_constraintdef(oid) ilike '%char_length(author)%'
      )
  loop
    execute format('alter table public.quotes drop constraint %I', c);
  end loop;

  for c in
    select conname from pg_constraint
    where conrelid = 'public.goal_thoughts'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%char_length(body)%'
  loop
    execute format('alter table public.goal_thoughts drop constraint %I', c);
  end loop;

  for c in
    select conname from pg_constraint
    where conrelid = 'public.interactions'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%char_length(next_action)%'
  loop
    execute format('alter table public.interactions drop constraint %I', c);
  end loop;
end $$;

alter table public.people
  add constraint people_name_length check (char_length(btrim(name)) between 1 and 1000),
  add constraint people_handle_length check (char_length(handle) <= 1000),
  add constraint people_city_length check (char_length(city) <= 1000);

alter table public.groups
  add constraint groups_name_length check (char_length(btrim(name)) between 1 and 200);

alter table public.goals
  add constraint goals_title_length check (char_length(btrim(title)) between 1 and 1000),
  add constraint goals_one_liner_length check (char_length(one_liner) <= 1000);

alter table public.user_settings
  add constraint user_settings_orbit_name_length check (char_length(btrim(orbit_name)) between 1 and 200);

alter table public.person_thoughts
  add constraint person_thoughts_body_length check (char_length(btrim(body)) between 1 and 4000);

alter table public.quotes
  add constraint quotes_body_length check (char_length(btrim(body)) between 1 and 4000),
  add constraint quotes_author_length check (char_length(author) <= 400);

alter table public.goal_thoughts
  add constraint goal_thoughts_body_length check (char_length(body) <= 8000);

alter table public.interactions
  add constraint interactions_next_action_length check (char_length(next_action) <= 4000);
