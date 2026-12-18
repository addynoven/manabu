# ADR-0003: One shared SRS core and an append-only sync protocol

**Date**: 2026-12-18
**Status**: accepted
**Deciders**: project owner, M2 worker

## Context

Web ran a hand-tuned two-grade scheduler with invented weights; mobile ran a different stage scheduler. Lessons only created cards as a side effect of the cloud backup, guests had no review, and sync overwrote whole snapshots so offline reviews were lost and streaks could not reset.

## Decision

`packages/core` is a source-only TypeScript package (`@manabu/core`, zod and ts-fsrs only, no framework imports). It owns the shared types, the single ts-fsrs engine (default weights, learning steps 1m/10m, relearning 10m, no fuzz, four grades), daily limits, streak and goal maths, card creation for lessons, and the sync merge.

Every platform keeps its own local store (IndexedDB on web) with the same snapshot shape, for guests and signed-in users alike. Sync is `POST /api/v1/srs/sync`:
- review logs are append-only and keyed by a globally unique id, merged by set union;
- cards merge per card by last-write-wins on `updatedAt`; ties break deterministically (tombstone first, then canonical JSON), so the merge is commutative, associative and idempotent;
- deletions are tombstones;
- activity days (reviews and lessons) are a set union, and the streak is derived from them, so it can reset;
- guest progress merges into the account with the same function on sign-up.

Web and mobile depend on core without a root `package.json`: web uses a `file:` dependency, mobile a tsconfig path (Metro wiring lands with the mobile migration).

## Alternatives Considered

- **Server-side scheduling only**: breaks offline use and guests.
- **CRDT library**: more machinery than a set union plus per-card LWW needs.
- **Root bun workspace**: conflicts with the isolated-workspace rule that avoids Metro symlink failures.

## Consequences

- Concurrent reviews of one card on two devices keep only the later card state, but both reviews stay in the log.
- Server and clients run the same merge code, so they cannot drift.
- Mobile must migrate off its stage scheduler (M4).
