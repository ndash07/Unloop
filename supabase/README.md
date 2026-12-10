# Connect Unloop to your Supabase project

The dashboard uses Supabase Auth for email/password accounts, Postgres for saved subscriptions, public-policy inspections and file metadata, and a private Storage bucket for uploaded files and media. You can explore the labelled sample workspace before connecting a project.

## Set up the project

1. Create a Supabase project for Unloop and wait until provisioning finishes. [Supabase dashboard](https://supabase.com/dashboard)
2. In **SQL Editor**, open a new query. Paste the complete migration and select **Run** once. It creates the tables, indexes, ownership policies, private `unloop-evidence` bucket and the view of completed uploads. It expects a fresh project with these names available. [Workspace migration](./migrations/20261210000100_workspace.sql)
3. In **Authentication → Sign In / Providers**, enable **Email** and email/password signups. When **Confirm email** is enabled, each new user follows the confirmation email before signing in. Configure your Auth mail delivery for the addresses you intend to use. [Password authentication](https://supabase.com/docs/guides/auth/passwords) · [Sending Auth emails](https://supabase.com/docs/guides/auth/auth-smtp)
4. In **Authentication → URL Configuration**, use `http://127.0.0.1:5173` as the local **Site URL**. Add `http://127.0.0.1:5173/` to **Redirect URLs**. Use this same address in the browser. For a deployment, set the production Site URL and allow its exact HTTPS redirect address. [Redirect URL configuration](https://supabase.com/docs/guides/auth/redirect-urls)
5. Get the **Project URL** and the **publishable key** (`sb_publishable_…`) from the project's **Connect** dialog or **Settings → API Keys**. Keep the Data API enabled with the `public` schema exposed. [Finding the project keys](https://supabase.com/docs/guides/api/api-keys)
6. Copy `.env.example` to `.env.local` in the repository root. Enter the two public values, restart `npm run dev`, and open the configured Site URL. A deployment needs these values when building the dashboard.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Only a publishable key belongs in this browser configuration. A secret key, service-role key or database password grants different privileges and must stay private. Supabase Auth supplies the session used for each user's private requests. The optional fictional FlowMusic cancellation fixture uses a separate local SQLite file; real workspace records belong in Supabase.

## Verify the connection

1. Create an account in the dashboard, complete email verification if enabled, then sign in. An account starts with an empty personal workspace.
2. Save a subscription with a next payment date and a different cancellation deadline. Reload and confirm both dates. Edit the entry, reload, and verify the change.
3. Upload a small PDF, image, text file, audio file or video, then open and download it from Files. Sign out and sign into a second account. Its workspace should show only that account's records. Return to the original account, remove the file and confirm it stays removed after reload.
4. Run a supported public policy inspection and save it. Confirm its timestamp and per-source live/reference labels survive a reload. A saved inspection describes public information about the provider.

## Data and file access

Row-level security enforces ownership against the authenticated user's UUID. An authenticated client can edit its subscription details and delete its saved records. Saved inspections and file descriptors are immutable. Authenticated access to each object requires the matching user folder and Storage owner. A signed URL works for 60 seconds from issuance and can be used by anyone who receives it during that period. [Storage access control](https://supabase.com/docs/guides/storage/security/access-control) · [Private files](https://supabase.com/docs/guides/storage/buckets/fundamentals)

Uploads accept PDF, PNG, JPEG, WebP, plain text, MP4, WebM and MP3 up to 20 MiB per file. The bucket enforces its MIME and size restrictions, and each object receives a UUID-based path. The original filename stays in the private Postgres row. If your project-wide Storage size limit is lower, that limit also applies.

The client reserves metadata before uploading. The Files view joins it to Storage's object metadata, so a disconnected tab cannot list an incomplete transfer as an uploaded file. The client checks ambiguous upload failures and clears failed reservations when possible. A tab closed mid-transfer can leave a metadata-only reservation. Deletion removes the object through the Storage API before clearing its metadata.
