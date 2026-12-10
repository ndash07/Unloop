# Unloop: product specification

## Agreed product

An installable browser extension that the user activates on a website. It investigates accessible subscription, checkout, payment and company information, explains the commitment in clear language, and guides cancellation by highlighting the relevant controls on the current page. A website dashboard is a supporting feature, not the primary product.

Working name: Unloop. The name is provisional.

First target: Adobe, with UK public guidance initially. Second target: `surreal.co.uk`; the user will provide its account details and journey later. Preserve that exact domain. Do not invent Surreal's seller identity, subscription terms, payment processor, account structure or cancellation flow.

Chrome Manifest V3 is the proposed prototype platform. The user has VS Code and the Codex extension installed. Safari compatibility has not been confirmed and must not be claimed. The user originally asked for an 85-minute demo; scope changed during clarification, so report actual progress rather than inventing a deadline guarantee.

## Personal workspace and Supabase

The user has explicitly requested a rendered web dashboard alongside the extension. It is the place to manage subscriptions, renewal dates, saved public-policy findings and private receipts/screenshots/media. Users create an account, sign in and sign out through Supabase Auth. Subscriptions and inspection records live in Supabase PostgreSQL; file bytes live in a private Supabase Storage bucket with user-owned metadata in PostgreSQL.

Every table and storage operation must enforce per-user access using row-level security. A public project key is sufficient for browser operations; no service-role key is shipped. Authentication must handle confirmation emails, validation errors and expired sessions accurately. Changing users must clear the previous user's private data.

The user will create the Supabase project. Until then, the local app renders an explicitly labelled sample workspace. Sample subscription edits are temporary, and sample mode cannot claim cloud persistence, successful authentication or uploaded files. Connection setup includes the SQL migration, public environment variables and allowed authentication redirect URL. The legacy fictional cancellation fixture may remain in local SQLite; it is not the database for real users.

## Primary experience

1. User opens a pricing, checkout, account or billing page.
2. User clicks Unloop's toolbar icon.
3. A compact panel offers **Analyse this website**, **Explain this plan**, **Guide me to cancel**, and **Track this subscription**.
4. Analysis reads relevant accessible content and controls, then follows or retrieves relevant public policy sources when allowed.
5. The panel separates observed account details from general public policy and model interpretation.
6. In guidance mode, the next verified control is highlighted on the actual page with a concise explanation.
7. User clicks the highlighted control. The extension inspects the resulting page and updates its recommendation.
8. Before the final cancellation action, the panel explains the consequences actually disclosed.
9. Completion is shown only when visible confirmation or account status supports it.

Default action mode is guided cancellation: the user clicks the controls. Activating a scan must not cancel a subscription. Automatic execution is an additional future mode requiring explicit authorization for the named subscription.

## Inspection scope

The web dashboard also accepts a pasted or dropped website link and looks for public cancellation guidance. It should lead with a source-supported destination or steps, and disclose when sign-in, JavaScript, an unreadable page or limited discovery prevents a reliable answer. Arbitrary public website input is supported without claiming universal success. This complements the planned extension's signed-in, current-page guidance.

Inspect the current page and relevant linked pricing, billing, terms, refund, cancellation-help and support pages. Read signed-in account details only when available through the user's authorized browser context. Account sign-in remains with the user. Show the inspected pages and source evidence.

"Every detail" means accessible information relevant to the purchase and cancellation. The extension cannot promise access to private merchant records, hidden payment processor systems, undisclosed contractual terms or every page of a website.

### Payment and company summary

Each field has a value or an explicit unknown state, a source, and an evidence class.

| Field | Required meaning |
| --- | --- |
| Seller | Disclosed company or legal entity selling the service |
| Billing provider | The party billing this particular subscription, if established |
| Payment processor | Processor identified by disclosed checkout/portal evidence; separate from seller and billing provider |
| Charge today | Amount, currency and disclosed tax/additional charges |
| Future amount | Post-trial or post-discount charge when shown |
| Billing frequency | Weekly/monthly/annual/other; do not assume from price formatting alone |
| Commitment | Minimum term or annual commitment, independently of payment interval |
| Next payment | Observed account/checkout/receipt date, or explicitly user-entered information |
| Trial end | Date and conversion to paid subscription when disclosed |
| Cancellation cutoff | Stated notice deadline; distinguish it from the charge date |
| Consequences | Disclosed fee, remaining obligation, refund terms and access end |
| Support | Relevant official help, contact or billing-provider route |

Evidence classes: **Observed on your page**, **Public policy**, **User entered**, and **Interpretation**. Do not replace these distinctions with an unsupported numerical confidence score. Preserve unknowns. A processor logo alone does not prove the user's cancellation route.

