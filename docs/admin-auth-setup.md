# Admin, OAuth, database, and test accounts

Everything in the app is already wired. This runbook covers the dashboard-only steps
(Supabase, Google, Apple, Vercel) that only you can perform. Never paste secrets into chat.

Production URL: `https://project-2alwm.vercel.app`
Supabase project URL: your `NEXT_PUBLIC_SUPABASE_URL` (e.g. `https://xxxx.supabase.co`)

---

## 1. Database: apply the migration

1. Open Supabase → **SQL Editor** → New query.
2. Paste the full contents of `supabase/migrations/0001_profiles_and_roles.sql` and run it.
3. This creates `public.profiles`, RLS policies, the new-user trigger, a role-escalation
   guard, and backfills existing accounts.

Verify:

```sql
select count(*) from public.profiles;
select email, role from public.profiles order by created_at desc limit 10;
```

---

## 2. Test accounts (user + admin)

Create both accounts once, then reuse them.

**Option A — Supabase dashboard (fastest)**

1. Supabase → **Authentication** → **Users** → **Add user** → *Create new user*.
2. Create `qa.user@yourdomain.com` and `qa.admin@yourdomain.com` with strong passwords.
3. Tick **Auto Confirm User** so no email step is needed (test accounts only).
4. Open **Authentication → Providers → Email** and decide whether "Confirm email" stays on
   for real signups. Test accounts are already confirmed either way.

**Option B — app signup**

Use `/signup` twice, confirm the emails, then continue below.

**Promote the admin account** (SQL editor):

```sql
update public.profiles
set role = 'admin'
where lower(email) = lower('qa.admin@yourdomain.com');
```

Alternative without SQL: Supabase → Authentication → Users → open the admin user →
**Edit** → app metadata → set `{ "role": "admin" }` → save.

Verify the guard:

```sql
select email, role from public.profiles where role = 'admin';
```

---

## 3. Admin access in the app

An account is treated as admin when **any** of these is true:

1. `profiles.role = 'admin'` (SQL above), or
2. `app_metadata.role = 'admin'` (dashboard edit above), or
3. The email is listed in the `ADMIN_EMAILS` Vercel env var (comma-separated).

Admin surfaces:

- `/admin` — accounts, signups, studio run counters, service health.
- `/admin/agents` — controls the interview avatar (name, persona, voice language/speed,
  question count, enabled/disabled).
- `/studio` — Agent Studio (admin-only; non-admins redirect to `/dashboard`).

Add in Vercel → Project → Settings → Environment Variables (Production):

```
ADMIN_EMAILS=you@yourdomain.com,qa.admin@yourdomain.com
```

Redeploy after adding env vars.

---

## 4. Google sign-in (OAuth)

1. **Google Cloud Console** → APIs & Services → OAuth consent screen → External → fill app
   name/support email → add scope `email`, `profile` → save.
2. Credentials → **Create credentials → OAuth client ID → Web application**.
3. Authorized redirect URI:

   ```
   https://<PROJECT_REF>.supabase.co/auth/v1/callback
   ```

   (copy the exact callback shown in Supabase, step 5.)
4. Copy the Client ID and Client secret.
5. Supabase → **Authentication → Providers → Google** → enable → paste Client ID/secret → save.
6. Supabase → **Authentication → URL Configuration**:
   - Site URL: `https://project-2alwm.vercel.app`
   - Redirect URLs (add all — the wildcard entries matter because sign-in appends
     `?next=/dashboard` to the callback URL):
     ```
     https://project-2alwm.vercel.app/auth/callback
     https://project-2alwm.vercel.app/auth/callback**
     http://localhost:3000/auth/callback
     http://localhost:3000/auth/callback**
     ```
7. Test: `/login` → **Continue with Google** → consent → lands on `/dashboard`.

If the button shows "not enabled yet", the provider is still off in Supabase or the
redirect URL does not match exactly.

---

## 5. Apple sign-in (OAuth)

Apple requires a paid **Apple Developer Program** membership.

1. Apple Developer → Certificates, Identifiers & Profiles.
2. **App ID** for your bundle (or Services ID): enable *Sign in with Apple*.
3. Create a **Services ID** (this becomes the OAuth client ID), configure:
   - Domains: `<PROJECT_REF>.supabase.co`
   - Return URL: `https://<PROJECT_REF>.supabase.co/auth/v1/callback`
4. Create a **Key** (.p8) with *Sign in with Apple* enabled; note the **Key ID** and
   **Team ID**.
5. Supabase → **Authentication → Providers → Apple** → enable and provide:
   - Services ID (client ID)
   - Team ID
   - Key ID
   - Private key (.p8 contents)
6. Apple only redirects to HTTPS hosts — production works; localhost needs a tunnel.

Until this is configured the Apple button returns a friendly "not enabled yet" message.

---

## 6. Emails and redirects

Supabase → Authentication → URL Configuration (same page as above):

- Site URL: production domain.
- Redirect URLs must include `/auth/callback` for every origin you use.

Email confirmation links use `emailRedirectTo = <origin>/auth/callback?next=/dashboard`
(the app already sends this).

---

## 7. Vercel environment variables

Confirm these exist in Production (Settings → Environment Variables):

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase API URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin overview: account tracking, profile roles |
| `GEMINI_API_KEY` | Interview avatar + all AI agents |
| `ADMIN_EMAILS` | Comma-separated admin emails (optional if using profiles.role) |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | Agent config + Studio persistence |
| `AUTH_SECRET` | Existing security secret (no demo token anymore) |

Redeploy after any change.

---

## 8. Verification checklist

- [ ] `/signup` shows Google/Apple buttons; `/login` shows Google/Apple plus the temporary
      interactive demo button.
- [ ] `POST /api/auth/demo` returns 200 and sets an HttpOnly signed demo cookie
      (`muwaazaf_demo_session`, 24 h). Demo sessions are non-admin: `/admin` and `/studio`
      redirect to `/dashboard`. Remove demo mode before general availability.
- [ ] User account: `/admin` redirects to `/dashboard`; `/studio` redirects to `/dashboard`.
- [ ] User account: `/interview-avatar` starts a spoken interview, mic capture works,
      "Finish & get score" returns an evaluation.
- [ ] Admin account: `/admin` shows account count and recent signups.
- [ ] Admin account: edit the avatar name/persona → save → start a new interview and hear
      the change.
- [ ] Disabling the agent makes `/interview-avatar` show "temporarily unavailable".
- [ ] Both languages: dashboard and avatar page flip EN/AR with RTL layout.
