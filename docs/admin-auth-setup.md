# Login, signup, OAuth, and test accounts — full setup walkthrough

Everything in the app is already wired. This runbook covers only the dashboard steps you
perform yourself (Supabase, Google, Apple, Vercel). Never paste secrets into chat.

Production URL: `https://project-2alwm.vercel.app`
Supabase project URL: `https://<PROJECT_REF>.supabase.co` (from Supabase → Settings → API)

Order matters: do sections 1–3 first (app boots with email login), then 4–5 for OAuth,
then 6 for test accounts. Section 7 covers the temporary demo login.

---

## 1. Supabase keys → Vercel environment variables

1. Supabase dashboard → **Settings → API**.
2. Copy **Project URL**, **anon public** key, and **service_role** key.
3. Vercel → your project → **Settings → Environment Variables** → add (Production environment):

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<PROJECT_REF>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role key (server-only, never public) |
   | `GEMINI_API_KEY` | your Google AI Studio key |
   | `ADMIN_EMAILS` | comma-separated admin emails (optional, see §6) |
   | `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Studio + agent persistence |
   | `AUTH_SECRET` | any long random string; signs demo session tokens and security cookies |

4. **Redeploy** (Vercel → Deployments → ⋯ → Redeploy). Without a redeploy the new env vars
   are not visible to the app.
5. Check: `GET https://project-2alwm.vercel.app/api/auth/session` returns
   `{ "authenticated": false, ... }` and not a 500.

If `NEXT_PUBLIC_SUPABASE_URL` / anon key are missing, `/login` shows an amber banner
"Account sign-in is not configured" and email/password sign-in is disabled (the demo stays
available).

---

## 2. Database: apply the profiles migration

1. Supabase → **SQL Editor** → **New query**.
2. Paste the full contents of `supabase/migrations/0001_profiles_and_roles.sql` and run.
3. This creates `public.profiles`, RLS policies, the new-user trigger, a role-escalation
   guard, and backfills existing accounts.
4. Verify in SQL Editor:

   ```sql
   select count(*) from public.profiles;
   select email, role from public.profiles order by created_at desc limit 10;
   ```

If this migration is skipped, signup still works but every account is treated as a normal
user (no admin detection via `profiles.role`).

---

## 3. Email/password login and signup

### 3a. Required URL configuration

Supabase → **Authentication → URL Configuration**:

- **Site URL**: `https://project-2alwm.vercel.app`
- **Redirect URLs** (add all four — the wildcard is needed because the app appends
  `?next=/dashboard` or `?next=/reset-password`):

  ```
  https://project-2alwm.vercel.app/auth/callback
  https://project-2alwm.vercel.app/auth/callback**
  http://localhost:3000/auth/callback
  http://localhost:3000/auth/callback**
  ```

### 3b. Email provider settings

Supabase → **Authentication → Providers → Email**:

- **Enable Email provider**: ON.
- **Confirm email**:
  - ON for a real product (users must click the link in the email before first sign-in).
  - OFF while testing locally (accounts are usable immediately).
- **Minimum password length**: 8 or more. The app validates email format and password
  length client-side too, so keep these consistent.

### 3c. SMTP (needed for confirmation + reset emails in production)

Supabase's built-in SMTP is rate-limited (a few emails per hour) and meant for testing.
For real signups, Supabase → **Authentication → SMTP Settings** → enable custom SMTP with
any transactional provider (Resend, Postmark, SES, …) and set the sender email/name.
Without this, confirmation and password-reset emails may silently delay or never arrive.

### 3d. Flows the app implements (no dashboard work, for reference)

| Flow | Page | Behavior |
| --- | --- | --- |
| Sign up | `/signup` | `signUp` with `emailRedirectTo=/auth/callback?next=/dashboard`; shows "check your email" notice |
| Sign in | `/login` | `signInWithPassword`; maps error messages (wrong password, unconfirmed, rate limit) |
| Forgot password | `/forgot-password` | `resetPasswordForEmail` with `redirectTo=/auth/callback?next=/reset-password` |
| Set new password | `/reset-password` | Requires a session from the email link; blocked for demo sessions |
| Sign out | header menu | `POST /api/auth/logout` clears Supabase cookies + demo cookie |
| Callback | `/auth/callback` | Exchanges the code, then redirects to `next` (validated, same-origin only) |

