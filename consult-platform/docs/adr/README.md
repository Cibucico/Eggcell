# Architecture decision records

An ADR is a short note that records one important decision: what we chose,
why, and what it costs us. When someone later asks "why is it done like
this?", the answer is here. Add a new numbered file for each new decision;
do not rewrite old ones. If a decision changes, write a new ADR and mark the
old one "Superseded by ADR-00X".

| # | Decision | Status |
| --- | --- | --- |
| [001](001-white-label-platform.md) | One white-label codebase, one brand preset per client | Accepted |
| [002](002-nextjs-vercel.md) | Next.js on Vercel | Accepted |
| [003](003-supabase-rls.md) | Supabase for database and sign-in, with row-level security | Accepted |
| [004](004-members-area-gate.md) | Members area gated in the proxy, behind login and admin approval | Accepted |
| [005](005-jaas-meeting-room.md) | Built-in meeting room on 8x8 JaaS instead of Teams links | Accepted |
| [006](006-form-free-polling-chat.md) | Form-free member chat that polls every 5 seconds | Accepted |
| [007](007-free-tier-no-payments.md) | Free services only; payments switched off | Accepted |
| [008](008-local-stack-without-docker.md) | Local test stack without Docker | Accepted |

Template for a new one:

```
# ADR-00X: Title
Date: YYYY-MM-DD · Status: Proposed | Accepted | Superseded by ADR-00Y

## Context      – the problem and the forces at play
## Decision     – what we chose
## Consequences – what gets easier, what gets harder, what we must watch
```
