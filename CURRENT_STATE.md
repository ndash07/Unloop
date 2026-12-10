# Current implementation state

Updated 10 December 2026 after the rendered-workspace and Supabase implementation.

## Website-link cancellation finder (10 December update)

- Inspect website now accepts pasted/dropped public HTTPS links beyond the three maintained provider adapters. It follows relevant same-site public help links, quotes cancellation passages, preserves one ordered sequence with its source and section heading, and opens a discovered guide or account destination in a new tab.
- Discovery is bounded to eight pages, three link levels and 24 seconds. It uses English wording and HTML structure, not a connected language model. It does not execute JavaScript, access signed-in pages or follow unrelated help domains. A URL being accepted is not a promise that cancellation guidance exists or can be read.
- DNS/socket pinning, public-address validation, manual redirect validation, body/time bounds, query removal and account/action-path exclusions protect the arbitrary-URL reader. Existing Adobe/Spotify/Netflix allowlists and separate live/reference source states remain intact.
- Unknown account amounts, commitment, payment dates, deadlines and fees remain unknown. No lookup changes a subscription. Stopping a lookup or leaving the inspector rejects stale responses.
- Live API checks retrieved both Adobe sources and discovered Dropbox's cancellation guide and ordered instructions starting at its homepage. These checks do not verify signed-in cancellation, account destination contents, or cloud saving. Automated checks cover discovery, source context, marketing/hidden-text rejection, failed retrieval, crawl bounds and unsafe URLs/DNS/redirects.
- Final verification: all 33 tests, TypeScript and ESLint passed. The live Dropbox flow was verified in Chrome, with responsive checks at 320, 360 and 420 CSS pixels. Browser testing caught and fixed a same-origin check involving Next's internal hostname. The production build passed using `npm run build -- --webpack`; default Turbopack was blocked by an environment worker-port restriction even when retried outside the sandbox. No extension or real subscription cancellation was tested.
- The local project config requests GPT-6.2 Astra / Ultra; the current development session's actual model could not be verified or changed. The global config differs, so configuration alone is not evidence of the active model.

## Implemented

- A rendered Next.js/React dashboard with Overview, Subscriptions, Inspect website, Files & evidence, and Account sections.
- A clearly labelled sample workspace containing three fictional subscriptions. Add, edit, search and remove work in this temporary sample session. Monthly equivalents are calculated separately for each currency. Next payment and cancellation deadline remain separate fields.
- Supabase browser-client integration for email/password sign-up, confirmation-email handling, sign-in, sign-out and session refresh. No Supabase project is connected yet; the user will create it.
- Authenticated subscription CRUD, saved public-policy inspections and private evidence-file operations. Account changes remount the private workspace; old asynchronous reads are ignored after unmount.
- SQL migration for owner-scoped PostgreSQL records and a private Storage bucket. A security-invoker view lists only uploaded objects backed by metadata. File links expire after 60 seconds. Supported files are PDF, PNG, JPEG, WebP, text, MP3, MP4 and WebM, up to 20 MiB.
- Local file previews work without uploading. Sign-in and cloud saving remain unavailable until configuration is supplied.
- Public policy lookup for Adobe, Spotify and Netflix, with per-source live or reviewed-reference status. Personal payment, commitment, fee, date and eligibility fields are not fabricated from public policies. These are reviewed adapters, not general language-model interpretation.
- A separate fictional FlowMusic cancellation API, using local SQLite. Explicit confirmation, origin checks, strong session cookies, concurrent idempotency and stored confirmation read-back are preserved. It never operates a real subscription.
- A portable local Next.js runtime, with no Cloudflare runtime/deployment step. Development telemetry is disabled by the local runner. The standard commands are `npm ci` and `npm run dev`.
- `.env.example`, the Supabase migration/setup guide, product/design specifications and the Codex handoff are included.

## Verified in this workspace

- Fresh npm dependency installation succeeded.
- All 19 focused tests passed. They cover policy retrieval boundaries, reference fallbacks, sample-session safety, SQLite persistence and simultaneous cancellation, calendar/amount validation, and upload type/size boundaries.
- TypeScript, ESLint and the production Next.js build passed.
- Actual browser rendering and navigation were checked. Adding a sample GBP 5.49 monthly plan changed the monthly equivalent from GBP 40.99 to GBP 46.48 and the active count from three to four.
- Adobe inspection retrieved both official UK sources live and displayed independent live labels on 10 December 2026. Public-policy account-specific fields stayed unknown.
- A disposable text receipt was selected and its contents rendered in the local preview, explicitly labelled unsaved.
- Account setup displayed its connection requirement and disabled sign-in without a configured project.
- The source SQL was applied to a temporary PostgreSQL/PGlite instance with simulated Supabase Auth and Storage metadata. Owner access, cross-user isolation, anonymous denial, immutable file metadata and object-backed visibility passed. This is not a hosted Supabase integration test.

## Still requires the user's Supabase project

Apply the migration, enter the project URL and publishable key in `.env.local`, configure the Auth redirect URL, and restart. Hosted sign-up/email delivery, authenticated reload persistence and actual binary Storage transfers must then be verified. The setup guide includes a two-account isolation walkthrough. Do not report cloud saving or live authentication as tested before that happens.

## Product features still ahead

- Loadable Chrome extension, toolbar/side panel, current-page extraction and on-page button highlighting.
- General interpretation of unfamiliar wording using a separately configured runtime model.
- Real Adobe signed-in cancellation guidance and confirmation checks.
- Surreal-specific inspection and cancellation flow; the user will supply details for `surreal.co.uk` later.
- Scheduled reminders, calendar export, unattended monitoring, email scanning and bank connections.

Upcoming dates in the dashboard are a display, not scheduled notifications. Editing tracking status or removing a record does not cancel a provider subscription. Actual cancellation requires provider evidence.

## Development model and skills

Delegated implementation agents used the user's requested GPT-6.2 Astra with Ultra reasoning. `.codex/config.toml` carries the requested defaults for local development, subject to the user's client support and account availability. It does not configure an end-user model API.

UI/UX Pro Max and the documented complementary frontend/testing skills informed the design. `SKILLS.md` records original pinned sources, licences and the guidance actually applied; it does not claim installation on the user's computer.
