# ADR-001: One white-label codebase, one brand preset per client
Date: 2026-11-15 · Status: Accepted

## Context
Sibrix builds consultancy websites for several clients. Each needs much the
same things (public pages, sign-in, admin area, bookings, content) but its
own name, colours, copy and feature mix. Copying a project per client would
mean fixing every bug many times.

## Decision
One codebase (`consult-platform/`). Each client is a preset in
`src/config/presets/<brand>.ts` holding name, colours, copy and feature
switches (`payments`, `toolkit`, `meetingRoom`, `membersArea`, ...). The
deployment picks one with `NEXT_PUBLIC_BRAND`; iNkqubo is the default.

## Consequences
- A fix or feature reaches every client.
- Client text (for example iNkqubo's About Us) lives in the preset and must be
  kept word for word as the client supplied it.
- Pages must check feature switches, so new features need a switch and must
  not break brands that leave them off. The e2e suites cover two brands.
