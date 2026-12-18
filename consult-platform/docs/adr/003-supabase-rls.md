# ADR-003: Supabase for database and sign-in, with row-level security
Date: 2026-11-15 · Status: Accepted

## Context
We need user accounts, password reset and a relational database, for free,
without running our own server.

## Decision
Supabase (Postgres plus Auth), free plan. Every table has row-level security
(RLS) on, so the database itself decides who may read or write each row; the
browser only ever holds the publishable key. Admin-only work runs on the
server with the secret key, and the few `SECURITY DEFINER` functions check
the caller's role themselves. Schema changes are SQL files in
`supabase/migrations/`, with access-rule tests in `supabase/tests/`.

## Consequences
- A bug in a page cannot leak another member's data; the database refuses.
- Every new table needs RLS policies and a test, or nobody can use it.
- Free projects pause after a week without traffic, so a daily Vercel cron
  calls `/api/keep-alive` (protected by `CRON_SECRET`).
- Supabase's built-in email is heavily rate-limited; "Confirm email" is off
  and admin approval is the real gate (ADR-004).
