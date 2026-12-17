-- 0006: monthly usage limits and company interviewer settings.
-- Additive and idempotent: safe to re-run, safe on non-empty tables.

-- 1. Jobs: record when a job was first published, so plans can limit job posts per month.
alter table public.jobs add column if not exists published_at timestamptz;

update public.jobs
   set published_at = created_at
 where published_at is null
   and status <> 'draft';

create index if not exists jobs_company_published_idx on public.jobs (company_id, published_at);

create or replace function public.set_job_published_at()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' and old.published_at is not null then
    -- First publication is permanent: closing and reopening a job is not a new post.
    new.published_at := old.published_at;
  elsif new.status = 'open' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists jobs_set_published_at on public.jobs;
create trigger jobs_set_published_at
  before insert or update on public.jobs
  for each row execute function public.set_job_published_at();

-- 2. Job writes go through the server only, where plan limits are enforced.
--    Owners keep read access; the app writes with the service role.
drop policy if exists "jobs owner insert" on public.jobs;
drop policy if exists "jobs owner update" on public.jobs;
drop policy if exists "jobs owner delete" on public.jobs;

-- 3. Interview usage ledger: one row per interview started.
create table if not exists public.interview_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('practice', 'job')),
  job_id uuid references public.jobs (id) on delete set null,
  company_id uuid references public.companies (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists interview_usage_user_idx on public.interview_usage (user_id, created_at desc);
create index if not exists interview_usage_company_idx on public.interview_usage (company_id, created_at desc);

-- Server-only table: RLS on, no client policies.
alter table public.interview_usage enable row level security;

-- 4. Company interviewer settings: name and tagline already exist; voice, language,
--    tone, length and focus areas live here.
alter table public.company_interviewers
  add column if not exists settings jsonb not null default '{}'::jsonb;

-- Rollback (manual):
--   drop trigger if exists jobs_set_published_at on public.jobs;
--   drop function if exists public.set_job_published_at();
--   alter table public.jobs drop column if exists published_at;
--   drop table if exists public.interview_usage;
--   alter table public.company_interviewers drop column if exists settings;
--   and re-create the three "jobs owner" write policies from 0002.
