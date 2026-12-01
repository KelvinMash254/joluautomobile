# Customer and administrator manual-testing checklist

**Status: pending manual execution.** These steps are a human-operated UI acceptance checklist; they have not been completed in a real browser in this workspace. Backend integration tests and local development/production smoke checks are separate automated checks. Record the tester, date, browser/device, build, and any defects before marking a case complete.

## Safe test setup

- [ ] Use a local or dedicated staging database and test upload directory; never use production customer records for QA.
- [ ] Create a test administrator through the documented bootstrap flow and a separate customer through registration.
- [ ] Use clearly identified, non-publishable test records only in that isolated environment. Do not invent or publish Jolu business information, real vehicle listings, prices, or customer data.
- [ ] Confirm outbound SMTP is disabled or pointed at a controlled test mailbox before submitting test requests.
- [ ] Keep payment tests out of scope until a provider, sandbox, and payment implementation are approved.

## Public website and navigation

- [ ] Open each public page: Home, Models, Used Cars, Car Hire, Configurator, About, and Contact.
- [ ] Follow the logo, primary navigation, footer, calls to action, and mobile menu; verify every link opens the intended route and the menu closes after selection.
- [ ] With empty inventory, confirm pages show an honest empty state and no sample vehicles or fabricated business claims.
- [ ] With a test listing present, confirm the home page and the appropriate inventory page show only available/published listings.
- [ ] Confirm page titles/descriptions identify Jolu Automobile and browser back/forward navigation works.
- [ ] Check the contact and location links on desktop and mobile; confirm external links open the intended destination.

## Inventory search, details, and comparison

- [ ] Search by make/model and verify results narrow correctly; clear the query and verify the full available result set returns.
- [ ] Exercise available make/body-type/price filters and sort orders; verify combinations, empty results, and reset controls.
- [ ] Open a listing and verify its type, description, specs, currency/price (if supplied), availability, and uploaded images match the isolated test record.
- [ ] Compare two available listings, remove one, and verify an empty or single-item comparison state behaves correctly.
- [ ] Verify sold, reserved, draft, or unavailable listings are not exposed as available customer inventory.
- [ ] From a vehicle page, follow quote, enquiry, compare, and (for rentals) booking actions; confirm the selected vehicle is carried into the next flow where supported.

## Customer account and requests

- [ ] Register with valid details and a strong password; confirm the account is signed in and has the customer role.
- [ ] Try a duplicate email, malformed email, missing required values, and an invalid/too-short password; verify useful errors and no duplicate account.
- [ ] Sign in with correct and incorrect credentials; verify errors do not reveal whether an email address is registered.
- [ ] Sign out and confirm protected pages redirect to sign-in; sign in again and confirm the intended return page works.
- [ ] Update the customer profile and verify the saved values persist after reload.
- [ ] Submit a valid contact enquiry; verify confirmation, then verify the record appears in the customer account and administrator queue.
- [ ] Submit malformed contact data and verify no false success message or record is created.
- [ ] Request a rental using an available test rental, valid date range, and customer details; verify the estimate and pending state.
- [ ] Try invalid/reversed dates and an overlapping pending/confirmed request; verify clear rejection and no duplicate booking.
- [ ] Verify a customer cannot access another customer's enquiries, quotes, bookings, or configurations.
- [ ] If SMTP is configured in a controlled environment, request a password reset; verify the link expires, works once, changes the password, and revokes existing sessions.
- [ ] If SMTP is not configured, verify the reset page reports that limitation without claiming a reset email was sent.

## Configurator and quotations

- [ ] Confirm only enabled options and their current server-provided prices are displayed.
- [ ] Select and deselect options; verify the displayed total and summary update accurately.
- [ ] Save a configuration while signed in; reload and verify it appears in the customer's history.
- [ ] Submit a quote for a listing/configuration; verify it is persisted and visible to the customer and staff.
- [ ] Change an option price in the isolated admin environment and confirm the server recalculates totals rather than trusting a browser-submitted price.

## Administrator and staff

- [ ] Confirm an unauthenticated visitor cannot load administration data or call administrative write APIs.
- [ ] Sign in as an administrator and verify overview counts and each available section loads without permission errors.
- [ ] Create a test listing as a draft, edit it, publish it only in the isolated environment, and verify the customer inventory reflects the change.
- [ ] Archive/remove the test listing and verify it is no longer offered to customers while related records remain consistent.
- [ ] Upload a valid JPEG, PNG, or WebP under the size limit; verify it displays on the listing. Try an unsupported type and an oversized file; verify rejection.
- [ ] Delete a test image and verify it is removed from the listing and storage.
- [ ] Open enquiry, booking, and quote records; update statuses through the supported workflow and verify changes persist.
- [ ] Add/edit/disable a configurator option and update a content value; verify public views reflect supported changes.
- [ ] Review the user list and role/account controls. Confirm a manager cannot grant roles or change account access, and an administrator cannot demote/deactivate their own account through the API.
- [ ] Confirm errors from failed saves are visible and entered form values remain available for correction; successful saves refresh the displayed records.
- [ ] Verify customer/manager/admin permissions both in the UI and by attempting disallowed API actions; hiding a tab alone is not an authorization control.

## Responsive, accessibility, and operational checks

- [ ] Repeat primary navigation, inventory, enquiry, booking, sign-in, and administration flows at narrow mobile, tablet, and desktop viewport sizes.
- [ ] Confirm content has no horizontal overflow, text is readable, forms remain operable, and touch targets are usable.
- [ ] Navigate forms and menus with a keyboard; confirm visible focus, labels, accessible errors, and logical focus order.
- [ ] Check image alternative text, heading order, contrast, loading/error/empty states, and that no control appears active while a request is pending.
- [ ] Confirm no browser console errors, broken images, or requests to unrelated origins.
- [ ] Confirm no payment, booking-confirmation, or email-sent success is shown unless the corresponding real integration completed.

## Results record

| Field | Record |
| --- | --- |
| Tester / date | |
| Browser and version | |
| Device / viewport | |
| Commit or build identifier | |
| Passed cases | |
| Failed cases and issue references | |
| Retest date / result | |
