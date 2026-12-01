# Jolu Automobile

Jolu Automobile is a React/Vite customer website with a same-origin Node.js API and a persistent SQLite database. Inventory and customer requests are created through the admin tools; the application does not seed fictional vehicles or silently substitute demo records.

## Requirements

- Node.js 26 LTS or newer.
- npm.

## Local development

```powershell
Copy-Item .env.example .env
npm ci
npm run db:migrate
npm run dev
```

Open `http://127.0.0.1:8080`. The development script starts the Vite website and API together. SQLite data is stored in `data/jolu.sqlite`; uploaded images are stored in `uploads/`. Both paths are ignored by Git.

Create the first administrator using credentials supplied in the environment. For a local setup, enter `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optionally `ADMIN_NAME` in `.env`, then run:

```powershell
npm run admin:create
```

Remove `ADMIN_PASSWORD` from `.env` after account creation. The command refuses to overwrite an existing account. Customer registration is available through the website; only an administrator can grant staff roles.

## Email configuration

Contact requests, bookings, and quotations are stored whether email is configured or not. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, and `NOTIFICATION_EMAIL` to deliver notifications. Password reset links are sent to the requesting account and are unavailable until SMTP host and sender are configured. Never commit `.env`.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start website and API for local development |
| `npm run db:migrate` | Apply pending SQLite migrations |
| `npm run admin:create` | Create the initial administrator |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check the React application |
| `npm test` | Run API and persistence tests |
| `npm run build` | Type-check and create the production frontend |
| `npm start` | Serve the built frontend and API |

The API is available under `/api`. Public inventory uses `GET /api/vehicles`; customer workflows include `/api/auth/*`, `/api/enquiries`, `/api/bookings`, `/api/configurations`, and `/api/quotes`. Staff endpoints are under `/api/admin/*` and enforce role permissions on the server.

## Project guides

- [VS Code setup and local development](docs/LOCAL-DEVELOPMENT.md)
- [Customer and administrator manual-testing checklist](docs/MANUAL-TESTING.md)
- [Business information and verified inventory required](docs/BUSINESS-INPUTS.md)
- [Production deployment checklist](docs/PRODUCTION-CHECKLIST.md)
- [API reference](docs/API.md)

## Production deployment

1. Use Node.js 26 or newer and install with `npm ci`.
2. Set `NODE_ENV=production`, `APP_ORIGIN` to the public HTTPS origin, `DATABASE_PATH` to durable storage, and `UPLOADS_PATH` to durable storage. Set mail variables if notifications and password recovery are required.
3. Run `npm run db:migrate`, create an administrator through the one-time setup command, and then run `npm run build`.
4. Run `npm start` behind a TLS-terminating reverse proxy. The API binds to `127.0.0.1`; do not expose its port directly to the Internet.
5. Persist and back up the database and `uploads/` together. Stop the application or use SQLite's online backup API before copying a live database. Restrict write access to the application data directory.

Use a process supervisor and health-check `GET /api/health`. Keep database and image storage on durable volumes; ephemeral container filesystems are not suitable for production data.

## Operational notes

- The database is created and migrated locally; there is no remote database account or external service configured.
- The default vehicle inventory and configurator options are empty by design. Staff must enter verified business inventory and prices in the admin area.
- Email delivery requires the dealership's SMTP credentials. No payment processing or confirmed/paid booking flow is configured.
- Production HTTPS, domain, DNS, SMTP credentials, and deployment infrastructure must be supplied by the operator.
