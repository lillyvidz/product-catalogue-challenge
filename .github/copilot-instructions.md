# Project guidance

- Keep product-source access in the Node API; the client must call only local API routes.
- Keep catalogue rules in the catalogue service, separate from HTTP handlers and external adapters.
- Preserve the local no-account development path and document any production-only configuration.
- Run `npm test` for API changes and `npm run build` for client changes when dependencies are available.
- Do not commit credentials, personal contact data, or generated dependency/build folders.