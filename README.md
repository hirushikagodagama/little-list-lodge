# TaskNest

Minimal frontend-only task app, using TanStack Router, shadcn UI, and `@supabase/supabase-js`. No Lovable Cloud, server functions, migrations, or other backend integrations are provisioned by this app.

## External connection setup

Supply these public frontend environment variables in your development environment and hosting configuration:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

Never supply a service-role or secret key. With no connection configured, `/` redirects to `/login`, which shows a connection-unavailable state rather than making failing requests.

The external project must already have email/password authentication enabled and a `public.tasks` table with `id uuid` (primary key, UUID default), `user_id uuid`, `title text`, `done boolean` (default false), and `created_at timestamptz` (default now()). Enable row-level security with SELECT, INSERT, UPDATE, and DELETE policies restricting access to `auth.uid() = user_id`, including INSERT/UPDATE checks, and the appropriate authenticated table grants. Browser-side user filters are not a security boundary.

Allow your app's origin in the external authentication redirect URLs. Sign-up returns to that origin after email confirmation; until then, the app shows a check-your-email message. No additional profile table is used. This project does not change authentication settings or create database tables.

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
