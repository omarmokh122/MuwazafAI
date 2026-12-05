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

## 2. Confirm environment variables

These must already exist in Vercel (Project → Settings → Environment Variables) from the auth setup:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — required for the job board. Without it, `/jobs` and `/company` show a setup banner instead of data.

Redeploy after adding any variable.

## 3. Try the candidate flow

1. Sign in with a normal (non-demo) account.
2. Open **Job Board** (`/jobs`) in the sidebar.
3. Until at least one company is approved, the board shows an empty state — that is expected.
4. Open a job to see the description, required skills, salary range, and the apply form.
5. Use **Tailor CV for this job** to land on `/scout?job=<id>` with the description pre-filled, or **Write cover letter** to land on `/application?job=<id>`.

Demo sessions can browse jobs but cannot apply. Applying requires a real account.

## 4. Try the company flow

1. Sign in with a separate account (one company profile per account).
2. Open **Company** (`/company`) in the sidebar.
3. Fill in the company profile form (name, website, industry, location, about) and submit.
4. The status starts as **Pending review**. You cannot publish roles yet.
5. An admin approves the company (next section). Refresh `/company` — the banner clears.
6. Click **Post a role**: title, description, location, skills (comma-separated), employment type, work mode, salary range, currency, and visibility (`open` publishes immediately, `draft` keeps it private).
7. Open one of your roles to see applicants, their cover letters, and move each candidate between stages: `applied` → `shortlisted` → `interview` → `offer` / `rejected`.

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
