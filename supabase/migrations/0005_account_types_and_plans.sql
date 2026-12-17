-- Muwaazaf: candidate vs company accounts, subscription plans, and free trials
-- Run in the Supabase SQL editor (or `supabase db push`) after 0001-0004.
-- Safe to re-run: every statement is idempotent. Additive only: no column or
-- table is dropped, so rolling back the app code leaves existing data intact.

-- 1. Account type on profiles -------------------------------------------------

alter table public.profiles
  add column if not exists account_type text not null default 'candidate';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_account_type_check'
  ) then
    alter table public.profiles
      add constraint profiles_account_type_check
      check (account_type in ('candidate', 'company'));
  end if;
end;
$$;

-- Accounts that already own a company are company accounts.
update public.profiles p
set account_type = 'company'
where p.account_type <> 'company'
  and exists (select 1 from public.companies c where c.owner_id = p.id);

-- Role and account type are server-managed: block both from the client.
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.role <> old.role or new.account_type <> old.account_type)
     and auth.uid() is not null
     and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
  then
    raise exception 'profile role and account type cannot be changed by the client';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Subscriptions ------------------------------------------------------------
-- Plan ids and limits live in lib/billing/plans.ts. There is no payment provider
-- yet: the platform admin changes plans; users can only request an upgrade.

create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  audience text not null check (audience in ('candidate', 'company')),
  plan text not null check (char_length(plan) between 2 and 40),
  status text not null default 'trialing'
    check (status in ('trialing', 'active', 'expired', 'canceled')),
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  requested_plan text check (requested_plan is null or char_length(requested_plan) between 2 and 40),
  requested_at timestamptz,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists subscriptions_requested_idx
  on public.subscriptions (requested_at desc)
  where requested_plan is not null;

alter table public.subscriptions enable row level security;

drop policy if exists "subscriptions self read" on public.subscriptions;
create policy "subscriptions self read"
  on public.subscriptions for select
  to authenticated
  using (auth.uid() = user_id);

grant select on public.subscriptions to authenticated;

-- 3. New-user trigger: profile + trial + (for companies) a pending company ----

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  kind text := case when meta ->> 'account_type' = 'company' then 'company' else 'candidate' end;
  company_name text := nullif(btrim(coalesce(meta ->> 'company_name', '')), '');
begin
  insert into public.profiles (id, email, full_name, target_role, field, account_type)
  values (
    new.id,
    new.email,
    coalesce(meta ->> 'full_name', meta ->> 'name', split_part(coalesce(new.email, ''), '@', 1)),
    meta ->> 'target_role',
    meta ->> 'field',
    kind
  )
  on conflict (id) do nothing;

  -- Every account starts on a 14-day trial of the paid tier for its audience.
  insert into public.subscriptions (user_id, audience, plan, status, trial_ends_at)
  values (
    new.id,
    kind,
    case when kind = 'company' then 'company_growth' else 'candidate_pro' end,
    'trialing',
    now() + interval '14 days'
  )
  on conflict (user_id) do nothing;

  if kind = 'company' and company_name is not null then
    begin
      insert into public.companies (owner_id, name, website, industry, location)
      values (
        new.id,
        left(company_name, 120),
        nullif(left(btrim(coalesce(meta ->> 'company_website', '')), 200), ''),
        nullif(left(btrim(coalesce(meta ->> 'company_industry', '')), 120), ''),
        nullif(left(btrim(coalesce(meta ->> 'company_location', '')), 120), '')
      )
      on conflict (owner_id) do nothing;
    exception when others then
      -- Never block account creation; the company can finish its profile in-app.
      null;
    end;
  end if;

  return new;
end;
$$;

-- 4. Backfill subscriptions for accounts created before this migration --------
-- Existing candidates keep the free plan; existing companies get a fresh trial.

insert into public.subscriptions (user_id, audience, plan, status, trial_ends_at)
select
  p.id,
  p.account_type,
  case when p.account_type = 'company' then 'company_growth' else 'candidate_free' end,
  case when p.account_type = 'company' then 'trialing' else 'active' end,
  case when p.account_type = 'company' then now() + interval '14 days' else null end
from public.profiles p
on conflict (user_id) do nothing;
