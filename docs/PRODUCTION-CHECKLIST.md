# Production deployment checklist

**Deployment status: not performed.** This is a readiness checklist only. Do not deploy, buy services, change DNS, or enter production credentials until the business owner approves the hosting, domain, budget, integrations, and launch window.

## Hosting and runtime

- [ ] Select an operator-approved host that supports Node.js 26+, a continuously running Node process, TLS termination, and persistent writable storage.
- [ ] Confirm the service will run as one application instance. The present SQLite design is single-instance; do not run multiple writers against copied/ephemeral disks or network storage without a reviewed architecture change.
- [ ] Provision separate durable paths for `DATABASE_PATH` and `UPLOADS_PATH`; verify they survive restarts, redeploys, and host replacement.
- [ ] Configure the service manager/restart policy, resource limits, access controls, and log retention.
- [ ] Build from the reviewed source/lockfile with `npm ci`, run `npm run build`, and start using `npm start`.
- [ ] Bind the API only to loopback (`127.0.0.1`) behind the approved reverse proxy. Configure the proxy to forward the correct host/protocol and `/api`/`/uploads`; do not expose the API port directly.
- [ ] Confirm the configured internal `API_PORT` is available and the health endpoint can be checked by the monitor.

## Domain, DNS, HTTPS, and browser security

- [ ] Obtain business approval for the domain and canonical public origin; verify domain ownership.
- [ ] Point DNS only after hosting and rollback steps are ready.
- [ ] Install and automatically renew a valid TLS certificate; redirect HTTP to HTTPS at the proxy.
- [ ] Set `APP_ORIGIN` to the exact approved HTTPS origin (scheme and host, no page path); verify production rejects insecure or mismatched origins as intended.
- [ ] Verify the production login cookie is `Secure`, `HttpOnly`, and `SameSite=Lax`; verify security headers and that no secrets are sent to the frontend.
- [ ] Test customer and administrator flows on the actual domain before opening public access.

## Environment variables and credentials

Set values in the host's secret/configuration manager, not in source control or an image layer:

| Variable | Production action |
| --- | --- |
| `NODE_ENV` | Set to `production`. |
| `APP_ORIGIN` | Set to the approved HTTPS origin. |
| `API_PORT` | Set the private loopback port expected by the proxy (default `3001`). |
| `DATABASE_PATH` | Point to the durable SQLite database path. |
| `UPLOADS_PATH` | Point to durable image storage. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Set only when an approved SMTP integration is ready; store credentials as secrets. |
| `SMTP_FROM`, `NOTIFICATION_EMAIL` | Set approved sender and staff notification recipient(s). |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Supply only for initial administrator creation; remove the bootstrap password immediately afterward. Never leave it as a long-lived runtime setting. |

- [ ] Confirm `.env`, databases, SQLite sidecars/backups, uploads, private keys, and deployment secrets are not in the staged commit or container image.
- [ ] Use a unique strong administrator password from an approved password manager; create the initial account once and remove bootstrap credentials.
- [ ] Do not use real production SMTP or payment secrets in local development.
- [ ] Rotate any credential suspected of having been exposed; deleting a file from the latest commit does not remove it from Git history.

## Database, migration, backups, and recovery

- [ ] Take and verify a restorable backup before the first production migration and each future schema change.
- [ ] Run `npm run db:migrate` against the intended durable database path before starting the new application version.
- [ ] Confirm migrations are applied to the correct environment and that a failed deployment can be rolled back with a compatible code/database plan.
- [ ] Back up the SQLite database safely (use the SQLite backup API or stop writes first); do not copy only the main file while WAL data may still be pending.
- [ ] Back up uploaded images as well as the database; document retention, encryption, access restrictions, and recovery point objectives.
- [ ] Perform a restore drill into an isolated environment and verify inventory, accounts, images, enquiries, bookings, quotes, and sessions behave as expected.
- [ ] Monitor free disk space, database health, backup age, and upload growth.
- [ ] Do not hand-edit or overwrite existing production data during setup.

## Launch and rollback

- [ ] Populate approved business content and verified inventory only after owner review; verify empty/unavailable listings are not public.
- [ ] Complete the manual acceptance checklist in [MANUAL-TESTING.md] using staging, including admin roles, media upload, form persistence, SMTP behavior, and mobile checks.
- [ ] Confirm SMTP sender authentication and delivery to controlled test recipients before enabling customer email.
- [ ] Verify the production health endpoint, homepage, sign-in, one customer request, admin access, logs, alerts, and backup restore procedure.
- [ ] Define who can pause the service, roll back the release, restore the database/images, and communicate an incident.
- [ ] Obtain explicit business approval for the release window and public launch. No production deployment has been carried out by this implementation.

## SMTP and payment integrations still required

**SMTP:** The application can persist enquiries, rental requests, and quotes without email; password-reset email and notifications need a real SMTP provider. The operator must select the provider, provide host/port/TLS mode, authenticated username/password, approved sender address, and notification recipients via the host secret manager. Verify SPF/DKIM/DMARC and deliverability with the provider. Test password-reset expiry/one-time use and avoid disclosing reset tokens in logs. No SMTP account is connected.

**Payments:** No payment gateway, checkout, deposit collection, payment status, refund, or payment webhook is implemented. Before developing one, the business must choose the provider, supported currencies/payment methods, whether rental bookings require a deposit or full payment, quote/payment sequence, cancellation/refund rules, settlement account, and provider sandbox/live accounts. Credentials and webhook signing secrets must be injected through a secret manager. Do not accept card details directly in this application; use a provider-hosted or tokenized integration and complete a separate security/compliance review. No provider has been selected or connected.
