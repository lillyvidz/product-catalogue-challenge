# Fieldwork product catalogue

A native iOS product catalogue built with SwiftUI and a Node.js API. The iOS app calls only the local API; the API owns product-source integration, rating selection, search, and enquiry delivery. The selected challenge client is iOS in Swift. The existing browser prototype remains in `client/` but is not part of the iOS run path.

## Run locally

Requirements: Xcode with an iOS Simulator runtime, Node.js 18 or newer, and npm. From the repository root:

```sh
npm install
npm run dev --workspace server
```

Open `ios/ProductCatalogue.xcodeproj` in Xcode, choose an iPhone simulator, and run the `ProductCatalogue` scheme. The app defaults to `http://127.0.0.1:3001/api` for the local simulator. Fake Store API must be reachable from the API process. No account or secret is needed.

To build the iOS app from the command line and run API tests:

```sh
xcodebuild -project ios/ProductCatalogue.xcodeproj -scheme ProductCatalogue -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
npm test
```

The API reads `HOST`, `PORT`, `CLIENT_ORIGIN`, `FAKE_STORE_API_URL`, and `SALES_EMAIL`; examples are in `server/.env.example`. The iOS API base URL is configured by `CATALOGUE_API_BASE_URL` in `ios/ProductCatalogue/Info.plist`. Do not put credentials in committed files.

## What is included

- Home screen with five products selected by highest rating.
- Category browsing with top-rated products first and remaining products below.
- Search across product title, description, and category, performed by the backend.
- Product details and an enquiry form with a confirmation state.
- A local in-memory sales inbox at `GET /api/dev/sales-inbox` for trying the enquiry flow without an email account. It is disabled when `NODE_ENV=production`.

## Architecture

`ios/ProductCatalogue` contains the SwiftUI presentation and API client. `server/src/fake-store-source.mjs` is the replaceable Fake Store API adapter; `server/src/catalogue.mjs` owns catalogue rules; `server/src/mailer.mjs` is the replaceable mail-delivery boundary. HTTP routing, validation, and response handling live in `server/src/app.mjs`. The server caches upstream product and category responses for one minute and times out upstream requests after eight seconds. The API uses plain Node.js ESM rather than TypeScript to keep its runtime dependency-light and testable with Node's built-in runner.

The included mailer is deliberately a local development sink: it captures the sales email payload in memory for review, but does not deliver email outside the process. Replacing it with an SMTP or approved transactional-email adapter is required before production. See [DECISIONS.md](DECISIONS.md) for the trade-offs and assumptions.