### 3e. First smoke test (email)

1. Open `/signup`, create an account with a real email.
2. Click the confirmation link (or skip if Confirm email = OFF).
3. Land on `/dashboard`. Open the header menu → you see your email and **Sign out**.

---

## 4. Google sign-in (OAuth)

1. **Google Cloud Console** → create/select a project → **APIs & Services → OAuth consent
   screen** → External → fill app name and support email → add scopes `email`, `profile`
   → save (publishing status "Testing" is fine for testing; add test users or publish).
2. **APIs & Services → Credentials → Create credentials → OAuth client ID → Web
   application**.
3. In **Authorized redirect URIs** add — exactly, including the path:

   ```
   https://<PROJECT_REF>.supabase.co/auth/v1/callback
   ```

   (Supabase shows the exact callback string on its Google provider page; use that.)
4. Copy the **Client ID** and **Client secret**.
5. Supabase → **Authentication → Providers → Google** → toggle ON → paste Client ID and
   Client secret → **Save**.
6. Test: open `/login` → **Continue with Google** → choose an account → you land on
   `/dashboard`. The same button on `/signup` creates the account on first use.

If the button says "not enabled yet", either the provider is still OFF in Supabase, or the
Google redirect URI ≠ the Supabase callback URL, or the redirect URL for the app origin is
missing from §3a.

---

## 5. Apple sign-in (OAuth)

Apple requires a paid **Apple Developer Program** membership.

1. Apple Developer portal → **Certificates, Identifiers & Profiles → Identifiers** → create
   an **App ID** (or use an existing one) and enable **Sign in with Apple**.
2. Create a **Services ID** (this is the OAuth client ID). Configure it:
   - **Domains and subdomains**: `<PROJECT_REF>.supabase.co`
   - **Return URLs**: `https://<PROJECT_REF>.supabase.co/auth/v1/callback`
3. **Keys** → create a key with **Sign in with Apple** enabled → download the `.p8` once;
   note the **Key ID** (from the key) and your **Team ID** (top right of the portal).
4. Supabase → **Authentication → Providers → Apple** → toggle ON → paste:
   Services ID (client ID), Team ID, Key ID, and the `.p8` private key contents → **Save**.
5. Test on the production domain (Apple only redirects to HTTPS hosts; localhost needs a
   tunnel such as ngrok and its own return URL/redirect entry).

Until configured, the Apple button returns a friendly "not enabled yet" message — this is
expected and harmless.

---

## 6. Test accounts (user + admin)

Create both accounts once, then reuse them.

**Option A — Supabase dashboard (fastest)**

1. Supabase → **Authentication → Users** → **Add user → Create new user**.
2. Create `qa.user@yourdomain.com` and `qa.admin@yourdomain.com` with strong passwords.
3. Tick **Auto Confirm User** so no email step is needed (test accounts only).
4. The profiles trigger creates their rows automatically (requires §2).

**Option B — app signup**

Use `/signup` twice, confirm the emails, then continue below.

**Promote the admin account** (SQL Editor):

```sql
update public.profiles
set role = 'admin'
where lower(email) = lower('qa.admin@yourdomain.com');
```

Alternative without SQL: Authentication → Users → open the admin user → **Edit** → app
metadata → set `{ "role": "admin" }` → save.

Verify the guard:

```sql
select email, role from public.profiles where role = 'admin';
```

**Admin detection** — an account is admin when **any** of these is true:

1. `profiles.role = 'admin'` (SQL above), or
2. `app_metadata.role = 'admin'` (dashboard edit above), or
3. The email is listed in the `ADMIN_EMAILS` Vercel env var (comma-separated), e.g.

   ```
   ADMIN_EMAILS=you@yourdomain.com,qa.admin@yourdomain.com
   ```

Admin surfaces: `/admin` (accounts, signups, studio counters, service health),
`/admin/agents` (interview avatar controls), `/studio` (Agent Studio). Non-admin and demo
sessions are redirected from these to `/dashboard`.

---

