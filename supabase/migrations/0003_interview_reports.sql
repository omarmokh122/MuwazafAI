-- Muwaazaf: interview reports
-- Run after 0001_profiles_and_roles.sql (and optionally 0002 for job links).
-- Safe to re-run: every statement is idempotent.

create table if not exists public.interview_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role_title text not null,
  job_id uuid,
  job_description text,
  agent_name text,
  score integer not null check (score between 0 and 100),
  verdict text not null,
  summary text not null,
  strengths jsonb not null default '[]'::jsonb,
  improvements jsonb not null default '[]'::jsonb,
  criteria jsonb not null default '[]'::jsonb,
  transcript jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists interview_reports_user_created_idx
  on public.interview_reports (user_id, created_at desc);

create index if not exists interview_reports_created_idx
  on public.interview_reports (created_at desc);

alter table public.interview_reports enable row level security;

drop policy if exists "interview reports self read" on public.interview_reports;
create policy "interview reports self read"
  on public.interview_reports for select
  to authenticated
  using (auth.uid() = user_id);

grant select on public.interview_reports to authenticated;

-- Inserts are written by the server with the service role after Nadia finishes
-- scoring, so no client insert policy is required.
