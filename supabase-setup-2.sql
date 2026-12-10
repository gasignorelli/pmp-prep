-- PMP Quest 2 · part 2: question reports, progress sync codes, mock results, admin dashboard
-- Run AFTER supabase-setup.sql. Paste into Supabase → SQL Editor → New query → Run.
-- Safe to run again: tables are created only if missing; functions are recreated.

-- ---------- tables (all locked: only the functions below can touch them) ----------
create table if not exists public.reports (
  id bigserial primary key,
  device uuid not null,
  qid text not null check (char_length(qid) between 1 and 12),
  reason text not null check (reason in ('wrong_key','ambiguous','typo','other')),
  note text check (char_length(note) <= 500),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists reports_qid_idx on public.reports (qid);

create table if not exists public.saves (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.exams (
  id bigserial primary key,
  device uuid not null,
  pct smallint not null check (pct between 0 and 100),
  minutes smallint not null check (minutes between 0 and 600),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_secret (hash text primary key);

alter table public.reports enable row level security;
alter table public.saves enable row level security;
alter table public.exams enable row level security;
alter table public.admin_secret enable row level security;
revoke all on public.reports, public.saves, public.exams, public.admin_secret from anon, authenticated;

-- ---------- app functions ----------
drop function if exists public.report_question(uuid, text, text, text);
create function public.report_question(p_device uuid, p_qid text, p_reason text, p_note text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_qid !~ '^[A-Za-z0-9]{1,12}$' or p_reason not in ('wrong_key','ambiguous','typo','other') then return false; end if;
  if (select count(*) from reports where device = p_device and created_at > now() - interval '1 day') >= 30 then return false; end if;
  insert into reports (device, qid, reason, note) values (p_device, p_qid, p_reason, left(nullif(trim(p_note), ''), 500));
  return true;
end $$;

drop function if exists public.save_progress(text, jsonb);
create function public.save_progress(p_code text, p_data jsonb)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare t timestamptz := now();
begin
  if p_code !~ '^[A-HJ-NP-Z2-9]{6}$' or pg_column_size(p_data) > 400000 then return null; end if;
  insert into saves (code, data, updated_at) values (p_code, p_data, t)
  on conflict (code) do update set data = excluded.data, updated_at = t;
  return t;
end $$;

drop function if exists public.load_progress(text);
create function public.load_progress(p_code text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('data', data, 'updated_at', updated_at) from saves where code = upper(p_code)
$$;

drop function if exists public.log_exam(uuid, int, int);
create function public.log_exam(p_device uuid, p_pct int, p_minutes int)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_pct not between 0 and 100 or p_minutes not between 0 and 600 then return false; end if;
  if (select count(*) from exams where device = p_device and created_at > now() - interval '1 day') >= 10 then return false; end if;
  insert into exams (device, pct, minutes) values (p_device, p_pct, p_minutes);
  return true;
end $$;

-- ---------- admin (dashboard) functions: need the admin password ----------
drop function if exists public.is_admin(text);
create function public.is_admin(p_secret text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_secret where hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex'))
$$;

drop function if exists public.admin_overview(text);
create function public.admin_overview(p_secret text)
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin(p_secret) then raise exception 'not authorized'; end if;
  return json_build_object(
    'users',      (select count(distinct device) from answers),
    'active7',    (select count(distinct device) from answers where created_at > now() - interval '7 days'),
    'active30',   (select count(distinct device) from answers where created_at > now() - interval '30 days'),
    'answers',    (select count(*) from answers),
    'accuracy',   (select round(avg(case when ok then 100 else 0 end)) from answers),
    'synced',     (select count(*) from saves),
    'exams',      (select count(*) from exams),
    'exam_avg',   (select round(avg(pct)) from exams),
    'exam_recent',(select coalesce(json_agg(e order by e.created_at desc), '[]') from (select pct, minutes, created_at from exams order by created_at desc limit 30) e),
    'per_day',    (select coalesce(json_agg(d order by d.day), '[]') from (
                     select to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as day, count(*) as answers, count(distinct device) as users
                     from answers where created_at > now() - interval '30 days' group by 1) d),
    'questions',  (select coalesce(json_agg(q), '[]') from (
                     select qid, count(*) as n, round(avg(case when ok then 100 else 0 end)) as pct from answers group by qid) q),
    'reports',    (select coalesce(json_agg(r order by r.last desc), '[]') from (
                     select qid, reason, count(*) as n, max(created_at) as last,
                            (array_agg(note order by created_at desc) filter (where note is not null))[1:3] as notes
                     from reports where not resolved group by qid, reason) r)
  );
end $$;

drop function if exists public.admin_resolve(text, text);
create function public.admin_resolve(p_secret text, p_qid text)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not is_admin(p_secret) then raise exception 'not authorized'; end if;
  update reports set resolved = true where qid = p_qid and not resolved;
  get diagnostics n = row_count;
  return n;
end $$;

drop function if exists public.admin_export(text);
create function public.admin_export(p_secret text)
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin(p_secret) then raise exception 'not authorized'; end if;
  return json_build_object(
    'exported_at', now(),
    'answers', (select coalesce(json_agg(a), '[]') from answers a),
    'reports', (select coalesce(json_agg(r), '[]') from reports r),
    'exams',   (select coalesce(json_agg(e), '[]') from exams e),
    'saves',   (select count(*) from saves));
end $$;

-- ---------- permissions ----------
revoke all on function public.report_question(uuid, text, text, text), public.save_progress(text, jsonb), public.load_progress(text),
  public.log_exam(uuid, int, int), public.is_admin(text), public.admin_overview(text), public.admin_resolve(text, text), public.admin_export(text) from public;
grant execute on function public.report_question(uuid, text, text, text), public.save_progress(text, jsonb), public.load_progress(text),
  public.log_exam(uuid, int, int), public.admin_overview(text), public.admin_resolve(text, text), public.admin_export(text) to anon, authenticated;

-- ---------- set YOUR dashboard password (run once, with your own password between the quotes) ----------
-- insert into public.admin_secret values (encode(sha256(convert_to('PUT-YOUR-PASSWORD-HERE', 'UTF8')), 'hex'));
-- To change it later: delete from public.admin_secret;  then run the insert again with the new password.
