# Direct Android market-data connection

## Decision
Public market data must be requested directly by the Sadi Market Intelligence Android app from the phone's active network. The app must not route public TSETMC market-data requests through Render or depend on TinyFish credits. This is intended to let the exchange provider see the phone's current public IP (including the user's Iranian mobile IP when VPN is off).

## Current implementation
- `frontend/src/phone-market.ts` contains direct TSETMC fetch functions for market overview, market map and individual quotes.
- Dashboard uses `getPhoneMarketOverview()` first and only falls back to the sample backend if the direct request fails.
- Instrument detail fetches the backend fixture first for non-price fields, then replaces the quote with a direct phone quote when available. Technical history, fundamentals, news, Codal and AI remain sample/placeholder data.
- Market list now tries `getPhoneMarketInstruments()` before calling Render. This avoids a Render outage blocking a successful direct phone market-map request.
- Backend health/source checks still measure connectivity from Render and must not be interpreted as the phone's connection status.

## Important limits
- TSETMC endpoints are public web endpoints, not a guaranteed official broker API. Availability, CORS/network policy, response shape and rate limits may change.
- Direct market data currently means public market overview/map/quotes only. It does not expose the user's private Agah portfolio, account balances, order book entitlement or broker order submission.
- No real order may be submitted by the app. Trading stays paper/manual only unless a future, explicitly approved and officially supported broker integration is separately implemented.
- Do not label sample history, fundamentals, news, Codal, signals or AI text as live. Show source and received timestamp for live fields and explicit sample labels for all other fields.
- Never store broker passwords or OTPs in source code, app settings, logs or chat.

## Next verification on the user's Xiaomi Android phone
1. Install a build from this feature branch.
2. Disable VPN and use the mobile network.
3. Open Dashboard and Market list; confirm the data badges say TSETMC / phone internet and the received timestamp updates.
4. Temporarily make Render unreachable (or test with backend unavailable) and confirm Dashboard/Market list can still load direct public market data.
5. Turn VPN on and repeat only as a comparison; do not infer that a successful request is a broker login.
6. Verify all sample-only sections remain visibly marked as sample.

## Branch
`feature/android-direct-market-data` (based on `development`). The protected `main` reference is untouched.
