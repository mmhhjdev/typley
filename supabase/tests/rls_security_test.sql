-- =============================================================================
-- Typlay RLS Verification Test
-- Proves that anonymous (anon) and cross-user sessions cannot read private rows.
-- Run inside a transaction (ROLLED BACK at the end) via psql / Supabase SQL Editor.
-- =============================================================================

begin;

do $$
declare
  user_a uuid := '11111111-1111-1111-1111-111111111111';
  user_b uuid := '22222222-2222-2222-2222-222222222222';
  result_id uuid := '33333333-3333-3333-3333-333333333333';
  row_count integer;
begin
  -- Seed two synthetic auth users and private rows as postgres/service role
  insert into auth.users (id, email) values
    (user_a, 'alice-rls@example.com'),
    (user_b, 'bob-rls@example.com')
  on conflict (id) do nothing;

  insert into public.test_results (
    id, client_id, user_id, text_id, language, length_bucket,
    net_wpm, gross_wpm, accuracy, errors, corrected_errors, missed_chars, elapsed_ms, stars
  ) values (
    result_id, gen_random_uuid(), user_a, null, 'fa', 'short',
    45, 48, 95.0, 2, 1, 0, 12000, 4
  );

  insert into public.texts (
    id, title, body, language, category, difficulty, length_bucket, source_type, owner_id
  ) values (
    'ai-private-test-1', 'Private AI', 'Private body text', 'en', 'ai', 'beginner', 'short', 'ai', user_a
  );

  insert into public.ai_usage (user_id, day, count) values (user_a, current_date, 2);

  -- 1. Switch to ANON role and verify zero access to private tables
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{}', true);

  select count(*) into row_count from public.profiles;
  if row_count <> 0 then
    raise exception 'RLS FAILURE: anon could read profiles (% rows)', row_count;
  end if;

  select count(*) into row_count from public.test_results;
  if row_count <> 0 then
    raise exception 'RLS FAILURE: anon could read test_results (% rows)', row_count;
  end if;

  select count(*) into row_count from public.user_settings;
  if row_count <> 0 then
    raise exception 'RLS FAILURE: anon could read user_settings (% rows)', row_count;
  end if;

  select count(*) into row_count from public.texts where source_type = 'ai';
  if row_count <> 0 then
    raise exception 'RLS FAILURE: anon could read private AI texts (% rows)', row_count;
  end if;

  -- Safe view MUST still be readable without leaking user_id/email
  select count(*) into row_count from public.leaderboard_view;
  if row_count < 1 then
    raise exception 'VIEW FAILURE: leaderboard_view returned 0 rows for anon';
  end if;

  -- 2. Switch to User B (authenticated) and verify zero access to User A rows
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_b::text, 'role', 'authenticated')::text, true);

  select count(*) into row_count from public.test_results where user_id = user_a;
  if row_count <> 0 then
    raise exception 'RLS FAILURE: User B could read User A test_results';
  end if;

  select count(*) into row_count from public.texts where id = 'ai-private-test-1';
  if row_count <> 0 then
    raise exception 'RLS FAILURE: User B could read User A AI text';
  end if;

  select count(*) into row_count from public.ai_usage where user_id = user_a;
  if row_count <> 0 then
    raise exception 'RLS FAILURE: User B could read User A ai_usage';
  end if;

  raise notice 'ALL RLS SECURITY ASSERTIONS PASSED';
end $$;

rollback;
