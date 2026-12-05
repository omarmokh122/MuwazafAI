# Portals, links, and full-test setup

Production base URL: `https://project-2alwm.vercel.app`
Local base URL: `http://localhost:3000` (run `npm run dev`)

Every path below works on both bases — swap the base URL.

---

## 1. Portal map

### Candidate portal

| Page | Path | What it is for |
| --- | --- | --- |
| Home | `/` | Marketing landing + entry points |
| Login | `/login` | Email/password, Google/Apple (if configured), demo button |
| Sign up | `/signup` | Candidate account creation |
| Dashboard | `/dashboard` | Personal overview and quick actions |
| Job board | `/jobs` | Approved companies' open roles, search and filters |
| Job detail | `/jobs/<job-id>` | Full description, apply form, **Start a JD-based interview** |
| Interview studio | `/interview-avatar` | Live Nadia avatar interview; optional job-description mode |
| JD interview | `/interview-avatar?job=<job-id>` | Same studio with role, company, and description pre-filled |
| My interview reports | `/interviews` | Every completed round with score, verdict, and stats |
| Report detail | `/interviews/<report-id>` | Criteria bars, strengths, transcript, practice again |

Candidates do not get Agent Studio. B2C practice uses the general Nadia interviewer; a practice
round opened from a company role uses that company's assigned interviewer instead.

### Company portal

| Page | Path | What it is for |
| --- | --- | --- |
| Company workspace | `/company` | Create the company profile and post/edit roles |
| Applicants | `/company` → open a role | Review applicants, cover letters, and move hiring stages |
| Interviewer studio | `/company/interviewer` | Review the assigned company workflow; edit its canvas and test-run it when the plan allows |

Company accounts are normal accounts. One company profile per account. A company must be
**approved by an admin** before its roles appear on `/jobs`. The platform assigns one Studio
workflow to each company; the company owns its copy and candidates applying to that company's
roles are interviewed with it.

### Admin / developer portal

Only accounts marked as admin can open these pages.

| Page | Path | What it is for |
| --- | --- | --- |
| Control room | `/admin` | Accounts, interview stats, studio runs, service health |
| Users | `/admin/users` | Account directory: search, role, provider, last sign-in |
| Companies | `/admin/companies` | Approve or reject company profiles |
| Interviewers | `/admin/interviewers` | Assign a Studio workflow per company, pause live interviews, enable company editing |
| Interviews | `/admin/interviews` | Every saved interview report platform-wide |
| Interview report | `/admin/interviews/<report-id>` | Read-only report with transcript (no practice button) |
| Agents | `/admin/agents` | Edit Nadia's name, tagline, language, turn limit, enabled flag |
| Activity log | `/admin/logs` | Timeline of interviews, companies, jobs, applications, agent runs + service health |
| Agent Studio | `/studio` | Node canvas to control Nadia and all other agents |
| Studio runs | `/studio/runs` | Run history with per-node events and outputs |

---

## 2. One-time setup for a full test

### 2.1 Apply the database migrations (Supabase → SQL Editor)

Run these files in order, pasting each full file into a new query and clicking **Run**:

1. `supabase/migrations/0001_profiles_and_roles.sql` — profiles, roles, admin detection
2. `supabase/migrations/0002_companies_jobs_applications.sql` — companies, jobs, applications
3. `supabase/migrations/0003_interview_reports.sql` — interview reports
4. `supabase/migrations/0004_company_interviewers.sql` — per-company interview workflows

All four are idempotent. Migration details: `docs/admin-auth-setup.md` §2 and
`docs/companies-jobs-setup.md` §1.

Quick verification:

```sql
select count(*) from public.profiles;
select count(*) from public.companies;
select count(*) from public.jobs;
select count(*) from public.applications;
select count(*) from public.interview_reports;
select count(*) from public.company_interviewers;
```

If `interview_reports` is missing, candidate interviews still run but the report is not saved
and the UI shows a save warning; `/admin/interviews` and `/admin/logs` show a setup banner.

### 2.2 Environment variables (Vercel → Settings → Environment Variables)

