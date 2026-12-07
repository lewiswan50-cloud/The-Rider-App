# RuiruRide

A mobile-first boda booking experience for the Ruiru to Juja route.

## Run locally

1. Install Node.js 22.12 or newer.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local` and add the RuiruRide Supabase project URL and publishable key.
4. Start the site with `npm run dev`.

## Supabase

The sign-in and account creation screens use Supabase Auth email and password flows. Email confirmation is enabled on the hosted project. The browser only uses the project's publishable key; never add a service role key to the frontend.

Add the deployed Vercel URL to Supabase Auth's allowed redirect URLs so email confirmations return to the app.

The fare preview is a sample estimate for the Ruiru–Juja route. Confirm the fare with the rider before travelling. The schema migration is in `supabase/migrations`; `supabase/seed.sql` adds the two demo riders without duplicating matching records.

## Deploy

Deploy the repository with Vercel and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the Production, Preview, and Development environments. Apply schema updates with the Supabase CLI after linking the project, then run the demo seed only in a development environment.