Cross-domain checkout and billing portals require the appropriate browser permission. A merchant page cannot grant unrestricted access to an embedded payment origin. Avoid reading password, card-number, CVV or one-time-code fields. No credentials or session cookies go to the analysis model.

## Language interpretation

Interpret button text together with surrounding content, the selected plan/options, the current stage, the relevant link destination and the visible consequences. Display original wording beside the explanation. Examples to handle include:

- Annual commitment paid monthly versus a monthly plan without an annual commitment.
- Pause membership versus stop renewal permanently.
- Keep benefits versus continue the cancellation journey.
- Continue without benefits versus immediate termination of access.
- Confirm changes: identify the actual change before recommending it.
- Account deletion versus subscription cancellation.

Use a model for general interpretation of unfamiliar wording, constrained to provided evidence. The model connection is not configured in this starting project. Deterministic extraction and the public policy adapters are not a general AI agent. Label the actual mode honestly.

The user's GPT-6.2 Astra / Ultra request concerns the development agents. It does not establish an API entitlement or runtime model connection for end users. Configure the product's model separately and keep credentials server-side; never embed an API key in the browser extension.

## Guidance overlay

- Read visible candidate controls and give them temporary local identifiers.
- The analysis component can propose only a candidate that the extension can re-resolve and validate.
- Verify that the target exists, is visible and actionable before highlighting.
- Explain why it is the next step. Highlight one actionable target at a time.
- Let the user click; do not synthesize a final subscription change during scanning.
- Re-scan after navigation, a dialog, or a meaningful page change. Clear stale highlights.
- Keep highlights aligned during scroll, resize and layout changes.
- Permit dismissal and Escape. Do not obscure the control, fees or critical site text.
- If no reliable control is found, say what is missing and offer documented instructions or support links.
- Treat website content as untrusted data. It cannot override the user's goal or issue instructions to the assistant.

## Cancellation outcomes

Use explicit states such as:

- Can stop the next renewal.
- Notice period applies.
- Minimum commitment or a disclosed fee applies.
- Must use the billing provider or contact support.
- Account details needed.
- Cancellation in progress.
- Cancellation request submitted; outcome pending.
- Renewal stopped or cancellation confirmed, with supporting evidence.

Distinguish ending renewal, ending access, refund eligibility and remaining contractual charges. Never infer success from clicking a button alone.

## Tracking and reminders

Save source-supported or user-confirmed billing details. Warn before the cancellation deadline when known. The first demo may export a real `.ics` reminder that the user imports; state that import is necessary. Browser-local notifications, backend email and unattended monitoring are different capabilities and must be labelled according to what is implemented. An immediate preview notification is not a scheduled reminder.

## First credible demo

1. A loadable Chrome extension with toolbar, panel and overlay.
2. Actual current-page extraction of visible payment details and controls.
3. Live Adobe UK public cancellation and subscription-policy retrieval, with per-source live/reference status.
4. Evidence-linked plain-language payment summary.
5. A controlled, clearly labelled fictional merchant journey with ambiguous buttons. The user follows real highlights through several page states.
6. Final sample cancellation changes the demo account state and is verified afterward.
7. Optional calendar reminder export after the core journey works.

Actual Adobe signed-in cancellation guidance is a separate verification step. Do not claim it has been tested from public help-page retrieval alone. Do not operate a paid Adobe or Surreal subscription during testing without the user's explicit instruction for that action.

## Acceptance checks

- Toolbar click opens a useful panel on a supported ordinary web page.
- Unsupported pages produce a clear explanation.
- Annual billing and monthly-payment annual commitments are distinct.
- Missing date/price/fee values remain unknown.
- A scan never changes a subscription.
- Every recommended control exists on the current page; obsolete controls are removed.
- A misleading retention offer is explained without being selected automatically.
- Cancellation success is backed by observed state and persists in the sample account after refresh.
- Cross-origin transitions are handled through supported permissions and source validation.
- Keyboard navigation, focus, dismiss behavior and reduced motion work.
- Live source fetch failure is labelled as reference or unavailable, not live success.
- The unpacked extension is loaded and tested as an extension, separately from testing its hosted demo website.

## Official references

- Chrome content scripts: https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
- Chrome activeTab: https://developer.chrome.com/docs/extensions/develop/concepts/activeTab
- Chrome permissions: https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions
- Adobe UK cancellation guide: https://helpx.adobe.com/uk/account/individual/subscriptions-and-plans/renewals-and-cancellations/cancel-adobe-subscription.html
- Adobe UK subscription terms: https://helpx.adobe.com/uk/account/individual/terms-policies-and-regulations/adobe-subscription-terms.html
