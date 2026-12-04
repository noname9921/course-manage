# Course Management

React, TypeScript, and Vite frontend. Homework assignments and schedule events are read from Supabase; the site remains a static frontend and can be hosted on GitHub Pages.

## Supabase setup

1. Create a Supabase project.
2. Run the latest [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor. It creates the tables and row-level security policies for homework, schedule events, material links, and curriculum overrides.
3. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the project's API settings.
4. Start the frontend with `npm install` and `npm run dev`.
5. In Supabase Authentication, create an admin user and set its protected **App Metadata** to `{"role":"admin"}`. Then sign in at `/admin`. The user must sign out and back in after changing the role so the JWT includes the claim.

The admin panel supports:

- Editing unit and lesson content, adding/removing lessons and sections, and editing section fields.
- Creating and editing homework assignments and schedule events.
- Adding and managing links to course materials.

The public/anon key is intended to be used in a browser and is not an admin credential. Row-level security lets anyone read published homework, schedule, materials, and curriculum rows, while inserts, updates, and deletes through the API require an authenticated user whose protected `app_metadata.role` is `admin`. The Supabase dashboard can also be used to manage records manually. Do not put a service-role key or other secret in a `VITE_` variable or in frontend code.

Curriculum changes are stored as Supabase overrides, leaving the bundled JSON as the fallback. Material entries are links; this setup does not upload files to Storage.

The previously suggested shared password is not used: embedding a shared password in a static site would expose it to every visitor. For GitHub Pages builds, provide the Supabase URL and public anon/publishable key as build-time repository variables. No Supabase secret is needed by the hosted frontend.

The Vite build uses the repository name from GitHub Actions to set the Pages base path. The included `public/404.html` restores client-side routes such as `/homework` and `/unit/unit_1` when opened directly or refreshed.

## GitHub Pages deployment

The workflow in [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) deploys on pushes to `main` or can be run manually:

1. In GitHub, open **Settings → Pages** and choose **GitHub Actions** as the build and deployment source.
2. Under **Settings → Secrets and variables → Actions → Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Push to `main`, or run **Actions → Deploy to GitHub Pages → Run workflow**.
