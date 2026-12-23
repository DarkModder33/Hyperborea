# TradeHax quote intake

The static site posts quote requests to the independent `workers/lead-intake` Cloudflare Worker. The Worker validates and rate-limits requests, stores consented leads in D1, and queues a customer receipt plus an owner notification in a D1 outbox. A five-minute Cron Trigger delivers queued email through Resend. The flow does not create invoices, payment links, or checkout sessions; the customer must accept a written scope first.

## Current provisioning status

The Cloudflare D1 database `tradehax-leads` is provisioned in ENAM with ID `e2440725-7770-4db2-95f9-8666e1d6d872`. Migration `0001_init.sql` has been applied and created `leads`, `email_outbox`, and `rate_limits`. The Worker is deployed at `https://intake.tradehax.net` and bound to its D1 database. The rate-limit secret is provisioned. `GET /health` reports readiness without exposing credentials. Resend sender/API configuration and the static-site build variable `NEXT_PUBLIC_LEAD_API_URL` are not configured, so the public quote form is not yet connected to this intake service. The five-minute Cron Trigger remains inactive until delivery is configured. The Worker returns `503` without storing a submission until `RESEND_API_KEY`, `FROM_EMAIL`, and `OWNER_EMAIL` are all configured and `DELIVERY_VERIFIED=true` is explicitly set after sender testing.

## Required accounts and configuration

- A Cloudflare account with Workers and D1 access, and the `tradehax.net` zone if using a custom Worker domain. The Worker can initially use its `workers.dev` URL.
- A Resend account with a verified sender domain and an API key. The configured `FROM_EMAIL` must be authorized by that account.
- The `owner@tradehax.net` inbox (or another monitored `OWNER_EMAIL`) must be able to receive email.
- Set the static-site build variable `NEXT_PUBLIC_LEAD_API_URL` to the Worker origin, without a trailing slash. The static site must be rebuilt after changing this value.

## Configure and deploy

1. The D1 binding and schema are already provisioned for this environment. For a separate new environment only, create its D1 database, replace `database_id` in `workers/lead-intake/wrangler.jsonc` with the returned ID, then apply the migration:

   ```powershell
   npx wrangler d1 create tradehax-leads --config workers/lead-intake/wrangler.jsonc
   npx wrangler d1 migrations apply tradehax-leads --remote --config workers/lead-intake/wrangler.jsonc
   ```

2. Before deploying, configure the verified Resend sender and set the two server-only secrets. The Worker intentionally rejects new submissions with `503` until these secrets and both email-address vars (`FROM_EMAIL`, `OWNER_EMAIL`) are present and the delivery verification gate is true:

   ```powershell
   npx wrangler secret put RESEND_API_KEY --config workers/lead-intake/wrangler.jsonc
   npx wrangler secret put RATE_LIMIT_SECRET --config workers/lead-intake/wrangler.jsonc
   ```

   `RATE_LIMIT_SECRET` should be a random value of at least 32 bytes. Never put either secret in the site build variables or source control. The Worker vars `FROM_EMAIL` and `OWNER_EMAIL` are non-secret routing settings and can be changed in its Wrangler config.

3. Deploy with the checked-in empty Cron list and `DELIVERY_VERIFIED=false`. Leave the public form disconnected:

   ```powershell
   npx wrangler deploy --config workers/lead-intake/wrangler.jsonc
   ```

   The custom domain `intake.tradehax.net` is already attached. First use Resend's authenticated sending interface or API from a trusted terminal to send an explicit test from the exact configured sender to a controlled inbox and the monitored owner inbox. Confirm delivery, including spam-folder checks. Do not use customer data or expose the API key. Then set `DELIVERY_VERIFIED=true`, add `"*/5 * * * *"` to the Cron list, and deploy again. With the site still disconnected, submit one controlled lead and verify both emails and sent outbox rows. Only then set `NEXT_PUBLIC_LEAD_API_URL=https://intake.tradehax.net` in the actual Hyperborea production Workers static-assets build environment and rebuild/redeploy the site (use the actual hosting build pipeline, not a Pages project that does not exist). Reset verification to false before changing email credentials or sender and repeat testing. Keep the form's exact allowed origins limited to `https://tradehax.net` and `https://www.tradehax.net`; update `PRODUCTION_ORIGINS` and its tests only if the canonical production site origins change.

## Verification and operations

- Run the offline Worker tests with `npm run test:lead-intake`. These use an in-memory D1 stub and mock email fetches; they do not call Cloudflare or send email.
- After direct sender verification and controlled Cron activation, submit a deliberate smoke test using an inbox you control. Check for the confirmation, the owner notification, and two `sent` outbox rows. Do not use a customer's details for testing.
- Inspect Worker errors with `npx wrangler tail --config workers/lead-intake/wrangler.jsonc`. Logs omit submitted names, addresses, phone numbers, and message content.
- Inspect delivery failures with:

  ```powershell
  npx wrangler d1 execute tradehax-leads --remote --command "SELECT kind, status, attempts, last_error, created_at FROM email_outbox ORDER BY created_at DESC LIMIT 20" --config workers/lead-intake/wrangler.jsonc
  ```

  Permanent provider 4xx errors stop immediately; concurrent/idempotency conflicts and rate limits are retried, as are other failures, with backoff up to eight attempts. Fix the sender/API configuration and manually retry failed rows only after verifying that the provider did not deliver the message; use a new operational procedure rather than replaying a customer-facing message blindly.
- The Worker allows five submissions per IP-derived keyed hash per hour, stores no raw IP with a lead, and deletes rate-limit keys after 24 hours. Lead records and their outbox metadata are deleted after 180 days.
- Production CORS permits only the two HTTPS site origins above. Localhost is accepted only when `ENVIRONMENT` is explicitly set to `development`; never set that value on the production Worker.

D1, Worker, rate-limiting secret and custom domain are provisioned. Resend sender/API configuration, delivery verification, delivery verification flag, Cron Trigger and the public form build variable remain pending. Do not connect the form until health and delivery are verified.
