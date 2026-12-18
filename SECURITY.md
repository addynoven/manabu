# Security

Honest status as of 2026-12. This replaces earlier "100% resolved" reports, which were not accurate.

## Model
- **Auth**: Firebase ID tokens, verified server-side against Google's JWKS (`features/auth/repositories/auth.ts`). Guest mode is client-only and has no server identity.
- **Admin console** (`/admin`): shared-secret login. The session is an HS256 JWT in an `httpOnly`, `SameSite=Strict`, `Secure` cookie (24 h). The signing key `ADMIN_JWT_SECRET` is required, at least 32 chars and different from `ADMIN_SECRET`; without it admin auth is disabled (503). The proxy verifies the signature on every `/api/admin/*` call; routes additionally check the server-side session record. There is no secret-in-header path. Login is rate limited (5 / 15 min / IP, fail closed).
- **Data access**: parameterised SQL only (`pg`), zod validation at API boundaries, transactions for account deletion and friend operations, Lua compare-and-set for duel state transitions.
- **Transport**: Postgres TLS is always verified; HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` and a `Content-Security-Policy` are set (`web/next.config.ts`).
- **Rate limits** use Valkey when configured; sensitive routes (login, duel create, challenges) fail **closed** if the cache errors.

## Behaviour without Valkey (`VALKEY_URL` unset)
An in-process cache is used. Rate limits and admin sessions are per server instance, admin sessions cannot be revoked server-side (logout only clears the cookie; a stolen token stays valid up to 24 h), and live duels are disabled (503). With Valkey configured but unreachable, admin login and sensitive rate limits fail closed.

## Known limitations
- **Scores are client-reported.** Challenge scores are only bounded by a plausible maximum derived from client-supplied counts, and profile XP gain is capped per sync, but neither is server-authoritative. Acceptable for a learning app; do not attach prizes to leaderboards.
- **CSP allows `'unsafe-inline'` scripts** (Next.js inline bootstrap). Nonce-based CSP is not implemented.
- Admin user listing uses `ILIKE '%q%'` without an index and returns whole profile rows.
- Mobile `android/app/debug.keystore` is the standard Android debug key; never ship a release signed with it.
- Firebase client config (`google-services.json`, `firebaseClient.ts`) is public by design. Restrict the API key and authorized domains in the Firebase console.
- `web/ca.pem` and `.env*` are git-ignored; no secrets are committed.

## Reporting
Open a private security advisory on the GitHub repository.
