-- PMP Quest 2 · part 3: safe progress sync between devices
-- Run AFTER supabase-setup-2.sql. Paste into Supabase → SQL Editor → New query → Run.
-- Safe to run again: it only creates one function. It does not change or delete saved progress.

-- Saves only if the server copy is still the version this device last saw (p_version).
-- Otherwise nothing is written: the newer copy is returned, and the app merges and tries again.
create or replace function public.sync_progress(p_code text, p_data jsonb, p_version timestamptz)
returns json language plpgsql security definer set search_path = public as $$
declare cur saves%rowtype; t timestamptz;
begin
  if p_code is null or p_code !~ '^[A-HJ-NP-Z2-9]{6}$' or p_data is null
     or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 400000 then return null; end if;

  if p_version is null then
    insert into saves (code, data, updated_at) values (p_code, p_data, clock_timestamp())
    on conflict (code) do nothing returning updated_at into t;
    if t is not null then return json_build_object('ok', true, 'updated_at', t); end if;
  end if;

  select * into cur from saves where code = p_code for update;
  if not found then
    insert into saves (code, data, updated_at) values (p_code, p_data, clock_timestamp())
    on conflict (code) do nothing returning updated_at into t;
    if t is not null then return json_build_object('ok', true, 'updated_at', t); end if;
    select * into cur from saves where code = p_code for update;
  elsif cur.updated_at = p_version then
    t := greatest(clock_timestamp(), cur.updated_at + interval '1 microsecond');
    update saves set data = p_data, updated_at = t where code = p_code;
    return json_build_object('ok', true, 'updated_at', t);
  end if;
  return json_build_object('ok', false, 'data', cur.data, 'updated_at', cur.updated_at);
end $$;

revoke all on function public.sync_progress(text, jsonb, timestamptz) from public;
grant execute on function public.sync_progress(text, jsonb, timestamptz) to anon, authenticated;
notify pgrst, 'reload schema';
