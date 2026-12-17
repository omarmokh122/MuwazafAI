# Companies & Job Board — Setup Guide

This guide turns on the two-sided hiring features:

- Companies create a profile, then post roles with a full job description.
- Candidates browse the job board, open a role, tailor their CV (`/scout?job=<id>`), draft a cover letter (`/application?job=<id>`), and apply.
- Admins approve companies before any role becomes visible.

Everything is stored in Supabase. The app reads and writes it through server-side APIs using the service-role key, with Row Level Security as defense in depth.

---

## 1. Run the database migration

1. Open your Supabase project → **SQL Editor** → **New query**.
2. Open the file `supabase/migrations/0002_companies_jobs_applications.sql` from this repo.
3. Paste the whole file into the editor and click **Run**.
4. Confirm the output says success. Re-running the file is safe — every statement is idempotent.

The migration creates:

| Table          | Purpose                                                        |
| -------------- | -------------------------------------------------------------- |
| `companies`    | One profile per owner, with `status` = `pending` / `approved` / `rejected` |
| `jobs`         | Roles owned by a company, with `status` = `draft` / `open` / `closed` |
| `applications` | One row per candidate per job, with a hiring stage              |

It also creates the helper functions `owns_company()` and `owns_job()` plus RLS policies for each table.

Quick check: in **Table Editor** you should now see `companies`, `jobs`, and `applications`.

### Company interview workflows

If you also want a custom interviewer per company, run
`supabase/migrations/0004_company_interviewers.sql` after migration 0002. It adds
`public.company_interviewers` (one row per company) and owner-read RLS. Then:

1. Build the interview workflow in `/studio` as a platform admin.
2. Assign it per company at `/admin/interviewers` and choose whether the company can edit it.
3. The company reviews or edits it at `/company/interviewer`.

Full behavior and test steps: `docs/portals.md` §4.

### Migration 0005 — account types, plans and free trials

Run `supabase/migrations/0005_account_types_and_plans.sql` after 0001–0004. It is additive and idempotent:

- `profiles.account_type` (`candidate` | `company`), set at signup and blocked from client changes. Existing company owners are backfilled as `company`.
- `subscriptions` (one row per account): plan, status, trial end, period end, and an upgrade request. Users can read their own row; all writes go through the server.
- The new-user trigger starts a 14-day trial (`candidate_pro` or `company_growth`) and, for company signups, creates the pending company from the signup form.
- Existing candidates are backfilled on `candidate_free`; existing companies get a fresh 14-day Growth trial.

Plans, prices and limits live in `lib/billing/plans.ts`. There is no payment provider yet: admins activate plans at `/admin/billing`, and users request upgrades from `/billing`.

| Plan | Job posts / month | AI interviews / month | Interviewer settings | Workflow editor |
| --- | --- | --- | --- | --- |
| Candidate Free | — | 3 practice | — | — |
| Candidate Pro ($9) | — | Unlimited practice | — | — |
| Company Starter ($49) | 10 | 50 | Yes | — |
| Company Growth ($149, 14-day trial) | 50 | 300 | Yes | Yes |
| Company Enterprise | Unlimited | Unlimited | Yes | Yes |

### Migration 0006 — usage limits and interviewer settings

Run `supabase/migrations/0006_usage_limits_and_interviewer_settings.sql` after 0005. It is additive and idempotent:

- `jobs.published_at`, set by a trigger the first time a job opens. A job counts as one post per month when first published; closing and reopening it is free.
- Drops the `jobs owner insert/update/delete` RLS policies. All job writes already go through the server, where plan limits are enforced; without this, an owner could write to `jobs` directly with the anon key and skip them.
- `interview_usage`: one row per interview started (server-only, RLS on with no client policies).
- `company_interviewers.settings` (jsonb): voice, language, tone, length, focus areas and opening line.

How interviews are counted:

- A candidate who **applied** to the job uses the company's monthly AI interviews: one per applicant per job per month, and at most 3 attempts per applicant per job.
- Anyone else interviewing against a job description, and every general practice interview, counts against the candidate's own practice limit.
- Before 0006 is applied, limits are not enforced and interviews still work.

A company whose trial has ended cannot publish new jobs; jobs already open stay open.

## 2. Confirm environment variables

