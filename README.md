# MINDX — AI Interactive Games

MINDX is a responsive Next.js game experience with four playable modes, an AI Game Master, local demo progress, optional Supabase accounts/cloud progress, a verified leaderboard, and Stripe subscription checkout/webhooks.

## Included

- Detective Mystery, Escape Room, Brain Quiz and Survival Challenge.
- AI Game Master with Groq → OpenRouter → OpenAI fallback and a demo engine.
- Responsive dashboard and mobile layout.
- Guest progress stored locally in the browser.
- Supabase email magic-link authentication.
- Cloud game sessions and progress. XP is calculated in a database function, awarded once per active session, and requires a minimum 30-second session age.
- Public leaderboard exposing only username, XP and completed-game count.
- Stripe subscription Checkout and signed webhook sync into the subscriptions table.
- Request validation and server-only handling of provider/payment secrets.

## Requirements

- Node.js 20.9+
- npm
- Supabase project for login, cloud progress and leaderboard.
- Stripe account and recurring Price for Premium checkout.
- Optional AI provider key for generated game replies.

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Environment variables

Copy `.env.example` into `.env.local` and fill in the values. Never commit `.env.local` or expose service-role/Stripe/AI keys to browser code.

### AI (optional)

Configure one or more providers. The server tries Groq, then OpenRouter, then OpenAI:

- `GROQ_API_KEY`, optional `GROQ_MODEL`
- `OPENROUTER_API_KEY`, optional `OPENROUTER_MODEL`
- `OPENAI_API_KEY`, optional `OPENAI_MODEL`

### Supabase (required for real accounts/cloud leaderboard)

1. Create a Supabase project.
2. Copy the project URL and anon/publishable key into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Put the service-role key in `SUPABASE_SERVICE_ROLE_KEY` only for the Stripe webhook server route. Never expose it with a `NEXT_PUBLIC_` prefix.
4. Run `supabase/schema.sql` in Supabase SQL Editor.
5. In Supabase Authentication → URL Configuration, set the site URL to the production domain and add `https://YOUR-DOMAIN/auth/callback` to allowed redirect URLs. Add your local callback URL for development.
6. Configure the email provider/template so Supabase magic-link sign-in returns to the redirect URL.

Guest play still works without Supabase, but login, cloud sync and the global leaderboard will show an unavailable/configuration message.

### Stripe (required for real paid subscriptions)

1. Create a recurring Premium Price in Stripe and copy its Price ID into `STRIPE_PRICE_ID`.
2. Add the secret key to `STRIPE_SECRET_KEY`.
3. Create a Stripe webhook endpoint at `https://YOUR-DOMAIN/api/stripe/webhook`.
4. Subscribe to `checkout.session.completed`, `customer.subscription.updated`, and `customer.subscription.deleted`.
5. Copy the endpoint signing secret into `STRIPE_WEBHOOK_SECRET`.
6. Test with Stripe test-mode keys and test cards before switching to live mode.

Checkout requires a signed-in Supabase user. Subscription state is synchronized by the signed webhook, not by the browser redirect. Do not grant paid entitlements based only on the success URL.

## Database and XP integrity

The SQL migration creates profiles, game sessions, stats and subscriptions with row-level security. It creates a public-safe leaderboard RPC and a `complete_game_session` function. The client cannot choose its XP reward or complete a session twice. The server creates the active session; the database checks ownership, session status and a minimum session age before awarding XP.

This is a basic abuse barrier, not a competitive anti-cheat system. A production competitive leaderboard should add stronger gameplay validation, abuse detection and monitoring.

## Verify

```bash
npm test
npm run typecheck
npm run build
```

## Deploy to Vercel

1. Push the contents of this folder to the root of a GitHub repository.
2. Import that repository into Vercel with the Next.js preset.
3. Add all required environment variables to the Vercel Production environment (and Preview if needed).
4. Deploy and confirm the build is `Ready`.
5. Apply the Supabase SQL and configure its callback URL and Stripe webhook URL for the final production domain.
6. Test sign-in, cloud session completion, leaderboard loading and Stripe test-mode checkout/webhook delivery.

## Scope still requiring product decisions

- Premium entitlements/usage limits are not yet enforced in the game engine; Stripe subscription records are synchronized, but feature gating and billing-management UI remain to be added.
- The app does not yet include multiplayer, admin console, or a native Android package.
- Guest progress is device-local; cross-device progress requires Supabase sign-in.
