# Decisions and assumptions

## Assumptions

- The selected client is a native iOS app in SwiftUI, one of the challenge's listed options. SwiftUI keeps the proof of concept native and uses the same backend contract without adding third-party client dependencies. The API remains Node.js ESM.
- “Top rated” means sorting the available products by `rating.rate` descending. If ratings tie, the source order is retained. The same rule is applied within each category.
- The home page shows five featured products. A category page shows up to five top-rated products, then every remaining product in that category. Small categories can therefore have fewer than five featured products.
- Search is case-insensitive and matches title, description, or category. An empty query returns the unfiltered catalogue.
- Product metadata and image URLs come from Fake Store API. Product images are loaded from the image URL returned by the backend.
- Contact name, email, and a message are the minimum details needed for an enquiry; the customer sees confirmation only after the backend accepts the message.
- The local iOS Simulator connects to the API at `127.0.0.1:3001`; the API base URL is a build-time app setting so it can be changed for another environment.
- The API uses plain Node.js ESM to avoid a backend compiler/runtime dependency and keep its critical paths runnable with Node's built-in test runner.

## Simplified requirements

- Enquiry delivery uses a local in-memory inbox at `GET /api/dev/sales-inbox` rather than a real external email provider. This keeps the reviewer setup free of accounts and secrets and makes the critical path demonstrable. The mailer boundary is isolated, but an SMTP or approved transactional-email implementation and delivery-failure handling are required before production. Inbox contents disappear when the process restarts.
- No persistent database, user accounts, inventory, cart, checkout, admin interface, analytics, or deployment infrastructure is included. These are outside the stated catalogue/enquiry path and the time-box.
- The visual identity is provisional; the data and presentation layers are separated so approved creative work can replace the temporary styling without rewriting catalogue rules.
- No live email assertion is made by the automated tests; tests verify the mailer handoff and customer response using the local sink.

## How it can grow

- Replace `FakeStoreSource` with another adapter while keeping the API routes and catalogue service contract stable.
- Replace the in-memory mailer with an SMTP or transactional email implementation behind the existing `send` contract.
- Move product and enquiry persistence into a repository/database layer when ownership, editing, and operational needs are known.
- Add pagination and server-side filtering as catalogue size grows; the current small demo retrieves the upstream product list and caches it for one minute.
- Move API origin, email delivery, rate limits, and allowed origins into deployment configuration. Keep secrets in the hosting secret store, not source control.

## Next day of work

1. Agree catalogue ownership and real product schema, then add a persistent product repository and pagination.
2. Select an email provider and implement delivery, retries, and an authenticated or otherwise protected enquiry review workflow.
3. Add iOS UI tests for home, category, search, detail, and enquiry flows, plus API tests for upstream failures and input limits.
4. Apply the entrepreneur's approved visual system and test keyboard navigation, screen-reader labels, and mobile layouts against it.
5. Add request rate limiting and operational health/metrics before public deployment.