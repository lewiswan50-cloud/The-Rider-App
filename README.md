# RuiruRide

A mobile-first boda booking experience for the Ruiru to Juja route.

## Run locally

1. Install Node.js 22.12 or newer.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local` and add the RuiruRide Supabase project URL and publishable key.
4. Start the site with `npm run dev`.

## Supabase

The sign-in and account creation screens use Supabase Auth email and password flows. Guest ride booking does not require a session. The browser only uses the project's publishable key; never add a service role key to the frontend.

Add the deployed Vercel URL to Supabase Auth's allowed redirect URLs so email confirmations return to the app.

Apply both migrations in `supabase/migrations` before using guest booking. The guest flow can read available rider cards (without phone numbers) and insert requested bookings only. The default pilot route shows 5 km × KSh 50/km = KSh 250. Custom place distance is a straight-line estimate. The schema migration and `supabase/seed.sql` provide Kamau and Otis as demo riders.

Destination place suggestions are requested only after the user taps Search, not on each keystroke. They use the public Nominatim service through a small, cached Vercel endpoint. This app intentionally uses that service for the Ruiru–Juja ride flow; its operator should keep request volume moderate and comply with the [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/). OpenStreetMap attribution is shown with search results.

## Deploy

Deploy the repository with Vercel and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the Production, Preview, and Development environments. Apply schema updates with the Supabase CLI after linking the project, then run the demo seed only in a development environment.

