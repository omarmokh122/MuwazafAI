-- Muwaazaf: companies, job opportunities, and applications
-- Run in the Supabase SQL editor (or `supabase db push`).
-- Safe to re-run: every statement is idempotent.

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  website text,
  industry text,
  location text,
  about text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id)
);

create index if not exists companies_status_idx on public.companies (status);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  title text not null,
  description text not null,
  location text,
  employment_type text not null default 'full_time'
    check (employment_type in ('full_time', 'part_time', 'contract', 'internship', 'freelance')),
  work_mode text not null default 'onsite'
    check (work_mode in ('onsite', 'hybrid', 'remote')),
  salary_min integer check (salary_min is null or salary_min >= 0),
  salary_max integer check (salary_max is null or salary_max >= 0),
  currency text not null default 'USD',
  skills text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (salary_max is null or salary_min is null or salary_max >= salary_min)
);

create index if not exists jobs_company_idx on public.jobs (company_id);
create index if not exists jobs_status_created_idx on public.jobs (status, created_at desc);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  candidate_id uuid not null references auth.users (id) on delete cascade,
  cover_letter text,
  status text not null default 'applied'
    check (status in ('applied', 'shortlisted', 'interview', 'rejected', 'offer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, candidate_id)
);

create index if not exists applications_job_idx on public.applications (job_id);
create index if not exists applications_candidate_idx on public.applications (candidate_id);

-- Ownership helpers (security definer avoids recursive RLS lookups).
create or replace function public.owns_company(target_company uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.companies c
    where c.id = target_company and c.owner_id = auth.uid()
  );
$$;

create or replace function public.owns_job(target_job uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.jobs j
    join public.companies c on c.id = j.company_id
    where j.id = target_job and c.owner_id = auth.uid()
  );
$$;

alter table public.companies enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;

drop policy if exists "companies owner read" on public.companies;
create policy "companies owner read"
  on public.companies for select
  to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "companies approved read" on public.companies;
create policy "companies approved read"
  on public.companies for select
  to authenticated
  using (status = 'approved');

drop policy if exists "companies owner insert" on public.companies;
create policy "companies owner insert"
  on public.companies for insert
  to authenticated
  with check (auth.uid() = owner_id and status = 'pending');

drop policy if exists "companies owner update" on public.companies;
create policy "companies owner update"
  on public.companies for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "jobs open read" on public.jobs;
create policy "jobs open read"
  on public.jobs for select
  to authenticated
  using (status = 'open');

drop policy if exists "jobs owner read" on public.jobs;
create policy "jobs owner read"
  on public.jobs for select
  to authenticated
  using (public.owns_company(company_id));

drop policy if exists "jobs owner insert" on public.jobs;
create policy "jobs owner insert"
  on public.jobs for insert
  to authenticated
  with check (public.owns_company(company_id));

drop policy if exists "jobs owner update" on public.jobs;
create policy "jobs owner update"
  on public.jobs for update
  to authenticated
  using (public.owns_company(company_id))
  with check (public.owns_company(company_id));

drop policy if exists "jobs owner delete" on public.jobs;
create policy "jobs owner delete"
  on public.jobs for delete
  to authenticated
  using (public.owns_company(company_id));

drop policy if exists "applications candidate read" on public.applications;
create policy "applications candidate read"
  on public.applications for select
  to authenticated
  using (auth.uid() = candidate_id);

drop policy if exists "applications company read" on public.applications;
create policy "applications company read"
  on public.applications for select
  to authenticated
  using (public.owns_job(job_id));

drop policy if exists "applications candidate insert" on public.applications;
create policy "applications candidate insert"
  on public.applications for insert
  to authenticated
  with check (auth.uid() = candidate_id);

drop policy if exists "applications company update" on public.applications;
create policy "applications company update"
  on public.applications for update
  to authenticated
  using (public.owns_job(job_id))
  with check (public.owns_job(job_id));

grant select, insert, update, delete on public.companies to authenticated;
grant select, insert, update, delete on public.jobs to authenticated;
grant select, insert, update on public.applications to authenticated;
