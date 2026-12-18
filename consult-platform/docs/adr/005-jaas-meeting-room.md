# ADR-005: Built-in meeting room on 8x8 JaaS instead of Teams links
Date: 2026-12-18 · Status: Accepted

## Context
Members need webinars and one-to-one consultations. Options: paste Teams or
Google Meet links into sessions, or embed our own room. The client should not
have to buy anything.

## Decision
Embed 8x8 "Jitsi as a Service" (JaaS, free Developer plan) in
`/meeting-room/...`. The server signs a short-lived RS256 token
(`src/lib/jaas.ts`) for each signed-in person; staff get moderator rights.
"Join unauthenticated" is switched off in JaaS, so only people our site
signed a token for can enter. Sessions can still carry an external Teams/Meet
link; the room page then shows "Join the meeting" instead.

## Consequences
- No app or extra account for members; works on phone and laptop.
- Keys live only in Vercel (`JAAS_APP_ID`, `JAAS_API_KEY_ID`,
  `JAAS_PRIVATE_KEY`). Without them the room shows "being set up".
- The free plan limits monthly active users (about 25); grow beyond that and
  JaaS becomes paid. Re-check before large webinars.
- Live check: `e2e/meeting-live.js` joins two people and confirms each sees
  the other.
