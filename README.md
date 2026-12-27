Matcha Grove 🍵

A demo e-commerce storefront for a matcha brand in India.

Matcha Grove is a modern storefront concept featuring a product catalogue with INR pricing, a shopping cart, guest checkout, customer accounts, and an admin dashboard for managing inventory and orders.

«Demo project: This application does not process real payments. The storefront is currently private and requires Netlify team access.»

## Preview

![Matcha Grove Homepage](./homepage.png)

## Products Preview

![Matcha Grove Products](./products.png)


Features

- Product catalogue with prices in Indian rupees (INR)
- Shopping cart and guest checkout
- Customer registration and sign-in
- Admin dashboard for stock and order management
- Supabase database and access controls
- Netlify deployment configuration

Tech Stack

Technology| Purpose
React| User interface
TypeScript| Type safety
Vite| Development and build tooling
Supabase| Database, authentication and access rules
Netlify| Hosting and deployment

Run Locally

Prerequisites: Node.js and npm.

npm install
cp .env.example .env.local
npm run dev

Open "http://localhost:5173" in your browser.

Products will not load until the Supabase environment variables are configured.

Available Scripts

Command| Description
"npm test"| Runs unit tests
"npm run typecheck"| Checks TypeScript types
"npm run build"| Checks types and builds the app into "dist/"

Environment Variables

Configure these variables in your local ".env.local" file:

Variable| Description
"VITE_SUPABASE_URL"| Supabase project URL
"VITE_SUPABASE_ANON_KEY"| Supabase publishable key

These are public browser-side values. Never place a Supabase service-role key or another secret in a "VITE_" variable.

For production, configure the required values through Netlify's environment-variable settings rather than relying on committed credentials.

Supabase Setup

The existing project already contains the required tables and four seeded products. Do not rerun the migrations on the existing project.

To set up a new Supabase project:

1. Open the Supabase SQL Editor.
2. Run the migration files in "supabase/migrations/" in filename order:
   - "..._store_tables.sql"
   - "..._store_functions.sql"
   - "..._seed_products.sql"
   - "..._store_permissions.sql"
3. Configure the environment variables for your local and deployment environments.

In Supabase Authentication URL settings:

- Set the Site URL to "https://matcha-store-u0hn.netlify.app".
- Add "http://localhost:5173" as an allowed redirect URL.

No Supabase Edge Function is required. Orders are processed through the "place_order" database function.

Admin Access

1. Create an account at "/account".
2. Confirm your email if prompted.
3. In the Supabase SQL Editor, assign the admin role to your own account:

update public.profiles
set role = 'admin'
where id = (
  select id
  from auth.users
  where email = 'you@example.com'
);

4. Sign in and visit "/admin".

To change the account back to a customer role, run the same query with "'customer'" as the role value.

Security note: Only trusted project administrators should run role-management queries. Customers cannot change their own role through the website.

Deployment

The project is configured for Netlify.

- Build command: "npm run build"
- Publish directory: "dist"
- Configuration: "netlify.toml"

The current deployment is private. Visitors need an authorised Netlify login with access to the team.

Before Accepting Real Orders

The project is currently a demonstration storefront.

- "src/config.ts" contains "demoMode" and "supportEmail".
- "demoMode" controls the demo notices.
- "supportEmail" is currently blank.
- Turn off demo mode only when the business is ready to fulfil orders.

Future Payment Integration

Razorpay is currently disabled and appears as "coming later" at checkout.

The planned integration includes:

1. Complete Razorpay account setup and verification.
2. Create a server-side function to create payment orders using the amount calculated from the database.
3. Store the Razorpay secret key in a server-only environment variable.
4. Verify payment signatures on the server.
5. Handle Razorpay webhooks.
6. Add a database migration for Razorpay and payment-status records.
7. Enable the integration using "available: true" in "src/lib/payments.ts".

Roadmap

- [ ] Test the complete order flow with real test accounts.
- [ ] Test registration, sign-in and admin functionality.
- [ ] Integrate Razorpay payments.
- [ ] Add order confirmation emails.
- [ ] Add delivery charges, returns and privacy pages.
- [ ] Review applicable food-business compliance requirements.
- [ ] Add original product photography.
- [ ] Connect a custom domain.
- [ ] Set up automated deployment testing.

---

Status: Demo project · Payments disabled · Private deployment

Built as an AI-assisted web development project to explore e-commerce, authentication, database integration and deployment.
