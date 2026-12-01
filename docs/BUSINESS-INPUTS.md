# Business information and verified inventory required

No values below are assumed or fabricated. Supply approved information through the business owner or an authorized Jolu Automobile representative. Do not send passwords, private keys, payment credentials, or SMTP secrets in email/chat or commit them to the repository.

## Company and customer-facing content

- [ ] Official registered/trading name and approved spelling of “Jolu Automobile”.
- [ ] Approved logo files, brand colors/type guidance, and rights-cleared vehicle/business photography.
- [ ] Short and full company descriptions, company history, differentiators, and approved homepage copy.
- [ ] Public telephone number(s), customer-service email, physical address, and location/map link.
- [ ] Business hours, holiday/service hours, and service areas.
- [ ] Confirm which products/services are actually offered: new sales, used sales, rental, configuration/quotes, delivery, servicing, financing, or trade-ins.
- [ ] Approved About, contact, FAQ, and promotional text; provide real claims and their substantiation.
- [ ] Privacy notice, cookie/analytics disclosure if applicable, and terms for enquiries, quotes, and customer accounts.
- [ ] Rental terms: driver eligibility, deposits, insurance, mileage/fuel rules, collection/return, late fees, cancellations, damage, and refunds.
- [ ] Sales/quote terms: quote validity, tax treatment, availability disclaimer, warranty, delivery, and any applicable consumer disclosures.
- [ ] Approval of staff roles and named administrators; provide only staff business email addresses, not passwords.

Some policy copy is not currently an end-to-end consent or contract workflow. If customers must accept terms, upload documents, or provide legally required consent, specify that requirement before launch so the workflow can be implemented and reviewed.

## Actual vehicle inventory

Provide a verified, current record per listing and identify which records may be published. Current listing fields support:

- Listing category: `new`, `used`, or `rental`; title; make; model; year; body type; description.
- Listing status (`draft`, `available`, `reserved`, `sold`, or `unavailable`), price/currency where applicable, and vehicle specifications.
- Rental daily/weekly/monthly rates for hire listings.
- Rights-cleared image files (JPEG, PNG, or WebP; each upload is limited to 5 MB) and descriptive alt text.

For quality, also provide any relevant specifications (for example trim, transmission, fuel, engine, mileage, color, features, and condition) in approved consistent units. These may be stored as specifications, but fields such as VIN, mileage, ownership history, and trim are not currently dedicated searchable inventory fields; ask for schema/UI changes if they must be managed or filtered separately.

For every listing, include a source/verification date, inventory owner, current availability, approved public description, and approved price/rates. Confirm whether the platform's current `KES` price default matches the business's currency and accounting/tax requirements before entering production prices. No inventory or prices should be published until reviewed by the business.

For rental listings, specify rate periods and the business's rules for partial days, deposits, taxes, mileage, driver requirements, availability buffers, and cancellation. The current workflow records a pending date request and estimate; it does not collect payment or enforce all rental contract terms.

## Operational and integration decisions

- [ ] Confirm preferred public domain and canonical HTTPS origin.
- [ ] Confirm hosting owner/provider, data region, operational contact, and who can access backups.
- [ ] Confirm expected staff count and which people need administrator versus manager privileges.
- [ ] Choose an SMTP provider and sender identity; supply credentials through the hosting secret manager at deployment time.
- [ ] Decide whether payment is required for quotes or rental requests, and define the business process before selecting an integration.
- [ ] Confirm data retention, customer-data access, deletion, and backup-retention policies with the responsible business/legal stakeholders.
