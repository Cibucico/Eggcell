# iNkqubo Consultancy platform

The website and members area for **iNkqubo Consultancy**, a platform that
connects, equips and empowers women in business across South Africa.
Sibrix built and maintains it.

- **Live site:** https://eggcell.vercel.app (inkqubo-consultancy.vercel.app also works)
- **Code:** everything is in [`consult-platform/`](consult-platform/)
- **Why it is built this way:** [`consult-platform/docs/adr/`](consult-platform/docs/adr/)

## What the site does

**Public side (anyone can see it)**

- Home: the painting, About Us, Our Vision and Mission, Why We Exist, and the
  buttons to log in or become a member.
- About Us page, privacy policy and terms.
- Nothing else is public. The meeting room, Business Resources, chat and the
  other member pages are not mentioned on the public side.

**Members area (log in AND approved by an admin)**

| Page | What it is |
| --- | --- |
| Dashboard | The member's home, with tiles for everything below |
| Business Resources | Guides on Operations, Marketing and Finance |
| Meeting room | Built-in video meetings (8x8 JaaS), with no app to install |
| Investor opportunities | Investor information and enquiries |
| Book a consultation | Choose a date and time; the team confirms it |
| Contact us | A message to the team |
| Live chat | The pink chat bubble. Members just type; there is no form |

**Admin area (staff only)**

Users and approvals, enquiries, bookings, live chat inbox, Business Resources
and other website content, live sessions, investors.

## How a new member gets in

1. They register (women-only membership; the form asks for gender and
   consent).
2. They can sign in straight away but see "your membership is being
   reviewed". Every member page sends them back to the dashboard.
3. An admin opens **Admin → Users** and clicks **Approve**.
4. Next time they load a page the members area opens.

## How it is put together

```
Browser ──► Vercel (Next.js app in consult-platform/)
              │  src/proxy.ts checks login + approval before any member page
              ├─► Supabase (Postgres database + sign-in)  – free plan
              └─► 8x8 JaaS (video meetings, signed tokens) – free plan
```

| Part | Service | Cost |
| --- | --- | --- |
| Hosting | Vercel (Hobby) | Free |
| Database and sign-in | Supabase project `qsawdywdlsrcfzyvzvyj` | Free |
| Video meetings | 8x8 Jitsi as a Service, Developer plan | Free |
| Keep-alive | Vercel cron calls `/api/keep-alive` daily so Supabase does not pause | Free |

Payments (PayFast) exist in the code but are **switched off** for iNkqubo.

## Settings (Vercel → inkqubo-consultancy → Settings → Environment Variables)

| Name | What it is |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Where the database is |
| `SUPABASE_SECRET_KEY` | Server-only database key (secret) |
| `NEXT_PUBLIC_SITE_URL` | The live address |
| `ID_HASH_SECRET` | Used to scramble ID numbers before saving (secret) |
| `CRON_SECRET` | Protects the keep-alive job (secret) |
| `JAAS_APP_ID`, `JAAS_API_KEY_ID`, `JAAS_PRIVATE_KEY` | Meeting room keys (secret) |
| `RESEND_API_KEY`, `EMAIL_FROM`, `NOTIFY_EMAIL` | Optional: send emails. Not set yet |

Never put these values in the code or in chat messages.

## Working on it

See [`consult-platform/README.md`](consult-platform/README.md) for running it
locally (no Docker needed), the test commands and where each file lives.

Pushing to `main` deploys to the live site automatically.

## Rolling out the December 2026 security hardening

The branch `hardening/security-db-deploy` adds a database migration. Before
(or right after) deploying it, in Supabase → SQL editor:

1. Run `consult-platform/supabase/migrations/20261219000001_members_only_hardening.sql`.
2. Switch members-only on for iNkqubo:
   ```sql
   insert into private.settings (key, value) values ('members_only', 'true')
   on conflict (key) do update set value = excluded.value;
   ```
3. After deploying, run `E2E_BASE_URL=https://eggcell.vercel.app npm run test:smoke`
   in `consult-platform/`.

## Still to do

- Replace the placeholder contact address (`hello@inkqubo.example`) with the
  client's real one.
- Replace the hero painting once the client sends a licensed image.
- Optional: an email service so forgot-password and booking emails are sent.
