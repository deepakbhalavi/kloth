# kloth — www.kloth.com

Minimal, modern clothing storefront for **kloth**, built with React, Vite, Tailwind CSS v4, React Router, and connected live to **Shopify Storefront API** + **Qikink**.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Live Shopify + Qikink Flow

- **Products:** Loaded live from `8d2bkw-92.myshopify.com` via [src/services/shopifyService.js](src/services/shopifyService.js).
  - Push products from **Qikink → Shopify**, set Status to **Active**, and publish to the **Buy Button / Headless** sales channel.
  - Set **Product Type** to `T-Shirts`, `Men`, or `Women` for category filtering.
- **Checkout & Fulfillment:** Clicking **Buy Now** or **Proceed to Checkout** creates a live Shopify checkout session (`cartCreate`) and redirects to Shopify Checkout. Confirmed/paid orders sync automatically to **Qikink** for printing & shipping.

## Deploy for Free (Vercel or Netlify)

SPA rewrites are already configured in [vercel.json](vercel.json) and [public/_redirects](public/_redirects):

1. Push this folder to a GitHub repository.
2. Import the repo in **Vercel** (`vercel.com`) or **Netlify** (`netlify.com`).
3. Build command: `npm run build` · Output directory: `dist`.
4. Connect your custom domain (e.g. `www.kloth.com`) in your host's Domain settings.
