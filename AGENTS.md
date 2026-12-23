# Matcha Grove: notes for contributors

React + TypeScript + Vite single-page app that talks directly to Supabase. There is no Netlify Function. See `README.md` for setup and the roadmap.

## Layout

- `src/main.tsx`: entry point and routes
- `src/pages/`: Home, Shop, Product, Checkout, Order, Account, Admin
- `src/components/`: site chrome, product card, whisk visual, shared UI (`ui.tsx`)
- `src/lib/`: cart, store state, validation, formatting, payments, Supabase client; tests in `lib.test.ts`
- `src/config.ts`: brand name, demo mode, support email
- `src/styles.css`: all styling
- `supabase/migrations/`: tables, functions, seed products, permissions

## Decisions to keep

- **Orders are created only by `public.place_order`.** Browser roles have no insert permission on `orders` or `order_items`. Do not add one.
- **Guests look up orders with `public.track_order`** (order number and phone); anonymous users cannot read order tables.
- **Admin access is `profiles.role = 'admin'`**, enforced by row-level security through `private.is_admin()`. The `/admin` screen check is only for display. Users can update only their name and phone.
- **Payment methods are limited in the database too** (`cod`, `demo`). Enabling Razorpay in the UI alone does nothing useful.
- Supabase values in `netlify.toml` are public. Never add a service-role key to the repo or a `VITE_` variable.

## Conventions

- Prices are whole rupees (`price_inr`), formatted with `src/lib/format.ts`.
- `Field` in `ui.tsx` wires up labels and errors. For a select or textarea, pass a function as its child and spread the props it receives.
- Migrations are already applied to the live Supabase project. Add a new file for changes; do not edit old ones.
- Product images live in `public/images`, with `-560` versions for small screens.
- The build fails on type errors, so run `npm run typecheck` and `npm test`.