These must already exist in Vercel (Project → Settings → Environment Variables) from the auth setup:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — required for the job board. Without it, `/jobs` and `/company` show a setup banner instead of data.
- `GEMINI_TTS_MODEL` (optional, default `gemini-3.8-flash-tts`) and `GEMINI_TTS_VOICE` (optional, default `Sulafat`) — Nadia's natural voice. If the voice call fails, the interview falls back to the browser's voice.

Redeploy after adding any variable.

## 3. Try the candidate flow

1. Sign in with a normal (non-demo) account.
2. Open **Job Board** (`/jobs`) in the sidebar.
3. Until at least one company is approved, the board shows an empty state — that is expected.
4. Open a job to see the description, required skills, salary range, and the apply form.
5. Use **Tailor CV for this job** to land on `/scout?job=<id>` with the description pre-filled, or **Write cover letter** to land on `/application?job=<id>`.

Demo sessions can browse jobs but cannot apply. Applying requires a real account.

## 4. Try the company flow

1. Go to `/signup?type=company` (or **I'm hiring** on the home page) and choose **Hire talent**. The company name, website and location create the pending company profile.
2. After confirming the email, sign in: company accounts land on the **Hiring dashboard** (`/company`) with a hiring-only sidebar.
3. If the profile was not created at signup, fill in the company profile form and submit.
4. The status starts as **Pending review**. You cannot publish roles yet.
5. An admin approves the company (next section). Refresh `/company` — the banner clears.
6. Click **Post a role**: title, description, location, skills (comma-separated), employment type, work mode, salary range, currency, and visibility (`open` publishes immediately, `draft` keeps it private).
7. Open one of your roles to see applicants, their cover letters, Nadia's score for each applicant (click it to open the full report at `/company/reports/<id>`), and move each candidate between stages: `applied` → `shortlisted` → `interview` → `offer` / `rejected`.
8. On the Growth plan, open **AI interviewer** to start from Nadia's template and edit your own interviewer.

## 5. Approve companies as admin

Admin accounts are those listed in `ADMIN_EMAILS` (see `docs/admin-auth-setup.md` §6).

1. Sign in as an admin and open **Admin → Companies** (`/admin/companies`), or use **Review companies** on the admin overview.
2. Each pending company shows its name, industry, location, website, and owner email.
3. Click **Approve** to let it publish roles, or **Reject** to block it. Decisions are recorded with reviewer and timestamp.

Only approved companies appear to candidates; each role additionally has to be set to `open`.

## 6. How access is enforced

- Every mutation goes through the guarded API routes (`withJsonGuard` / `withGetGuard`): same-origin check, per-IP and per-user rate limits, zod validation, and session requirement.
- A user can hold at most one company profile (`companies.owner_id` is unique); duplicate requests return `409`.
- Applying twice to the same role returns `409` (unique `job_id` + `candidate_id`).
- Company owners can only read/update their own jobs and applicants (checked server-side and by RLS via `owns_job`).
- Candidates can only read and create their own applications.

## 7. Verification checklist

- [ ] Tables and policies exist after running the migration.
- [ ] `/jobs` lists approved + open roles; closed or draft roles never appear.
- [ ] New company profile shows **Pending review** and cannot post roles.
- [ ] After admin approval, the company can post a role that appears on `/jobs`.
- [ ] Applying works once per candidate; the second attempt returns `409`.
- [ ] The stage dropdown updates the applicant status for the company owner only.
- [ ] Demo session: `/jobs` works, applying is blocked with a sign-up prompt.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` missing → pages show the setup banner instead of crashing.

## 8. Troubleshooting

| Symptom                                   | Cause / fix                                                       |
| ----------------------------------------- | ----------------------------------------------------------------- |
| Amber "Finish setup" banner on `/jobs`    | Migration not applied or service-role key missing. Check §1–§2.   |
| Empty job board                            | No approved company has an `open` role yet. Approve a company first. |
| Company stuck on Pending                   | An admin must approve it at `/admin/companies`.                   |
| "Create an account to apply" for a user    | They are on a demo session; use a real account.                   |
| `409` when applying                        | The candidate already applied to that role.                       |
| Admin can't see approvals                  | Their email is not in `ADMIN_EMAILS`, or the env var changed without redeploy. |
