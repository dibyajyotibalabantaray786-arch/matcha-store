# Matcha Grove

A demo storefront for a matcha brand in India: a menu priced in rupees, a cart, guest checkout, customer accounts, and an admin page for stock and orders. **It takes no real payments.**

## Built with

- React, TypeScript and Vite (a single-page app)
- Supabase for the database, sign-in and access rules
- Netlify for hosting (`netlify.toml` holds the build, page routing and headers)

## Run it locally

```sh
npm install
cp .env.example .env.local
npm run dev          # http://localhost:5173
```

Products do not load without `.env.local`.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests |
| `npm run typecheck` | Checks types |
| `npm run build` | Checks types and builds into `dist/` |

## Environment variables

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase publishable key |

Both are public browser values. For deploys they are set in `netlify.toml`. Never put a service-role or secret key in a `VITE_` variable: it would be visible to every visitor.

## Set up Supabase

The current project already has the tables and the four products, so **do not run these files on it again**.

For a new Supabase project, open its SQL Editor and run each file in `supabase/migrations/` in filename order:

1. `..._store_tables.sql`
2. `..._store_functions.sql`
3. `..._seed_products.sql`
4. `..._store_permissions.sql`

Then update the two variables above in `netlify.toml` and `.env.local`.

In Supabase's Authentication URL settings, set the Site URL to `https://matcha-store-u0hn.netlify.app` and allow `http://localhost:5173` as a redirect, so that email links return to the store.

No Supabase edge function is needed. Orders go through the `place_order` database function.

## Make yourself an admin

1. Create an account at `/account` and confirm your email if asked.
2. In the Supabase SQL Editor, run this with your own email:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```

3. Sign in and open `/admin`.

To remove access, run it again with `'customer'`. Customers cannot change their own role from the website.

## Deploy

Netlify runs `npm run build` and publishes `dist` using `netlify.toml`. The site is currently private: visitors need a Netlify login with access to the team.

## Before taking real orders

`src/config.ts` has `demoMode` (the demo notices) and `supportEmail` (blank for now). Turn off `demoMode` only when you can fulfil orders.

## Adding Razorpay

Razorpay appears at checkout as "coming later" and is switched off. To make it work:

1. Open a Razorpay account and complete its verification.
2. Add a server function that creates the Razorpay order, taking the amount from the database and never from the browser. Keep the secret key in a server-only variable.
3. Verify the payment signature on the server, and handle Razorpay webhooks.
4. Add a migration so the database accepts `razorpay` and records payment status.
5. Set `available: true` in `src/lib/payments.ts`.

## Roadmap

- Test a full order, sign-up and the admin page with real accounts
- Razorpay payments
- Order confirmation emails
- Delivery charges, returns and privacy pages, and food-business compliance details
- Your own product photography and domain

Automatic deployment test - December 2026
