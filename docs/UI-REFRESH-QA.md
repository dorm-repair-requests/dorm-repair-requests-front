# DormFix UI refresh — QA report

## Changes
- Refined shared UI tokens and styles for a more compact, consistent interface.
- Standardized headings, buttons, form controls, cards, tables, navigation, and responsive spacing.
- Reworked the language switcher to show the active language flag (UK for English, Cambodia for Khmer), with an accessible button label and tooltip.
- Improved language-switcher mounting so it also works with language controls placed outside a dedicated host container.
- Added reduced-motion handling.

## Automated checks
- JavaScript syntax: PASS (45 files checked with Node.js `--check`).
- CSS parsing: PASS (22 stylesheets; no parser errors).
- Local HTML asset references: PASS (31 HTML files; no missing local `href`/`src` targets).

## Test limitation
- A full live browser interaction test was not completed in this environment. The project still needs a quick manual check in the deployed app for language switching, responsive layouts, and authenticated pages backed by the API.