## 7. Demo login (temporary, for testing without credentials)

The demo button is intentionally kept for now so you can test every signed-in surface
without a real account. Design constraints:

- `POST /api/auth/demo` sets an HttpOnly, HMAC-signed cookie `muwaazaf_demo_session`
  (24 h, `SameSite=Lax`, `Secure` in production). Rate limit: 5 sessions per 10 min per IP.
- The signing secret is `AUTH_SECRET`, falling back to `SUPABASE_SERVICE_ROLE_KEY` or
  `GEMINI_API_KEY`. In production it refuses to issue tokens if none is set (503).
- Demo sessions are authenticated but **never admin**: `/admin` and `/studio` redirect to
  `/dashboard`, and the demo cannot access `/reset-password`.
- Demo data is stored under a shared `demo` user key (studio workflows, saved CVs, etc.).
- Sign out clears both the signed demo cookie and the legacy `demo_mode` cookie.

Test it: `/login` → **Explore the interactive demo** → lands on `/dashboard` with the full
workspace. Redemption is per-browser (cookie), so clearing cookies or signing out ends it.

**Before general availability**: remove the demo button from `app/login/page.tsx`, delete
`app/api/auth/demo/route.ts`, remove the demo branch in `proxy.ts` + `lib/security/session.ts`,
and drop `lib/security/demo-session.ts`. The studio demo fallback key (`'demo'` in
`lib/studio/store.ts`) can stay for local development.

---

## 8. Verification checklist

- [ ] `/signup` shows Google/Apple buttons; `/login` shows Google/Apple plus the
      **Explore the interactive demo** button.
- [ ] `POST /api/auth/demo` returns 200 and sets `Set-Cookie: muwaazaf_demo_session=...`
      (`HttpOnly`, 24 h). Repeated calls hit 429 after 5 attempts in 10 minutes.
- [ ] Demo session: `/dashboard` and `/interview-avatar` work; `/admin` and `/studio`
      redirect to `/dashboard`; sign out returns to `/login`.
- [ ] Email account: signup → confirmation email → `/dashboard`; wrong password shows
      "Incorrect email or password."
- [ ] Google account: `/login` → Continue with Google → `/dashboard`; the account appears
      under Authentication → Users.
- [ ] Apple account: same, only after §5 is fully configured.
- [ ] Forgot password: reset email arrives → link opens `/reset-password` → new password
      works on `/login`.
- [ ] Admin account: `/admin` shows account count and recent signups.
- [ ] Admin account: edit the avatar name/persona in `/admin/agents` → save → start a new
      interview and hear the change.
- [ ] Disabling the agent makes `/interview-avatar` show "temporarily unavailable".
- [ ] Both languages: dashboard and avatar page flip EN/AR with RTL layout.

---

## 9. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Amber "not configured" banner on `/login` | `NEXT_PUBLIC_SUPABASE_URL`/anon key missing or not redeployed | Add env vars, redeploy |
| "Invalid login credentials" with a known password | User not created in this project, or typo | Recreate in Authentication → Users (Auto Confirm) |
| "Please confirm your email address" | Confirm email ON and link not clicked | Click link; for tests use Auto Confirm |
| OAuth returns `redirect_uri_mismatch` | Provider redirect ≠ `https://<ref>.supabase.co/auth/v1/callback` | Fix provider console URI |
| OAuth returns to `/login?error=...` | App origin missing from Supabase Redirect URLs | Add both exact and `**` entries (§3a) |
| "not enabled yet" on Google/Apple | Provider toggle OFF in Supabase | Enable + save in Providers |
| Confirmation/reset emails never arrive | Built-in SMTP throttling | Configure custom SMTP (§3c) |
| Demo button returns 503 | No signing secret in production | Set `AUTH_SECRET` and redeploy |
| Demo returns 429 | More than 5 demo sessions in 10 min from one IP | Wait, or sign out old sessions |
| `/admin` bounces to `/dashboard` for your admin account | Not detected as admin | Apply §2 + §6 promotion, or add `ADMIN_EMAILS` |
| Sessions don't persist after refresh | Cookies blocked, or wrong Site URL | Use HTTPS origin, fix Site URL/Redirect URLs |
