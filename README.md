# Unloop

A subscription workspace with public-policy inspection, Supabase accounts, saved subscription records and private evidence files. The planned browser extension will inspect the page you are viewing and guide cancellation through highlighted controls.

Open this folder in VS Code. Use `CODEX_HANDOFF.md` to continue development with Codex. Read `CURRENT_STATE.md` for verified status and `PRODUCT_SPEC.md` for the full product.

## Run the dashboard

Use Node.js 24 LTS and npm. In the VS Code terminal, run:

```sh
npm ci
npm run dev
```

Open [Unloop locally](http://127.0.0.1:5173/). The dashboard works without environment variables in a clearly labelled sample mode. Sample subscription edits are temporary. Sign-in and cloud file storage require your Supabase project; no fake account or cloud-upload success is shown.

The app uses a local Next.js server; starting it does not deploy or upload source. You do not need a database migration to see the dashboard. Press **Ctrl+C** in the terminal to stop the development server.

## Connect your Supabase project

The user will create the project. This package does not contain a connected project or credentials.

1. Create a project in [Supabase](https://supabase.com/dashboard).
2. Follow `supabase/README.md` to apply the included SQL migration. It creates the workspace tables, owner-based access policies and private evidence bucket.
3. Copy `.env.example` to `.env.local` in this folder. Enter the project's URL and **publishable key**:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   ```

4. In Supabase Authentication URL Configuration, set the local site URL and allowed redirect URL to `http://127.0.0.1:5173/`. Add your production origin when you deploy. Use the exact origin you open in your browser.
5. Enable the email/password provider, restart `npm run dev`, and create an account through Unloop. If email confirmation is enabled, follow the confirmation email before signing in.

Do not use a secret or service-role key in these variables. The browser uses the user's Auth session and Supabase row-level security. No privileged key is needed for the workspace.

Supabase configuration is included at build time. If you change it after building, run `npm run build` again. A hosted deployment also needs these variables in its build environment and its URL in Supabase Auth settings.

## What is stored where

| Information | Destination |
| --- | --- |
| User identity and sessions | Supabase Auth |
| Saved subscriptions, payment dates and notes | Supabase PostgreSQL, scoped to the signed-in user |
| Saved public-policy inspections | Supabase PostgreSQL, scoped to the signed-in user |
| Receipts, screenshots and supported media | Private Supabase Storage, with per-user file metadata |
| Sample workspace changes | Temporary page state; not cloud data |
| Legacy fictional cancellation fixture | Local SQLite, separate from real user data |

Uploads have file-type and size limits. File access uses short-lived signed URLs. Database and Storage policies enforce ownership; client-side filtering alone is not the access-control boundary. See `supabase/README.md` for the exact schema, limits and verification steps.

## Inspect Adobe's public policies

Use **Inspect website** in the dashboard. Adobe retrieves its official UK cancellation guide and subscription terms independently. Spotify and Netflix have additional public-source mappings. Each source shows whether it was retrieved live or is a dated reference fallback.

Public policy cannot establish your personal plan, exact fee, renewal date or billing provider. Those fields stay unknown until account evidence or user-entered details are supplied. The current summaries are maintained adapter content; a general language-model interpretation service is not connected.

The endpoint is also available directly:

```sh
node -e "fetch('http://127.0.0.1:5173/api/inspect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:'Adobe'})}).then(r=>r.json()).then(console.log)"
```

## Optional sample cancellation API

This fixture is independent of the Supabase workspace. It creates its local SQLite table lazily on the first request; no migration command is required.

Open [the sample account JSON](http://127.0.0.1:5173/api/demo-account). It represents fictional FlowMusic. Explicitly confirmed cancellation is idempotent and reads back stored state. A reset restores the fixture. Its database lives under `.unloop-demo/accounts.sqlite`.

This endpoint does not cancel Adobe, Surreal or any paid subscription. A browser-based sample journey and native extension must be tested separately.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Render at `http://127.0.0.1:5173/` |
| `npm test` | Policy, sample-account and workspace validation checks |
| `npm run typecheck` | TypeScript checks |
| `npm run lint` | ESLint checks |
| `npm run build` | Build the Next.js app into `.next/` |
| `npm start` | Serve the built app locally at `http://127.0.0.1:5173/` |

## Source map

| Path | Contents |
| --- | --- |
| `app/page.tsx`, `components/`, `app/globals.css` | Rendered workspace and interface |
| `lib/supabase/` | Public project configuration and browser client |
| `lib/workspace.ts`, `lib/workspace-types.ts` | Authenticated data and file operations |
| `supabase/` | Migration, private storage policies and setup instructions |
| `app/api/inspect/route.ts`, `lib/policy.ts` | Allowlisted public-policy retrieval |
| `app/api/demo-account/route.ts`, `lib/demo-account.ts` | Isolated cancellation fixture |
| `lib/demo-store.ts` | Local SQLite fixture, separate from the user database |
| `tests/` | Focused checks |

## Next extension milestone

The Chrome Manifest V3 extension, current-page extraction and real on-page button highlighting are separate work ahead. The dashboard does not impersonate an installed extension. Start with Adobe. Keep `surreal.co.uk` pending until the user supplies its account/journey details. Verify cancellation status before reporting success; do not cancel real paid subscriptions for a demonstration.
