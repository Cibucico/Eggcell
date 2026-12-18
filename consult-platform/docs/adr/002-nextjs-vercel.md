# ADR-002: Next.js on Vercel
Date: 2026-11-15 · Status: Accepted

## Context
We need server-rendered pages (good for search and slow phones), server-side
code for forms and secrets, and hosting that costs nothing at this size.

## Decision
Next.js 16 (App Router, React 19, Tailwind 4) hosted on Vercel's free plan,
deployed automatically from `main` with `consult-platform/` as the root
directory. Forms use server actions. Pages that read the signed-in user are
streamed inside `<Suspense>` so the rest of the page can be cached.

## Consequences
- Push to `main` = live in about a minute; every push gets a preview URL.
- Next.js 16 differs from older versions (`proxy.ts` instead of
  `middleware.ts`, cache components). Read `node_modules/next/dist/docs/`
  before changing framework-level code (see `AGENTS.md`).
- Preview URLs are old snapshots: they do not pick up settings added later.
  Always test on the main address.
