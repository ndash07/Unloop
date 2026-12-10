# Unloop design direction

This is a project-specific application of UI/UX Pro Max and Anthropic Frontend Design. Sources, pinned revisions and the searches actually run are documented in `SKILLS.md`.

## Product character

A calm, precise utility for understanding a payment and taking the next step. The visual hierarchy should make evidence and consequences easy to read. The extension uses a compact panel and overlay; the explicitly requested web workspace uses a wider responsive layout for saved subscriptions, policy findings and private files. Keep both interfaces consistent.

## Panel structure

Use a single scrolling column designed for approximately 320–420 CSS pixels of width. Show the current provider and inspection state first. Then show the relevant payment facts and the current recommended action. Put detailed source links and longer policy passages in clearly labelled disclosures.

Keep any disclosed fee, remaining commitment or loss of access visible before the related decision. Do not hide that information in a tooltip. Missing evidence must be shown as unknown, without fabricated sample values in a real account view.

The primary action should describe its effect: **Analyse this page**, **Show Manage plan**, **Check this page again**, or **Open Adobe's cancellation guide**. Avoid an unexplained generic Continue button in Unloop's own UI. When the provider uses that word, quote it and explain its context.

## Visual system

Use one local sans-serif family such as the platform system font. Use tabular numerals for prices and dates. Body text starts at 16px with 1.5 line height. Regular field labels should remain at least 14px; only secondary metadata may be 13px. Use 4/8/12/16/24px spacing and 16px panel gutters. Let long names, URLs and source excerpts wrap.

Suggested semantic tokens:

| Token | Value |
| --- | --- |
| Surface | `#F8FAFC` |
| Primary text | `#14202D` |
| Secondary text | `#475569` |
| Primary action | `#1E40AF` with white text |
| Confirmed state | `#166534` |
| Caution | `#854D0E` |

The research pass checked these foreground/background pairs for contrast; recheck actual rendered combinations when adding surfaces. Always express state in text as well as color. Use a consistent SVG icon set, with accessible labels on icon-only controls. Avoid gradients, heavy blur, decorative charts, a large marketing hero, or a dashboard squeezed into a sidebar.

## Page highlight

Highlight one verified visible control using a two-tone outline that remains discernible over different merchant designs. Pair it with the instruction in the panel. Preserve the original control's click target and focus ring. Reposition on scrolling/resizing and clear the highlight if its target disappears or changes.

The overlay must be dismissible, respect reduced motion, and avoid obscuring fees, confirmation details or the target. Keep focus visible and predictable. An uncertain target should lead to an explanation or re-scan, not an arbitrary highlight.

## Evidence and outcomes

Use distinct text labels for account evidence, public policy, user-entered details and interpretation. Label each public source as live or reference according to its actual result. A sample account must remain recognisable as sample data throughout the flow.

Success requires provider evidence. Show the observed confirmation and an effective date when available. Show **Cancellation not verified** when there is no confirmation. Keep **Renewal stopped** separate from **Access ended** when the source supports that distinction.

## Interaction quality checks

- Keyboard access to all panel actions and disclosures.
- Clear focus before and after page navigation and overlay dismissal.
- One contextual polite status region for progress and results.
- Prefer around 44px action targets with comfortable separation as a usability choice.
- Test 320px, 360px and 420px panel widths, 200% zoom, long URLs and long provider names.
- Exercise duplicated button labels, missing controls, a back navigation, a tab switch, a billing-provider mismatch and an ambiguous final page.
- Separate web fixture testing from testing the unpacked extension's toolbar, side panel, service worker and cross-origin permissions.

## Why this differs from raw generated suggestions

The upstream design search first matched retail subscription boxes. A narrower personal-finance query produced a more relevant neutral utility direction. Some generated dashboard/table advice still did not fit a single-subscription panel, so the project uses a one-column guided flow. This is an intentional adaptation, not a claim that every database recommendation was applicable.
