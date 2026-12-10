# Unloop development guide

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

## Hosting on Vercel

Import this repository into Vercel or run `npx vercel --prod` from the project folder after signing in. The checked-in configuration uses Next.js, Node.js 24 and the verified Webpack build. No environment variables are required for the sample workspace or public cancellation finder. The SQLite sample cancellation endpoint is explicitly disabled on Vercel because a serverless filesystem cannot provide its promised durable state. Supabase remains the intended hosted database and file storage.

When Supabase is ready, add the public environment variables below in Vercel and redeploy. Add the production origin to Supabase's allowed authentication redirect URLs.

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

## Find cancellation instructions from a website link

Open **Inspect website**, paste or drop a public HTTPS link, and select **Find cancellation steps**. Bare domains such as `dropbox.com` also work. The result shows source passages, any ordered instructions found, and a button to open the guide or an account link explicitly present on the source page. Opening a link does not cancel a subscription. Sign-in and confirmation remain on the provider's website.

After updating this checkout, run `npm ci` if dependencies are not installed, start `npm run dev`, and refresh `http://127.0.0.1:5173/#inspector`. A running development server normally picks up the changes. If the build environment blocks Turbopack's worker port, `npm run build -- --webpack` is a verified alternative production build command.

For unfamiliar sites, the finder reads up to eight public HTML pages, following relevant help, billing, cancellation and policy links within the site's domain and subdomains, to a maximum depth of three and a 24-second overall deadline. It uses English wording and HTML structure to discover and quote evidence; it is not a general AI interpreter or a full-site browser agent. It does not execute website JavaScript, read your browser session, follow unrelated help domains, or guarantee a result on every website. You can paste an external help centre's URL directly. Blocked, unreadable and inconclusive results offer an honest next step rather than fabricated instructions.

Only public HTTPS destinations are fetched. Local/private/reserved IP ranges, mixed public/private DNS answers, unsafe redirects, credential-bearing URLs and action endpoints are rejected. DNS checks are pinned to the connection; requests carry no user cookies. Query strings/fragments are removed, account links start discovery at the public homepage, and response size, redirects, time and simultaneous requests are bounded. The endpoint requires the Node.js runtime. A public deployment should add infrastructure-level rate limits; the in-process concurrency bound is not a distributed quota.

## Inspect Adobe's public policies

Use **Inspect website** in the dashboard. Adobe retrieves its official UK cancellation guide and subscription terms independently. Spotify and Netflix have additional public-source mappings. Each source shows whether it was retrieved live or is a dated reference fallback.

Public policy cannot establish your personal plan, exact fee, renewal date or billing provider. Those fields stay unknown until account evidence or user-entered details are supplied. Adobe, Spotify and Netflix retain their maintained adapters and per-source live/reference labels. Other sites use the bounded discovery described above. A general language-model interpretation service is not connected.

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
| `lib/website-inspection.ts`, `lib/cancellation-discovery.ts`, `lib/public-web.ts` | Provider routing, public cancellation discovery and safe HTTPS transport |
| `app/api/demo-account/route.ts`, `lib/demo-account.ts` | Isolated cancellation fixture |
| `lib/demo-store.ts` | Local SQLite fixture, separate from the user database |
| `tests/` | Focused checks |

## Next extension milestone

The Chrome Manifest V3 extension, current-page extraction and real on-page button highlighting are separate work ahead. The dashboard does not impersonate an installed extension. Start with Adobe. Keep `surreal.co.uk` pending until the user supplies its account/journey details. Verify cancellation status before reporting success; do not cancel real paid subscriptions for a demonstration.
