# VS Code and local development

This guide is for a developer working from a Jolu Automobile checkout on Windows. The application requires Node.js 26 or newer because the API uses Node's built-in SQLite support.

## 1. Open and prepare the workspace

1. Install Node.js 26+ and Git, then open the project folder in VS Code.
2. In VS Code, install the recommended workspace extensions: ESLint and Tailwind CSS IntelliSense.
3. Open **Terminal → New Terminal** and verify `node --version` reports `v26` or newer and `npm --version` works.
4. Copy the example environment file and install the locked dependencies:

   ```powershell
   Copy-Item .env.example .env
   npm ci
   ```

5. Edit `.env` locally. Set a unique `ADMIN_EMAIL` and strong `ADMIN_PASSWORD` for the one-time administrator setup. Do not put credentials in source files, screenshots, issue trackers, or commits.

The `.env` file, SQLite database and sidecars, uploaded images, `node_modules`, and production build output are excluded by `.gitignore`. Keep any real customer data out of development and testing.

## 2. Initialize the local database and administrator

In the VS Code terminal:

```powershell
npm run db:migrate
npm run admin:create
```

The administrator creation command refuses to overwrite an existing account. After it succeeds, remove `ADMIN_PASSWORD` from `.env`; keep the account password in an approved password manager. Customer accounts are registered through the website. Do not grant staff roles to real accounts without the business owner's approval.

Inventory and configurator options start empty. Use only verified Jolu data for any listing that could be published; use an isolated test database and clearly marked test-only records for manual QA.

## 3. Start the website and API

```powershell
npm run dev
```

Open `http://127.0.0.1:8080`. Vite serves the frontend and proxies `/api` and `/uploads` to the Node API, normally on `127.0.0.1:3001`. Keep the terminal open while using the app; `Ctrl+C` stops both development processes.

The default local data paths are `data/jolu.sqlite` and `uploads/`. Both are runtime data, not source files. Back them up before replacing or cleaning a working local database. Database paths and the API port can be changed in `.env`; the Vite port is configured in `vite.config.ts`. Do not commit machine-specific settings.

## 4. Useful commands

| Command | Use |
| --- | --- |
| `npm run db:migrate` | Apply pending database migrations |
| `npm run admin:create` | One-time administrator bootstrap |
| `npm run lint` | Check source with ESLint |
| `npm run typecheck` | Type-check the React application |
| `npm test` | Run backend/API and persistence tests |
| `npm run build` | Type-check and create `dist/` |
| `npm start` | Run the built app in production mode; requires production environment settings |

Before handing changes off, run `npm run lint`, `npm test`, and `npm run build`. Do not use the development database as a substitute for production data.

## 5. VS Code debugging and common issues

- **`node:sqlite` unavailable:** confirm the terminal is using Node 26 or newer, then reopen the VS Code terminal after installing/updating Node.
- **Port already in use:** stop the process using the configured `API_PORT` (3001 by default) or Vite port (8080), or choose a free local port in `.env`.
- **Administrator already exists:** do not delete or overwrite the account to make the setup command pass. Sign in with an authorized account or use a separate isolated database for QA.
- **Forgot the local administrator password:** use the reset workflow only after SMTP has been configured; otherwise have an authorized operator reset it through a reviewed administrative procedure. Never edit production rows manually as a shortcut.
- **No vehicles appear:** this is the expected clean-install state. Add verified inventory in Administration; the application does not seed fictional listings.
- **Email reset is unavailable:** SMTP is optional and is not included by default. Configure a test SMTP account before testing email delivery.

For endpoint details, roles, and request behavior see [the API reference](API.md). For acceptance testing and launch inputs see the [manual-testing checklist](MANUAL-TESTING.md), [business-input checklist](BUSINESS-INPUTS.md), and [production checklist](PRODUCTION-CHECKLIST.md).
