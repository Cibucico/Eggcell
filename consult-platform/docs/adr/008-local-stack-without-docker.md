# ADR-008: Local test stack without Docker
Date: 2026-11-20 · Status: Accepted

## Context
The usual Supabase local setup needs Docker, which we do not use.

## Decision
`supabase/local/start.sh` runs a normal Postgres plus Supabase's open-source
Auth (GoTrue) and data API (PostgREST), installed through Nix. Emails are
written to `.local-supabase/mail`. The e2e browser suites
(`e2e/inkqubo.js`, `e2e/run.js`) run against this stack.

## Consequences
- Full sign-up, approval, chat and admin flows can be tested on any Linux
  machine without Docker.
- The script must be kept in step with the hosted Supabase versions.
