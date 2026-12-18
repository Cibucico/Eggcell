# ADR-007: Free services only; payments switched off
Date: 2026-12-16 · Status: Accepted

## Context
The project must cost nothing to run for now, and the client asked us to keep
to scope and not overwhelm her. The platform contains PayFast checkout for
other brands.

## Decision
Use only free plans (Vercel Hobby, Supabase Free, JaaS Developer). For
iNkqubo, `payments: false`: no prices, no checkout, consultations are booked
without a deposit. Email sending (Resend or Brevo) is optional and not set
up yet.

## Consequences
- Running cost is zero, but free-plan limits apply (Supabase pause and
  storage, JaaS user cap, Supabase's email rate limit).
- Turning on payments later is a preset switch plus PayFast keys, followed
  by a sandbox payment test.
