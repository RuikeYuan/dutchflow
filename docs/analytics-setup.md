# Registration & Growth Tracking Setup

Dutch Flow includes four complementary ways to track signups and growth:

## 1. Local CLI Stats (`npm run stats`)

Requires `SUPABASE_URL` (or `VITE_SUPABASE_URL`) and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.

```bash
npm run stats
npm run stats -- --days=30 --limit=20
npm run stats -- --json
```

## 2. In-App Admin Stats Dashboard (`/api/admin-stats`)

Add your admin email(s) to Vercel Environment Variables (and `.env.local` for local dev):

```text
ADMIN_EMAILS=you@example.com
```

Multiple admins can be separated by commas. When signed in with a matching email, a **数据统计 / Stats** item appears in the sidebar. Normal users never see the tab and cannot call `/api/admin-stats`.

## 3. Real-Time New Signup Notifications (`/api/signup-webhook`)

Every new signup (Google, Magic Link, or Password) automatically inserts a row into `public.profiles` via the `on_auth_user_created` trigger.

1. Add these environment variables in Vercel:

   ```text
   SIGNUP_WEBHOOK_SECRET=<generate-a-long-random-secret>
   # Configure Discord, Telegram, or both:
   DISCORD_SIGNUP_WEBHOOK_URL=https://discord.com/api/webhooks/...
   TELEGRAM_BOT_TOKEN=...
   TELEGRAM_CHAT_ID=...
   ```

2. In **Supabase Dashboard → Database → Webhooks → Create a new hook**:
   - **Table**: `public.profiles`
   - **Events**: `Insert`
   - **Type**: `HTTP Request` (`POST`)
   - **URL**: `https://dutchflow.banbar.online/api/signup-webhook`
   - **HTTP Headers**:
     - `Content-Type`: `application/json`
     - `x-webhook-secret`: `<same value as SIGNUP_WEBHOOK_SECRET>`

## 4. Visitor & Funnel Analytics (`@vercel/analytics`)

`@vercel/analytics` is mounted in `src/main.tsx` and automatically tracks page views plus these funnel events (with `utm_source` / `utm_medium` / `utm_campaign` / `referrer` attached):

- `landing_cta_click`
- `auth_modal_open`
- `signup_attempt` (`method: google | magiclink | password`)
- `signup_completed`
- `checkout_start`
- `checkout_return` (`status: success | cancelled`)

Enable **Analytics** once in your **Vercel Project Dashboard → Analytics** tab to start viewing traffic and custom events.
