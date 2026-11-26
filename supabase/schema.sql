-- =============================================================================
-- Typlay (تایپلی) Complete PostgreSQL / Supabase Schema
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'کاربر تایپلی'
    constraint profiles_display_name_len check (char_length(display_name) between 2 and 40),
  avatar_color text not null default '#FF7A1A',
  bio text not null default ''
    constraint profiles_bio_len check (char_length(bio) <= 280),
  locale text not null default 'fa'
    constraint profiles_locale_chk check (locale in ('fa', 'en')),
  theme text not null default 'light'
    constraint profiles_theme_chk check (theme in ('light', 'dark')),
  created_at timestamptz not null default now()
);

-- 2. Texts (static library + user AI-generated texts)
create table if not exists public.texts (
  id text primary key,
  title text not null,
  body text not null,
  language text not null constraint texts_language_chk check (language in ('fa', 'en', 'mixed')),
  category text not null default 'daily',
  difficulty text not null default 'intermediate'
    constraint texts_difficulty_chk check (difficulty in ('beginner', 'intermediate', 'advanced')),
  length_bucket text not null
    constraint texts_length_chk check (length_bucket in ('short', 'medium', 'long')),
  source_type text not null
    constraint texts_source_type_chk check (source_type in ('static', 'ai')),
  owner_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint texts_ai_owner_chk check (
    (source_type = 'static' and owner_id is null) or
    (source_type = 'ai' and owner_id is not null)
  )
);

-- 3. Test Results
create table if not exists public.test_results (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  text_id text references public.texts(id) on delete set null,
  language text not null constraint test_results_lang_chk check (language in ('fa', 'en', 'mixed')),
  length_bucket text not null constraint test_results_len_chk check (length_bucket in ('short', 'medium', 'long')),
  net_wpm integer not null constraint test_results_net_wpm_chk check (net_wpm between 0 and 300),
  gross_wpm integer not null constraint test_results_gross_wpm_chk check (gross_wpm between 0 and 350),
  accuracy numeric(5,2) not null constraint test_results_accuracy_chk check (accuracy >= 0 and accuracy <= 100),
  errors integer not null constraint test_results_errors_chk check (errors >= 0),
  corrected_errors integer not null default 0 constraint test_results_corrected_chk check (corrected_errors >= 0),
  missed_chars integer not null default 0 constraint test_results_missed_chk check (missed_chars >= 0),
  elapsed_ms integer not null constraint test_results_elapsed_chk check (elapsed_ms >= 500),
  stars smallint not null constraint test_results_stars_chk check (stars between 1 and 5),
  wpm_series jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_test_results_user_created
  on public.test_results(user_id, created_at desc);

create index if not exists idx_test_results_leaderboard
  on public.test_results(language, length_bucket, net_wpm desc);

-- 4. Keystroke Events (purged after 30 days by pg_cron)
create table if not exists public.keystroke_events (
  id bigserial primary key,
  test_id uuid not null references public.test_results(id) on delete cascade,
  offset_ms integer not null constraint keystroke_offset_chk check (offset_ms >= 0),
  key text not null,
  index integer not null constraint keystroke_index_chk check (index >= 0),
  is_correct boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_keystroke_events_test
  on public.keystroke_events(test_id);

-- 5. Lesson Progress
create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id integer not null constraint lesson_progress_id_chk check (lesson_id between 1 and 100),
  status text not null constraint lesson_progress_status_chk check (status in ('locked', 'unlocked', 'completed')),
  best_accuracy numeric(5,2) not null default 0 constraint lesson_progress_acc_chk check (best_accuracy >= 0 and best_accuracy <= 100),
  best_wpm integer not null default 0 constraint lesson_progress_wpm_chk check (best_wpm between 0 and 300),
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- 6. Game Scores
create table if not exists public.game_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_type text not null constraint game_scores_type_chk check (game_type in ('falling_words', 'word_race', 'letter_hunt', 'memory_typing')),
  language text not null constraint game_scores_lang_chk check (language in ('fa', 'en')),
  score integer not null constraint game_scores_score_chk check (score >= 0),
  wpm integer not null default 0 constraint game_scores_wpm_chk check (wpm between 0 and 300),
  accuracy numeric(5,2) not null default 100 constraint game_scores_acc_chk check (accuracy >= 0 and accuracy <= 100),
  created_at timestamptz not null default now()
);

-- 7. Live Races & Participants
create table if not exists public.races (
  id uuid primary key default gen_random_uuid(),
  code text not null unique constraint races_code_len check (char_length(code) between 4 and 12),
  host_id uuid not null references auth.users(id) on delete cascade,
  text_id text references public.texts(id) on delete set null,
  text_body text not null,
  language text not null constraint races_lang_chk check (language in ('fa', 'en', 'mixed')),
  status text not null default 'waiting' constraint races_status_chk check (status in ('waiting', 'countdown', 'running', 'finished')),
  created_at timestamptz not null default now()
);

create table if not exists public.race_participants (
  race_id uuid not null references public.races(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  progress numeric(5,2) not null default 0 constraint race_part_progress_chk check (progress >= 0 and progress <= 100),
  wpm integer not null default 0 constraint race_part_wpm_chk check (wpm between 0 and 300),
  accuracy numeric(5,2) not null default 100 constraint race_part_acc_chk check (accuracy >= 0 and accuracy <= 100),
  finished_at timestamptz,
  rank integer constraint race_part_rank_chk check (rank is null or rank >= 1),
  primary key (race_id, user_id)
);

-- 8. Web Push Subscriptions
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- 9. AI Daily Quota Usage
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  count integer not null default 0 constraint ai_usage_count_chk check (count >= 0),
  primary key (user_id, day)
);

-- 10. User Settings
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  typing_settings jsonb not null default '{}'::jsonb,
  notification_settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- Safe Public Leaderboard View (NEVER exposes user_id or email)
-- =============================================================================
create or replace view public.leaderboard_view
with (security_barrier = true)
as
select
  p.display_name,
  p.avatar_color,
  tr.net_wpm,
  tr.accuracy,
  tr.language,
  tr.length_bucket,
  'today'::text as period
from public.test_results tr
join public.profiles p on p.id = tr.user_id
where tr.created_at >= date_trunc('day', now())
union all
select
  p.display_name,
  p.avatar_color,
  tr.net_wpm,
  tr.accuracy,
  tr.language,
  tr.length_bucket,
  'week'::text as period
from public.test_results tr
join public.profiles p on p.id = tr.user_id
where tr.created_at >= now() - interval '7 days'
union all
select
  p.display_name,
  p.avatar_color,
  tr.net_wpm,
  tr.accuracy,
  tr.language,
  tr.length_bucket,
  'month'::text as period
from public.test_results tr
join public.profiles p on p.id = tr.user_id
where tr.created_at >= now() - interval '30 days'
union all
select
  p.display_name,
  p.avatar_color,
  tr.net_wpm,
  tr.accuracy,
  tr.language,
  tr.length_bucket,
  'all'::text as period
from public.test_results tr
join public.profiles p on p.id = tr.user_id;

grant select on public.leaderboard_view to anon, authenticated;

-- =============================================================================
-- Triggers: auto-create profile and settings on user signup
-- =============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(left(new.raw_user_meta_data->>'full_name', 40), ''), 'کاربر تایپلی')
  )
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =============================================================================
-- Safe Account Deletion RPC (authenticated user deletes only self)
-- =============================================================================
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;
  delete from auth.users where id = uid;
