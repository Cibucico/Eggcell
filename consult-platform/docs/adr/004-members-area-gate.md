# ADR-004: Members area gated in the proxy, behind login and admin approval
Date: 2026-12-16 · Status: Accepted

## Context
The client asked that the public site show only About Us, Vision and Mission,
Why We Exist and Log in. Everything else (Business Resources, meeting room,
investors, chat, booking, contact) is for members whom an admin has approved,
and the public side must not even mention it.

## Decision
- Feature switch `membersArea` and a list `MEMBER_PATHS` in
  `src/config/brand.ts`.
- `src/proxy.ts` runs before any page: no session → `/login?next=...`;
  signed in but not approved (and not staff) → `/dashboard?locked=1`.
- Menus, footer and sitemap show only public links to visitors; the chat
  widget is only rendered for approved members.
- We gate in the proxy, not in layouts, because Next.js renders layouts and
  pages in parallel, so a layout check can still leak the page.

## Consequences
- New member pages must be added to `MEMBER_PATHS`, or they will be public.
- Approval is a manual admin step (Admin → Users → Approve).
- The e2e suite checks that every member path redirects visitors and that the
  public pages never mention the meeting room.
