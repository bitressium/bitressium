# bitressium.com

The Bitressium company website. Static pages built with Astro, and one small Cloudflare Worker that emails briefs.

## Run it

Needs Node 22.23.4 or newer (see `.nvmrc`).

```bash
npm install
cp .dev.vars.example .dev.vars
npm run dev       # pages only, with live reload
npm run preview   # the built site plus the Worker, so the brief can be sent. Emails are saved locally, not delivered.
```

| Command | What it does |
| --- | --- |
| `npm test` | Tests for the Worker that receives briefs |
| `npm run check` / `npm run lint` | Types and code style |
| `npm run launch-check` | Fails if the built site has missing details, broken links or placeholders |
| `npm run deploy` | Runs all of the above, then deploys |

## Where things are

| To change | Edit |
| --- | --- |
| Email, phone, founder, Turnstile site key | `src/site.ts` |
| Work shown on the site | `src/content/work/*.md`. `published: false` keeps an entry off the site, and anything under `pending` blocks launch |
| Made-up data for screenshots | `demo/`, one folder per product |
| The brief's questions and rules | `src/brief.ts` |
| How briefs are received and emailed | `worker/index.ts` |
| The share image | `brand/share.html`, rendered to `public/share.png` at 1200×630 |

A null value in `src/site.ts` shows a "Still needed" box on the site and stops a deploy.

## First deploy

1. In Cloudflare, turn on Email Routing for bitressium.com, forward `hello@` to your inbox, and verify that inbox.
2. Create a Turnstile widget for bitressium.com. Put its site key in `src/site.ts`.
3. Run `npx wrangler login`, then `npx wrangler secret put TURNSTILE_SECRET` and `npx wrangler secret put BRIEF_INBOX` (the verified inbox).
4. Run `npm run deploy`, then send a real brief from the live site and reply to it.

This repository is public. Never commit the inbox address or the Turnstile secret.
