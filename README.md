# Trendy tees

Single-page storefront design + serverless store backend (products, orders, settings, image uploads).

## Pages

- `index.html` — storefront (dynamic products/settings from `/api/config` and `/api/products`)
- `admin.html` — product manager, orders, uploads, status
- `setup.html` — full site editor (design, contact, checkout, coupons, etc.)
- `about.html`, `services.html`, `privacy.html`, `terms.html`, `congrats.html` — info/confirmation pages
- `config.json`, `products.json`, `orders.json` — data files persisted via the API

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Local API calls run through Vite middleware (`vite.config.ts`) and store data in the local JSON files. There are no default admin or setup passwords; copy `.env.example` to `.env` and set `ADMIN_PASSWORD` and `SETUP_PASSWORD` before signing in.

## Deploying to Vercel

1. Import this repo in Vercel (framework preset: Other; `vercel.json` handles static output).
2. Add Environment Variables in **Project → Settings → Environment Variables**:

| Variable | Required | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | Yes | Fine-grained token with **Contents: Read & Write** on this repo |
| `GITHUB_REPO` | Optional | `owner/repo`; auto-detected from Vercel when omitted |
| `GITHUB_BRANCH` | Optional | Defaults to Vercel branch / `main` |
| `IMGBB_API_KEY` | Yes (for uploads) | Free key from https://api.imgbb.com |
| `ADMIN_PASSWORD` | Yes | Password for `admin.html` |
| `SETUP_PASSWORD` | Yes | Password for `setup.html` |
| `AUTH_SECRET` | Recommended | Random string used to sign session tokens |
| `STRIPE_SECRET_KEY` | Optional | Enables Stripe card checkout |

Secrets are only read server-side by `/api/*`. They are never returned to the browser or saved into `config.json`.

## API routes

- `POST /api/auth`
- `GET|PUT /api/config`
- `GET|PUT /api/products`
- `GET|POST|PUT|DELETE /api/orders`
- `POST /api/upload`
- `GET /api/status`
- `POST /api/create-checkout-session`
- `POST /api/verify-payment`
