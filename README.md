# UP FSDA Pharmacy Compliance

Multi-tenant websites for pharmacies under UP FSDA circular **FSDA/OC/2026-27/3208**, built by Websyntics Solution
(`websyntics@gmail.com`). One Cloudflare Worker serves every pharmacy.

- **Public page** (no login), Hindi and English: drug licence and premises, registered pharmacist with photo and duty
  hours, medicine stock with its last update date. Hospital pharmacies also show generic names, MRP, PTR and PTC.
- **Pharmacy portal** (`/admin`): profile and photo, stock, Excel/CSV import from Marg, Vyapar or Busy, one-tap
  "no change" confirmation, A4/A5 QR poster.
- **Super admin** (`/superadmin`): onboarding with temporary passwords, pause and resume, login resets, custom domains.

It is not a government website and does not certify that a pharmacy complies.

**Stack:** Next.js 16 on Cloudflare Workers ([OpenNext](https://opennext.js.org/cloudflare)), D1 database,
R2 for photos, Workers rate limiting. Needs Node.js 22.12 or newer.

## Run locally

```bash
npm ci
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run db:seed:local    # demo pharmacies; prints the demo logins
npm run preview          # builds and serves the Worker on http://localhost:8787
```

`npm run dev` gives faster reloads while working on the UI, with the same local database.

## Tests

```bash
npm run typecheck && npm run lint && npm test

npm run preview          # terminal 1, with seeded data
npm run test:e2e         # terminal 2: auth, permissions, stock import, uploads and more over HTTP
```

## Deploy

No domain is needed. The app runs on the free address Cloudflare gives every Worker; domains can be added whenever they
are wanted.

1. `npx wrangler login`
2. `wrangler.toml` already names the existing database. On a new account, run `npx wrangler d1 create up-fsda-db`
   (paste the `database_id`) and `npx wrangler r2 bucket create up-fsda-images`.
3. `npm run db:migrate`
4. `npm run deploy` prints the address: `https://up-fsda-pharmacy.<your-account>.workers.dev`
5. `npm run create-admin -- --remote --email you@example.com`, then sign in at `/superadmin/login` with the printed
   temporary password.

| | Public page address | When |
| --- | --- | --- |
| Free | `up-fsda-pharmacy.<your-account>.workers.dev/tenant/<name>` | Always works |
| A pharmacy's own domain | `rx.cityhospital.com` or `cityhospital.com` | One client wants their own address |
| Platform domain | `<name>.example.com` | You want short addresses for every pharmacy |

QR posters printed with the free address keep working after a domain is added. They stop working if you change the
Worker's name, the account's workers.dev subdomain or the pharmacy's subdomain, or turn off `workers_dev`.

### Add a pharmacy's own domain

1. Super admin → Custom domains: choose the pharmacy and enter the domain.
2. The domain must be in your Cloudflare account (its Free plan is enough): **Domains → Onboard a domain**, then set the
   nameservers it shows at the registrar.
3. **Workers & Pages → up-fsda-pharmacy → Settings → Domains & Routes → Add → Custom Domain**: enter the same domain.
   Cloudflare adds the DNS record and HTTPS.

No deploy is needed. To undo it, remove the domain in both places; the pharmacy returns to its previous address.

### Add a platform domain

Use a domain dedicated to this app: the `*/*` route sends every request for that domain to the Worker.

1. In `wrangler.toml`, set `APP_DOMAIN = "example.com"` (your domain) and uncomment `routes` with the same `zone_name`.
   Leave `workers_dev = true`.
2. In Cloudflare DNS add two **proxied** records: `AAAA @ 100::` and `AAAA * 100::`.
3. `npm run deploy`

Every pharmacy is then also at `https://<name>.example.com`, and new QR posters use that address. To undo it, empty
`APP_DOMAIN`, comment out `routes`, deploy, and delete the route in Cloudflare; posters printed with `example.com` stop
working.

### Client domains that stay outside your Cloudflare account (Cloudflare for SaaS)

Needs a platform domain. Once per account:

1. DNS: add a proxied `AAAA cname 100::` record.
2. **SSL/TLS → Custom Hostnames**: enable it and set the fallback origin to `cname.example.com`.
3. **Workers Routes**: add the route `*/.well-known/*` with Worker **None**. Without it, certificate checks reach the
   app and custom domains never get HTTPS.

For each client: attach the domain under Super admin → Custom domains, ask them to add
`rx.theirdomain.com CNAME cname.example.com`, then add it under Custom Hostnames. Bare domains such as
`theirdomain.com` do not work this way. 100 custom hostnames are included free.

## Upgrading from the previous version

- The previous code kept its `JWT_SECRET` in this public repository. Treat it as leaked and never reuse it
  (nothing here uses it).
- Once the Worker is live, delete the old Cloudflare Pages project and the unused `EDGE_CACHE` KV namespace.
- Back up first: `npx wrangler d1 export up-fsda-db --remote --output=backup.sql`
- `npm run db:migrate` keeps your data and: merges duplicate medicine rows, normalises phone numbers and emails
  (a newer account that duplicates an older one loses that login), allows several licence forms per pharmacy, and makes
  every account choose a new password at next sign-in.
- Owners who cannot sign in: Super admin → Pharmacies → key icon.

## Plans and limits

| Limit (Free plan) | What it means here |
| --- | --- |
| Workers: 10 ms CPU per request | Checking a password alone takes about 20 ms, so sign-ins can fail with error 1102. **Use Workers Paid ($5/month) in production.** |
| D1: 100,000 rows written per day | An import writes about 2 rows per medicine (3 when new): roughly 30,000–50,000 medicines a day across all pharmacies. |
| D1: 5 million rows read per day, 500 MB per database | Enough to start. |
| R2: 10 GB | Photos are resized in the browser before upload. |

On the Free plan, watch `npx wrangler tail` for `exceededCpu`.

## Operations

- **Lost super admin access:** run `create-admin` again with the same email; it resets the password.
- **Forgotten owner password:** Super admin → Pharmacies → key icon. They are signed out everywhere.
- **Restore data:** D1 Time Travel keeps 7 days (30 on Paid): `npx wrangler d1 time-travel --help`.
- **Security:** sessions are HttpOnly cookies (7 days for owners, 12 hours for super admin); five wrong passwords lock
  an account for 15 minutes; sign-in and public APIs are rate limited. Never commit `.dev.vars`.
- Review the wording of `/privacy` and `/terms` before launch.

## Layout

```
app/          pages and API routes (app/api)
components/   UI
lib/          shared rules (validation, dates, Excel); lib/server = database and sessions
migrations/   D1 schema
scripts/      create-admin, local demo data
tests/        unit tests and the end-to-end check
middleware.ts subdomain / custom-domain routing and security headers
```
