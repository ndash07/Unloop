# Skills researched and applied

The user explicitly requested UI/UX Pro Max and other useful GitHub skills. The following original sources were fetched and read for this handoff. No personal skill installation was performed on the user's VS Code machine. These are provenance and usage instructions, not proof that a local skills catalog has installed them.

## UI/UX Pro Max

- Repository: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- Reviewed commit: `95b29e8302d486bb41278b3e0d3602637d7e059a`
- Skill: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/95b29e8302d486bb41278b3e0d3602637d7e059a/.claude/skills/ui-ux-pro-max/SKILL.md
- License: MIT, https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/95b29e8302d486bb41278b3e0d3602637d7e059a/LICENSE

The full skill was read, relevant web guidance was consulted, and the original Python search script was executed from a read-only reference checkout. The search uses bundled data and Python's standard library. The query contained generic design terms only.

The commands below were actually run from the upstream skill directory:

```sh
python3 -I -B scripts/search.py "subscription billing browser extension" --design-system --variance 2 --density 7 -f markdown
python3 -I -B scripts/search.py "personal finance billing sidebar" --design-system --variance 2 --density 7 -f markdown
python3 -I -B scripts/search.py "focus not obscured" --domain ux -n 1
python3 -I -B scripts/search.py "live badge status screen reader" --domain ux -n 1
python3 -I -B scripts/search.py "multi step progress" --domain ux -n 1
python3 -I -B scripts/search.py "long token wrapping" --domain ux -n 1
```

The first query returned a retail subscription-box match and was rejected as unsuitable. The second matched a personal-finance utility more closely. Project adaptations and accepted accessibility rules appear in `DESIGN.md`.

When using this skill in VS Code, retrieve its complete bundle so the referenced scripts, data and supporting markdown are available. Reading SKILL.md alone cannot run its database searches. Use the local Codex skill-installation workflow if installation is desired. Read instructions and inspect scripts before execution. Preserve the license when redistributing upstream files. This handoff does not include or register a fabricated partial skill.

## Anthropic Frontend Design

- Repository: https://github.com/anthropics/skills
- Reviewed commit: `c82f95bc9d46711013adb11f692bcd915f559ce0`
- Skill: https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design/SKILL.md
- License: Apache-2.0, https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design/LICENSE.txt

The complete skill was read. Applied principles: make the interface specific to its actual task, make typography and spacing deliberate, use actions named by their effects, and avoid decorative structures that distract from payment decisions. The user has already supplied the product brief; do not add another discovery approval gate merely because a general skill describes one.

## Anthropic Web Application Testing

- Skill: https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/webapp-testing/SKILL.md
- License: Apache-2.0, https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/webapp-testing/LICENSE.txt
- Discovery example reviewed: https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/webapp-testing/examples/element_discovery.py

Its instructions and discovery example were reviewed as guidance for local fixtures. Its helper scripts and browser tests were not executed during the skill research. Follow the active environment's supported browser-testing tools; a skill cannot override those constraints.

Use actual rendered controls and accessible names in fixture tests, inspect the page before acting, and check visible results. Also test the native extension separately: https://playwright.dev/docs/chrome-extensions and https://developer.chrome.com/docs/extensions/reference/api/sidePanel describe relevant browser capabilities. A generic web-page test is not evidence that an extension's toolbar and native side panel work.

## Scope of these skills

For the website-link finder update, the installed UI/UX Pro Max skill and its quick-reference guidance were read. The local query `loading progress status feedback --domain ux -n 2` returned relevant progress/submit feedback guidance. The pinned Anthropic frontend-design, webapp-testing and element-discovery sources above were read again. Applied changes keep steps and the destination visible, provide a cancellable lookup with an accessible status region, and retain source evidence and explicit failure states. This does not add a new skill installation.

These skills support design and quality checks. They do not configure the language model, provide API credentials, grant website permissions, establish a user's billing terms or make cancellation reliable without implementation and testing.
