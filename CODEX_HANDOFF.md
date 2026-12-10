# Paste this into Codex in VS Code

Continue this project from the supplied files. Read AGENTS.md, PRODUCT_SPEC.md, CURRENT_STATE.md, DESIGN.md, SKILLS.md and README.md first. Inspect the code to confirm what exists before assuming the status notes are complete.

I want Unloop to be an installable browser extension. On a website, I click its icon and it examines the accessible page, linked payment/cancellation terms and relevant company details. It explains the amount due, recurrence, trial, commitment, renewal date and cancellation consequences, with source evidence and unknowns clearly marked. It identifies the visible billing provider/payment processor without inventing private information.

Its main feature is guided cancellation: interpret vague wording in context, highlight the correct existing button or link, let me click it, re-read the new page and highlight the next step. Show the disclosed consequences before the final action and verify the final status. Scanning must never change a subscription. No real paid account should be cancelled just for testing.

Adobe is the first target. surreal.co.uk is next, but I will provide its details later. The extension uses a Chrome side panel and page overlay. I also explicitly want a rendered personal web dashboard/workspace, Supabase data storage, user authentication and file/media uploads. Preserve and improve the implemented dashboard alongside the extension.

I do not have a Supabase project yet and will create one. Keep .env.example and supabase/ setup instructions ready. Use Supabase Auth, per-user PostgreSQL records and private Storage with row-level security. Never put a secret/service-role key in the browser. Until connected, render clearly labelled sample data and never pretend sign-in or cloud uploads succeeded. Once configured, verify real sign-up, email confirmation, sign-in/out, persistence after reload, uploads and separation between two different users. The local SQLite sample fixture is not the user-data backend.

Use GPT-6.2 Astra with Ultra reasoning where available. Verify the actual model/settings and tell me if they are unavailable; this prompt does not itself change them. Research and apply the original UI/UX Pro Max skill plus the relevant complementary skills documented in SKILLS.md. Preserve their provenance. Do not claim they are installed unless they are.

Verify the rendered workspace and existing backend, then build and test the loadable extension and a clearly labelled sample cancellation journey. Retain the live Adobe public-policy lookup. Implement evidence-based extraction first and connect a model separately for unfamiliar-language interpretation; never embed API credentials in extension code or pretend deterministic matching is a general model.

Proceed with useful implementation choices. Tell me when I need to load or reload the unpacked extension in Chrome, and give exact steps. Report verified progress and real blockers. Keep Surreal-specific details pending until I provide them.
