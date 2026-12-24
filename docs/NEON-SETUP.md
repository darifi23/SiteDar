# Neon setup — SiteDar permanent database (for Waha)

Goal: staging data stops resetting. SiteDar already contains the Neon
adapter (built + mock-tested locally in Phase 2A). **Live Neon is not
connected yet** — these steps connect it. They need your approval to
redeploy staging first, and only you enter the secret.

## Rules

- **Never send the connection string in chat** (not here, not anywhere).
  It goes only into Vercel's environment settings, typed/pasted by you.
- **Stop immediately if any step asks for a payment card.** Neon free and
  Vercel Hobby should not ask. If one does, stop and tell Muse.
- No spending, no plan upgrade, no domain purchase in these steps.

## Steps

### 1. Create the free Neon project

1. Open https://console.neon.tech and sign in (your existing Neon account
   from TRAVELOS).
2. **New Project** → name: `sitedar` → region: EU (Frankfurt) if offered →
   Postgres version: default → **Create**.
3. If a card is requested at any point: **stop**, do not add it.

### 2. Copy the connection string

1. In the new project, open **Connection Details** / **Connect**.
2. Copy the connection string. It looks like
   `postgresql://user:password@ep-....eu-central-1.aws.neon.tech/dbname?sslmode=require`
3. Keep it in your clipboard only. Do not paste it in chat.

### 3. Paste it into Vercel (you do this yourself)

1. Open https://vercel.com → project **`sitedar-staging`** →
   **Settings → Environment Variables**.
2. Add:
   - Name: `DATABASE_URL`
   - Value: paste the Neon connection string
   - Environments: Production (and Preview if offered)
3. Add a second variable so your account becomes admin:
   - Name: `ADMIN_EMAIL`
   - Value: the email you will sign up with on SiteDar (e.g. your Gmail)
4. Save. If Vercel asks for a card: **stop**.

### 4. Redeploy staging

Tell Muse "redeploy staging" (separate approval). Muse redeploys the
same free project with the Phase 2A code. The app creates its tables
automatically on first request (`sitedar_users`, `sitedar_sessions`,
`sitedar_sites`, `sitedar_reset_tokens`).

Important: with `DATABASE_URL` set, the demo account
(`demo@sitedar.local`) and demo site are **not** seeded anymore — that is
on purpose, so no known-password account exists on real data.

### 5. Verify together

1. Open https://sitedar-staging.vercel.app/health — it must say
   `"db":"neon"`. (Before setup it says `"db":"json-local"`.)
2. Sign up on your phone with the `ADMIN_EMAIL` address → you are admin
   (Admin link in the menu).
3. Create + publish a site, open its `/s/...` link.
4. Tell Muse to redeploy once more (or wait a day) and check the site is
   still there — that proves data no longer resets.

## If something fails

- `/health` still `json-local` → variable name/value or redeploy missing.
- Error page after redeploy → tell Muse the exact time; Muse checks
  Vercel logs. Never paste the connection string to debug.
- Card demanded anywhere → stop, nothing is charged, we choose another
  route together.