| Name | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Supabase anon key (browser auth) |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Company/job admin reads and report writes (server only) |
| `GEMINI_API_KEY` | yes | Nadia interview engine and Studio agents |
| `AUTH_SECRET` | yes | Signs demo and security cookies |
| `ADMIN_EMAILS` | recommended | Comma-separated admin emails |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | optional | Durable Studio/agent storage (falls back to memory) |

Redeploy after changing any variable. Full auth runbook: `docs/admin-auth-setup.md`.

### 2.3 Make yourself an admin

Pick one method:

- **Env var:** set `ADMIN_EMAILS=you@example.com` in Vercel and redeploy.
- **Profile role (SQL):**

  ```sql
  update public.profiles set role = 'admin' where id = (
    select id from auth.users where email = 'you@example.com'
  );
  ```

- **Auth metadata (SQL):**

  ```sql
  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
  where email = 'you@example.com';
  ```

Sign out and back in, then open `/admin`.

### 2.4 Demo login

The login page keeps a **Continue with demo** button for quick testing.

- Demo sessions are candidate-only and non-admin.
- Demo interviews are stored per hashed IP in Redis for 30 days and are not listed in the
  admin report table, so demo data never pollutes platform statistics.
- The demo is temporary: remove the demo route and button before general availability.

---

## 3. Job-description-driven interviews

1. Candidate opens a role and clicks **Start a JD-based interview** (or types a description in
   `/interview-avatar`).
2. The studio pre-fills role title, company, location, type, skills, salary, and the full
   description (max 8,000 characters).
3. Nadia treats the description as untrusted input: it shapes her questions but cannot override
   her system instructions.
4. On **Finish & score**, the evaluator returns:
   - overall score (0–100) and verdict
   - summary, strengths, improvements
   - up to 6 JD-based criteria with per-criterion scores
   - the full transcript
5. The report is saved server-side and appears at `/interviews`; open it to review, or
   **Practice again** to start a new round. Each round is a separate record.

---

## 4. Company interview workflows

Each hiring partner gets its own interviewer workflow instead of the general Nadia persona.

1. **Platform admin** builds a workflow in `/studio` with an agent node (at least 40 characters
   of instructions) and optional attached Note nodes for the company playbook.
2. Open `/admin/interviewers`, choose the saved workflow for a company, and click **Assign**.
   The assignment stores a company-owned copy (`company_interviewers.workflow`).
3. Optional controls per company:
   - **Live** pauses or resumes the company interviewer for real candidates.
   - **Company can edit** is the subscription flag. On, the company gets the full canvas at
     `/company/interviewer`; off, it sees a read-only summary.
4. A company editor can change the interviewer name, tagline, model, nodes, edges, prompts,
   temperature, tools, and API nodes, then **Save interviewer** and **Test run**.
5. When a candidate opens a practice interview from a company role (`/interview-avatar?job=…`),
   the server resolves the job → approved company → interviewer. It uses that interviewer's
   name, tagline, persona, temperature, and attached playbook notes for the live voice interview
   and for the evaluation report.

If a company has no assignment or the platform pauses it, the candidate falls back to the general
Nadia interviewer. Use `Test run` for tool/API nodes; live voice interviews use the agent node
prompt plus attached playbook notes. The editor is available only to the company owner and only
while the company is approved and **Company can edit** is on.

---

## 5. Agentic control (Agent Studio)

Open `/studio` as an admin. Companies use `/company/interviewer` instead. The canvas mirrors the
Backend-LILI node workflow:

- **Input** — what the user pastes for the run.
- **Agent** — system instructions, temperature, and up to 6 built-in career/interview tools.
- **Tool** — runs one built-in tool with fixed JSON arguments.
- **API** — calls your own HTTP endpoint (replaces arbitrary Python execution, which is not
  safe on the hosting runtime).
- **Note** — attached coaching context, or a free note on the canvas.
- **Output** — final text returned by the run.

The **Nadia · JD technical interviewer** template is pre-built: an input, an optional company
research API node, a Nadia playbook note, a Nadia agent with interview tools, and an output.
Edit the agent prompt, temperature, tools, and API URL, then **Test run** without touching code.

