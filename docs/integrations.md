# Integrations

- **Lead delivery (implemented, untested against a live key):** `lib/leads.ts` posts to the Resend REST API when `RESEND_API_KEY` and `LEADS_INBOX` are set. Otherwise it logs to the server console. Forms are validated with Zod and include a honeypot.
- **Payments (sandbox only):** checkout shows the methods configured for each country (M-Pesa, MTN MoMo, cards, Pix, UPI, etc.) but takes no money. The QR code is labelled "SANDBOX · not valid for entry". The server re-validates every selection against capacity and per-order limits before rendering checkout.
- **Geolocation:** `proxy.ts` reads `x-vercel-ip-country` or `cf-ipcountry` into the `aa_country` cookie (30 days). Users can override it from the language and region dialog.
