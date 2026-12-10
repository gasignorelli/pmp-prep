-- PMP Quest 2 · shared statistics (question difficulty + percentile bands)
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- It is safe to run again: it drops and recreates the functions only, never the data.

-- 1. Answers table: one row per first-attempt answer. No names, no e-mails: only a random device id.
create table if not exists public.answers (
  id          bigserial primary key,
  device      uuid        not null,
  qid         text        not null check (char_length(qid) between 1 and 12),
  ok          boolean     not null,
  created_at  timestamptz not null default now()
);
create index if not exists answers_qid_idx    on public.answers (qid);
create index if not exists answers_device_idx on public.answers (device, created_at desc);

-- 2. Lock the table: nobody reads or writes it directly through the public API.
alter table public.answers enable row level security;
revoke all on public.answers from anon, authenticated;
revoke all on sequence public.answers_id_seq from anon, authenticated;

-- 3. Write answers (max 50 per call, max 1500 per device per day).
drop function if exists public.log_answers(uuid, jsonb);
create function public.log_answers(p_device uuid, p_items jsonb)
returns integer
language plpgsql security definer set search_path = public as $$
declare n_today integer; n_new integer;
begin
  if p_device is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then
    return 0;
  end if;
  select count(*) into n_today from answers where device = p_device and created_at > now() - interval '1 day';
  if n_today >= 1500 then return 0; end if;
  insert into answers (device, qid, ok)
  select p_device, left(x->>'q', 12), (x->>'ok')::boolean
  from jsonb_array_elements(p_items) x
  where x ? 'q' and x ? 'ok' and (x->>'q') ~ '^[A-Za-z0-9]{1,12}$' and (x->>'ok') in ('true','false');
  get diagnostics n_new = row_count;
  return n_new;
end $$;

-- 4. Per-question statistics: answers and share correct (only questions with 5+ answers).
drop function if exists public.question_stats();
create function public.question_stats()
returns table (qid text, n bigint, p real)
language sql stable security definer set search_path = public as $$
  select qid, count(*), avg(case when ok then 1 else 0 end)::real
  from answers group by qid having count(*) >= 5
$$;

-- 5. Percentile band for one device.
-- Score = accuracy on the device's last 100 answers, weighted by difficulty (harder questions count more).
-- Only devices with 50+ answers active in the last 30 days are compared; at least 20 such users are needed.
drop function if exists public.my_band(uuid);
create function public.my_band(p_device uuid)
returns json
language sql stable security definer set search_path = public as $$
  with qs as (
    select qid, (count(*)::real * avg(case when ok then 1 else 0 end) + 10 * 0.6) / (count(*) + 10) as p
    from answers group by qid
  ),
  ranked as (
    select a.device, a.ok, 0.5 + (1 - coalesce(qs.p, 0.6)) as w,
           row_number() over (partition by a.device order by a.created_at desc) as rn
    from answers a left join qs on qs.qid = a.qid
    where a.device in (select device from answers group by device
                       having count(*) >= 50 and max(created_at) > now() - interval '30 days')
       or a.device = p_device
  ),
  scores as (
    select device, sum(case when ok then w else 0 end) / sum(w) as score, count(*) as n
    from ranked where rn <= 100 group by device
  ),
  me as (select score, n from scores where device = p_device),
  others as (select score from scores where device <> p_device and n >= 50)
  select json_build_object(
    'users',  (select count(*) from others) + (select count(*) from me),
    'mine_n', coalesce((select count(*) from answers where device = p_device), 0),
    'band',   case when (select n from me) >= 50 and (select count(*) from others) >= 19 then
                (select case when x >= 90 then 90 when x >= 75 then 75 when x >= 50 then 50 when x >= 25 then 25 else 0 end
                 from (select 100.0 * (select count(*) from others where score < (select score from me))
                              / (select count(*) from others) as x) t)
              end
  )
$$;

-- 6. Only the three functions are open to the app (anonymous key).
revoke all on function public.log_answers(uuid, jsonb), public.question_stats(), public.my_band(uuid) from public;
grant execute on function public.log_answers(uuid, jsonb), public.question_stats(), public.my_band(uuid) to anon, authenticated;
