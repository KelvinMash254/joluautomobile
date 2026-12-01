# Jolu Automobile API

The browser and API share an origin. In development, Vite proxies `/api` and `/uploads` to the local API. JSON errors use `{ "error": { "message": "..." } }`; successful collection responses use `{ "items": [...] }`. Browser state-changing requests must use the same origin. Do not expose the API port publicly.

## Authentication

Authentication uses an opaque, random, seven-day session token in an `HttpOnly`, `SameSite=Lax` cookie. Production cookies are `Secure`. Passwords are stored as salted scrypt hashes. Customer registration cannot select a staff role.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create a customer account and sign in |
| `POST` | `/api/auth/login` | Public | Create a session |
| `POST` | `/api/auth/logout` | Session | Revoke the current session |
| `GET` | `/api/auth/me` | Public | Return the current user, or `null` |
| `POST` | `/api/auth/password-reset/request` | Public | Email a one-time reset link when SMTP is configured |
| `POST` | `/api/auth/password-reset/confirm` | Reset token | Replace the password and revoke all sessions |

Passwords must contain 12–256 characters. Reset links expire after 30 minutes and can be used once. Password recovery returns a clear service-unavailable error until SMTP is configured.

## Public inventory and customer requests

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API/database health |
| `GET` | `/api/vehicles` | Available inventory; supports `kind`, `make`, `bodyType`, `q`, `minPrice`, `maxPrice`, `sort`, `page`, and `limit` |
| `GET` | `/api/vehicles/:id` | Available vehicle details |
| `GET` | `/api/configuration-options` | Enabled options and current prices |
| `GET` | `/api/content` | Public website content overrides |
| `POST` | `/api/enquiries` | Persist a contact enquiry |
| `POST` | `/api/bookings` | Request a rental for a vehicle and date range |

Vehicle `kind` is `new`, `used`, or `rental`. Sorting accepts `newest`, `price_asc`, `price_desc`, and `year_desc`. `limit` is capped at 100. Prices are represented in major currency units in JSON and stored as integer minor units in SQLite.

Rental booking requests require a valid future start date, later end date, customer contact details, and an available rental listing with a daily rate. The API calculates an estimate using configured daily/weekly/monthly rates, rejects overlapping pending/confirmed requests, and creates a `pending` request. It does not collect payment or confirm a booking.

## Customer account

All routes below require a customer session and only return records owned by that account.

| Method | Path | Purpose |
| --- | --- | --- |
| `PATCH` | `/api/me/profile` | Update name and phone |
| `GET` | `/api/me/enquiries` | List enquiries |
| `GET` | `/api/me/bookings` | List rental requests |
| `GET` | `/api/me/quotes` | List quotation requests |
| `GET` | `/api/me/configurations` | List saved configurations |
| `POST` | `/api/configurations` | Save an available, priced vehicle configuration |
| `POST` | `/api/quotes` | Submit a quote request for an available vehicle or saved configuration |

Configuration totals are recomputed by the server from current database prices and enabled option IDs; client-submitted prices are not trusted.

## Administration

Administration routes require the corresponding server-side permission. The initial administrator is created through `npm run admin:create`; staff roles are granted by an administrator.

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/admin/dashboard` | `dashboard:read` | Counts and recent activity |
| `GET`, `POST` | `/api/admin/vehicles` | `vehicles:write` | List all listings; create a listing |
| `PATCH`, `DELETE` | `/api/admin/vehicles/:id` | `vehicles:write` | Update or archive a listing |
| `POST` | `/api/admin/vehicles/:id/images` | `vehicles:write` | Upload a JPEG, PNG, or WebP image up to 5 MB |
| `DELETE` | `/api/admin/vehicles/:id/images/:imageId` | `vehicles:write` | Remove an image |
| `GET` | `/api/admin/enquiries` | `enquiries:read` | List enquiries |
| `PATCH` | `/api/admin/enquiries/:id` | `enquiries:write` | Set enquiry status |
| `GET` | `/api/admin/bookings` | `bookings:read` | List rental requests |
| `PATCH` | `/api/admin/bookings/:id` | `bookings:write` | Set booking status |
| `GET` | `/api/admin/quotes` | `quotes:read` | List quotation requests |
| `PATCH` | `/api/admin/quotes/:id` | `quotes:write` | Set quotation status |
| `GET` | `/api/admin/users` | `users:read` | List customer and staff accounts |
| `PATCH` | `/api/admin/users/:id` | `users:write` | Change another user’s role or account state |
| `GET`, `POST` | `/api/admin/configuration-options` | `options:write` | List or create configurator options |
| `PATCH` | `/api/admin/configuration-options/:id` | `options:write` | Edit or disable an option |
| `GET` | `/api/admin/content` | `dashboard:read` | List editable website content |
| `PUT` | `/api/admin/content` | `content:write` | Upsert website content values |

Admin enquiries, bookings, quotes, and users accept `page` (default `1`, valid range `1`–`1000000`) and `limit` (default `25`, valid range `1`–`100`). Responses include `pagination: { page, pageSize, total, pages }`; an out-of-range page resolves to the last available page, or page `1` when there are no records. Enquiries retain the optional `status` filter. All four lists remain ordered newest first, with a stable ID tie-breaker.

The `manager` role can manage inventory and customer requests, but cannot change user roles or account access. The `admin` role has all defined permissions. An administrator cannot change their own role or deactivate their own account through the API.

## Notifications and errors

Enquiries, quotes, and booking requests are saved before notification delivery. Configure SMTP to send notifications. SMTP connection, greeting, socket, and overall delivery deadlines are bounded; the overall send deadline is 30 seconds. If delivery is unavailable or times out, the API reports `notificationEmail: "not_configured"` or `"failed"` while keeping the request available to staff.

Validation errors return `400`; unauthenticated requests return `401`; missing permissions return `403`; unavailable records return `404`; duplicate email or overlapping rental dates return `409`; rate limits return `429`; unsupported upload formats return `415`; oversized requests return `413`. Internal error details are logged server-side and are not returned to callers.
