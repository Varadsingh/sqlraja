# SQLRaja MVP

An original lesson-first data learning platform. Nine free SQL lessons include a browser-local DuckDB practice desk. Anonymous visitors can learn and run queries; Google accounts can save completion in Cloudflare D1 and see progress and their next incomplete lesson on the learner dashboard.

## Scope and benchmark

DailySQL's useful product ideas include short exercises, progress cues, and a pathway to multiple technologies. SQLRaja uses its own copy and visual identity, and starts with concept-led lessons rather than implementing a daily streak or leaderboard. The data model leaves room for paid entitlements; additional technology paths are future work.

## Local setup

1. Install Node.js 22 or newer and run `npm install`.
2. Create D1: `npx wrangler d1 create sqlraja`, then replace the database ID in `wrangler.jsonc`.
3. Apply migrations: `npx wrangler d1 migrations apply sqlraja --local`.
4. Run `npm run dev -- --var APP_URL:http://localhost:8787` and visit http://localhost:8787. Anonymous lessons work without Google credentials. The practice engine downloads DuckDB-Wasm from jsDelivr on first use.
5. For sign-in, create a Google OAuth web application. Add `http://localhost:8787/api/auth/callback/google` as an authorized redirect URI. Put `GOOGLE_CLIENT_ID=...` and `GOOGLE_CLIENT_SECRET=...` in `.dev.vars` (never commit it). Use the same exact origin in `APP_URL`.

## Deploy

Apply the migration remotely with `npx wrangler d1 migrations apply sqlraja --remote`. Set `APP_URL` to your HTTPS origin, configure the Google client ID and callback for that origin, and add the secret with `npx wrangler secret put GOOGLE_CLIENT_SECRET`. To update the live Worker without changing its existing domain routes, run `npm run build`, `npx wrangler versions upload`, and then deploy the printed version ID with `npx wrangler versions deploy VERSION_ID@100 --yes`. For production, set the Google OAuth consent screen and publishing status appropriately. Pages would need an adapter for the Worker and bindings; this project targets Workers + Static Assets.

## Payments and premium content

Razorpay is deliberately not wired to take money yet. The D1 schema and server-side entitlement check are the starting architecture, not a complete checkout. Before selling: create orders server-side using a fixed server-owned product catalog; authenticate purchasers; verify Razorpay signatures and payment capture server-side; process signed, idempotent webhooks; reconcile failures and refunds/revocations; then grant entitlements transactionally. Keep premium lesson bodies behind authenticated, entitlement-checked Worker endpoints or private storage, never in `public` or the static build. There is no premium content in this MVP.

## Notes

Challenge checking runs locally against a fresh copy of the sample data and compares result values; it is a learning aid, not proof of query correctness on every dataset. Completion remains self-reported and is saved separately for signed-in learners. Query state is temporary in the browser, and can be changed or dropped by learners; refresh to recreate the sample tables. The CDN is a runtime dependency. Google and D1 flows require your own credentials and resources. Review rate limiting, observability, privacy/terms, session lifecycle, and security before public launch.
