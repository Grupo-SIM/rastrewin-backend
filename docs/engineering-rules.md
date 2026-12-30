# Engineering rules

- **Stack:** NestJS 11, Prisma 5, PostgreSQL, Bun for installs and scripts (`bun@1.4.4`), Node 24 at runtime.
- **No migrations.** The container boot runs `prisma db push --skip-generate` (no `--accept-data-loss`) and then the idempotent `prisma/seed-admin.ts`. Before any deploy that changes `prisma/schema.prisma`, check that no column with data is removed or renamed: `db push` fails in that case and the API does not start.
- **Environment:** see `.env.example`. In production (Komodo stack in the `rastrewin` repository) the API needs `JWT_SECRET` (32+ chars), `SIMPAY_WEBHOOK_SECRET`, `WHATSAPP_WEBHOOK_SECRET`, `TRACK_WEBHOOK_URL`/`TRACK_WEBHOOK_SECRET`, SMTP and the three `SIMPAY_CHECKOUT_URL_*`. `ENABLE_TEST_TOOLS` stays off.
- **Client IP** for limits is the last `X-Forwarded-For` entry; valid only while the API is not behind Cloudflare and only trusted containers share the `proxy` network (`src/http/client-ip.ts`).
- **Admin list filters:** `paymentWhere` in `src/admin/admin.controller.ts` defines "paid" (status ACTIVE and not expired), "pending" and "expired"; `GET /admin/users` and `GET /admin/users/options` (`payment=paid`) share it, so the winner picker and the Clientes filter agree. `src/admin/client-filters.ts` holds the date filter (`from`/`to`, inclusive Brasília days over the date shown on the row: `paidAt`, else `createdAt`) and the affiliate filter (`affiliate`: `~todos`, `~sem` or a code, over `tracking.aff` of the sign-up). Each selector count applies every other selector, but not the search or "só quem ganhou".

# Continuous delivery

- `.github/workflows/ci.yml` (pull requests): `bun install --frozen-lockfile`, `prisma generate`, type-check and build; plus an informative dependency audit.
- `.github/workflows/cd.yml` (push to `main` and manual dispatch): builds the `Dockerfile` and publishes `ghcr.io/<owner>/rastrewin_backend` with tags `latest` and `sha-<short commit>` (use the sha tag to roll back). The compose file in the `rastrewin` repository pulls this image; deploying it (Komodo) stays outside the workflows.
- Run `docker build .` locally to validate Dockerfile changes.