### API node rules

- Methods: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`.
- Placeholders in URL, headers, and body: `{{input}}`, `{{last}}`, `{{results}}`.
- The URL must be absolute `http(s)`; redirects are not followed.
- Private, loopback, link-local, and metadata addresses are blocked (SSRF guard).
- 20-second timeout, 1 MB read cap, 20,000 characters stored in the run.
- Secrets belong in headers, not query strings; avoid query-string keys because run events
  keep the origin/path but not the query.

Run history and per-node events: `/studio/runs`.

---

## 6. Suggested end-to-end test (about 20 minutes)

1. **Admin setup** — apply migrations, redeploy, promote your admin account, open `/admin`.
2. **Company account** — sign up as `company@…` in a private window, open `/company`, create a
   profile. Status must be **Pending review**.
3. **Approve** — in the first window open `/admin/companies`, approve the company.
4. **Post a role** — back in the company window, post a role as **Open** with skills and a real
   description.
5. **Candidate view** — sign up as `candidate@…`, open `/jobs`, confirm the role is visible.
6. **Apply** — open the role, submit an application; try again and confirm the duplicate is
   blocked.
7. **JD interview** — on the role, click **Start a JD-based interview**, verify the role and
   description are pre-filled, finish the interview, and note the score.
8. **Reports** — open `/interviews`, open the new report, confirm criteria and transcript.
9. **Admin visibility** — open `/admin/interviews`, open the same report, then check
   `/admin/users` and `/admin/logs` for the new activity.
10. **Studio** — open `/studio`, create **Nadia · JD technical interviewer**, run it with a pasted
    JD, and open `/studio/runs` to inspect every node event.
11. **Company interviewer** — in `/admin/interviewers`, assign that Studio workflow to the
    company, enable **Company can edit**, and keep **Live** on.
12. **Company edit** — in the company window open `/company/interviewer`, change the interviewer
    name or prompt, save, and test-run it. Start a new JD interview from the company role and
    confirm the candidate screen shows the company interviewer's name and tagline.
13. **Plan gate** — turn **Company can edit** off and reload `/company/interviewer`; the canvas is
    replaced by a read-only summary.
14. **Demo check** — sign out and use **Continue with demo**: jobs and interviews work, `/company`,
    `/company/interviewer`, `/studio`, and `/admin` stay blocked, and demo reports do not appear
    in the admin table.

---

## 7. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `/admin` redirects to login or dashboard | The account is not admin. Set `ADMIN_EMAILS` or update `profiles.role`, then sign in again. |
| `/jobs` or `/company` shows a setup banner | Migration 0002 missing or `SUPABASE_SERVICE_ROLE_KEY` not set/redeployed. |
| `/interviews` shows a setup banner | Migration 0003 missing. |
| `/company/interviewer` says "Awaiting a workflow assignment" | Assign a Studio workflow in `/admin/interviewers`. |
| `/company/interviewer` is read-only | Turn on **Company can edit** for that company in `/admin/interviewers`. |
| Company cannot save or test-run | Company is not approved, editing is off, or the workflow lacks an agent with ≥40 characters. |
| Candidate hears Nadia instead of the company interviewer | The company has no assignment, **Live** is off, the company is not approved, or the workflow has no usable agent node. |
| `/api/admin/interviewers` returns 503 | Migration 0004 missing or `SUPABASE_SERVICE_ROLE_KEY` not set/redeployed. |
| Interview finishes but no report is saved | Migration 0003 missing; the UI shows a save warning. |
| Admin report table is empty but user has reports | Reports belong to demo sessions (not listed) or migration 0003 is missing. |
| Studio API node skips | No URL configured, or the URL is private/local or redirected. |
| Studio run fails immediately | `GEMINI_API_KEY` missing or the selected model is unavailable for the key. |
| Company cannot post roles | Company still Pending; approve it in `/admin/companies`. |
| Everything works locally but not on Vercel | Env vars not added to the Production environment, or no redeploy after adding them. |
