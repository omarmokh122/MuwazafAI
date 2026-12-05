-- Muwaazaf: company-owned interview workflows
-- Run in the Supabase SQL editor (or `supabase db push`).
-- Safe to re-run: every statement is idempotent.

create table if not exists public.company_interviewers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null unique references public.companies (id) on delete cascade,
  source_workflow_id text,
  name text not null check (char_length(name) between 2 and 80),
  tagline text check (tagline is null or char_length(tagline) <= 160),
  workflow jsonb not null,
  enabled boolean not null default true,
  company_can_edit boolean not null default false,
  assigned_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists company_interviewers_enabled_idx
  on public.company_interviewers (enabled);

alter table public.company_interviewers enable row level security;

drop policy if exists "company interviewers owner read" on public.company_interviewers;
create policy "company interviewers owner read"
  on public.company_interviewers for select
  to authenticated
  using (public.owns_company(company_id));

grant select on public.company_interviewers to authenticated;
