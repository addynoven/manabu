<p align="center">
  <img src="mobile/assets/images/icon.png" alt="Manabu" width="120" />
</p>

<h1 align="center">学ぶ Manabu</h1>

<p align="center">
  <strong>Master Japanese — from first Kana to JLPT N1</strong>
  <br />
  An offline-first Expo React Native app and a Next.js 16 web app with a 30-unit curriculum, stroke tracing, FSRS spaced repetition, arcade games and (when a Valkey cache is configured) live PvP duels.
</p>

<p align="center">
  <a href="https://manabu-admin.vercel.app" target="_blank">
    <img src="https://img.shields.io/badge/Live_Web_App-manabu--admin.vercel.app-7928CA?logo=vercel&logoColor=white" alt="Live Web App" />
  </a>
  <a href="https://github.com/addynoven/manabu/actions/workflows/ci.yml"><img src="https://github.com/addynoven/manabu/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Expo_SDK-57-000020?logo=expo" alt="Expo SDK 57" />
  <img src="https://img.shields.io/badge/React_Native-0.86.3-61DAFB?logo=react" alt="React Native 0.86.3" />
  <img src="https://img.shields.io/badge/Next.js-16.3-black?logo=next.js" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/License-MIT-green" alt="MIT License" />
</p>

---

## Download

| Platform | File |
|---|---|
| Android 7.0+ | [`manabu-1.0.0.apk`](https://github.com/addynoven/manabu/releases/download/v1.0.0/manabu-1.0.0.apk) (signed, universal) |
| iOS 16.4+ | [`manabu-unsigned.ipa`](https://github.com/addynoven/manabu/releases/download/v1.0.0/manabu-unsigned.ipa) (unsigned, sign it with your own Apple ID) |

All builds and checksums: [Releases](https://github.com/addynoven/manabu/releases/latest).

**Android:** download the APK, allow "Install unknown apps" for your browser or file manager, open it.

**iOS (no paid account needed).** The IPA is not signed; you sign it on your own device with your Apple ID. A free Apple ID signs apps for 7 days (then re-sign or let AltStore refresh); a paid Developer account lasts one year.
- **AltStore:** install AltServer on your Mac/PC, install AltStore on the iPhone, then in AltStore open Sources, add `https://raw.githubusercontent.com/addynoven/manabu/master/altstore/apps.json` and install Manabu. Keep AltServer running so it can refresh the 7-day signature.
- **Sideloadly:** download `manabu-unsigned.ipa`, drag it into Sideloadly, enter your Apple ID and press Start. Trust the profile in Settings > General > VPN & Device Management.

---

## Screenshots (mobile app)

<p align="center">
  <img src=".github/screenshots/dojo.png" width="23%" alt="Dojo curriculum" />
  <img src=".github/screenshots/review.png" width="23%" alt="FSRS review" />
  <img src=".github/screenshots/arcade.png" width="23%" alt="Arcade" />
  <img src=".github/screenshots/profile.png" width="23%" alt="Profile" />
</p>

## Try it in 60 seconds

1. Open **https://manabu-admin.vercel.app**.
2. Click **"Try as guest — no account needed"**. No sign-up, no Firebase.
3. Browse the 30-unit curriculum, then open **Kana**, **Kanji**, **Vocab**, **Academy** and **Conjugator** from the top bar.

Guest mode is client-only: lessons and reference pages work, but progress sync, SRS reviews, friends and duels need an account (Google or email sign-in). If the backend is down the site shows a "Backend offline" banner instead of failing silently. Health: `GET /api/health` (200, or 503 when the database or a configured cache is unreachable).

## What is real and what is not

- **Mobile (Expo)**: offline-first. Local FSRS-6 engine, content sync, MMKV storage, 41 test files / 243 unit tests. Not published to a store; build it yourself (below).
- **Web (Next.js 16)**: App Router, thin route adapters in `app/`, infrastructure in `core/`, self-contained domain modules in `features/`. Postgres (Neon in production) for profiles, SRS state, friends, challenges and cloud backup. Valkey/Redis is **optional**: without it the app uses an in-process cache, live duels are disabled, and rate limits/admin sessions are per instance (details in [SECURITY.md](SECURITY.md)).
- **Known gaps**: client-reported arcade scores are only plausibility-checked; ~266 lint warnings and a few files over 500 lines remain as tracked backlog; no E2E tests; accessibility has not been audited.

## Architecture

```text
Expo app (offline-first, local FSRS) --sync--> Next.js API routes (web/app/api)
Browser (Next.js pages: features/*/screens)  --> Next.js API routes
API routes --> features/*/repositories --> Postgres (manabu schema)   [required]
                                      \--> Valkey / in-memory cache    [optional]
Auth: Firebase ID tokens verified server-side (JWKS). Admin: /admin with signed session cookie.
```

```text
mobile/   Expo app (src/app routes, src/features/*)
web/      app/ (thin routes)  core/ (db, cache, network, ui primitives)  features/ (auth, srs, arcade, duels, friends, content, admin, shell)
data/     curriculum source of truth (data/units/units.json -> web/data/curriculum.json via `bun run sync:curriculum`)
SCHEMA.md database schema    docs/ architecture blueprint
```

## Run it locally

```bash
# Web (needs a Postgres; Valkey optional)
cd web
cp .env.example .env.local            # set DATABASE_URL
docker compose up -d                  # optional local Postgres + Valkey
bun install
bun run migrate                       # creates the manabu schema
bun run dev

# Mobile
cd mobile && bun install && bun run start
```

## Tests

```bash
cd web
bun run test               # 32 unit tests: FSRS wrapper, duels (in-memory cache), admin session, cache. No DB needed.
bun run test:integration   # DB tests; skipped without DATABASE_URL (use docker compose or any Postgres + `bun run migrate`)
bunx tsc --noEmit && bunx eslint

cd ../mobile
bunx tsc --noEmit && bunx vitest run
```

CI (`.github/workflows/ci.yml`) runs web tsc + eslint + unit tests, web integration tests against a Postgres service, and mobile tsc + vitest.

## Deploying

The Vercel project is not guaranteed to be Git-connected; after merging run `vercel deploy --prod` from `web/`. Set `DATABASE_URL` (and optionally `VALKEY_URL`, `ADMIN_SECRET`, `ADMIN_JWT_SECRET`) as described in `web/.env.example`.

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