end;
$$;

grant execute on function public.delete_own_account() to authenticated;

-- =============================================================================
-- Row Level Security (RLS) on every table
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.texts enable row level security;
alter table public.test_results enable row level security;
alter table public.keystroke_events enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.game_scores enable row level security;
alter table public.races enable row level security;
alter table public.race_participants enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.ai_usage enable row level security;
alter table public.user_settings enable row level security;

-- profiles: owner only (public reading happens strictly through leaderboard_view)
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- texts: static texts readable by all; AI texts owner only
create policy "texts_select_static_or_own_ai" on public.texts
  for select using (source_type = 'static' or auth.uid() = owner_id);
create policy "texts_insert_own_ai" on public.texts
  for insert with check (source_type = 'ai' and auth.uid() = owner_id);
create policy "texts_delete_own_ai" on public.texts
  for delete using (source_type = 'ai' and auth.uid() = owner_id);

-- test_results: owner only (writes also supported via Edge Function service role)
create policy "test_results_select_own" on public.test_results
  for select using (auth.uid() = user_id);
create policy "test_results_delete_own" on public.test_results
  for delete using (auth.uid() = user_id);

-- keystroke_events: owner read via parent test_result
create policy "keystroke_events_select_own" on public.keystroke_events
  for select using (
    exists (
      select 1 from public.test_results tr
      where tr.id = keystroke_events.test_id and tr.user_id = auth.uid()
    )
  );

-- lesson_progress: owner only
create policy "lesson_progress_all_own" on public.lesson_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- game_scores: owner only
create policy "game_scores_all_own" on public.game_scores
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- races: members (host or participant) only
create policy "races_select_members" on public.races
  for select using (
    auth.uid() = host_id or
    exists (
      select 1 from public.race_participants rp
      where rp.race_id = races.id and rp.user_id = auth.uid()
    )
  );
create policy "races_insert_host" on public.races
  for insert with check (auth.uid() = host_id);
create policy "races_update_host" on public.races
  for update using (auth.uid() = host_id) with check (auth.uid() = host_id);

-- race_participants: members of the race only
create policy "race_participants_select_members" on public.race_participants
  for select using (
    auth.uid() = user_id or
    exists (
      select 1 from public.races r
      where r.id = race_participants.race_id and r.host_id = auth.uid()
    ) or
    exists (
      select 1 from public.race_participants rp2
      where rp2.race_id = race_participants.race_id and rp2.user_id = auth.uid()
    )
  );
create policy "race_participants_insert_self" on public.race_participants
  for insert with check (auth.uid() = user_id);
create policy "race_participants_update_self" on public.race_participants
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- push_subscriptions: owner only
create policy "push_subscriptions_all_own" on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ai_usage: owner can read; writes only via Edge Function service role
create policy "ai_usage_select_own" on public.ai_usage
  for select using (auth.uid() = user_id);

-- user_settings: owner only
create policy "user_settings_all_own" on public.user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =============================================================================
-- pg_cron: Purge keystroke_events older than 30 days
-- =============================================================================
-- Enable pg_cron in Supabase Dashboard -> Database -> Extensions, then run:
-- select cron.schedule(
--   'purge-old-keystroke-events',
--   '0 3 * * *',
--   $$delete from public.keystroke_events where created_at < now() - interval '30 days';$$
-- );
