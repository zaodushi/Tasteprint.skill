# Browser Operation Guidelines

Read `references/browser-connection.md` and complete the connection preflight before using this file.

---

## Required Browser Tool

All web operations must use `agent-browser` connected to the user's Chrome. If command syntax is unclear, run:

```bash
agent-browser skills get core --full
```

If that fails, rely on:

```bash
agent-browser --help
```

Do not guess unsupported commands.

Use the user's own headed regular Google Chrome session, not Chrome for Testing and not a new automation-only browser profile. Do not use built-in browser tools, Playwright, Puppeteer, other browser APIs, or direct CDP commands outside `agent-browser`.

All browser control commands must use auto-connect after preflight passes:

```bash
agent-browser --auto-connect <command>
```

If a command fails because the sandbox cannot access the `agent-browser` socket or files under `~/.agent-browser`, retry the same `agent-browser --auto-connect ...` command with the available approved/escalated execution path. Treat this as a local permission problem, not as evidence that the platform is inaccessible. Do not switch to Playwright, Puppeteer, direct CDP, or a fresh browser profile to work around it.

---

## Command and Ref Hygiene

`agent-browser` element refs are snapshot-scoped. A ref such as `@e42` is valid only for the page state that produced the most recent snapshot. Do not reuse refs after any open, click, reload, back/forward, tab switch, route change, or long wait. Re-fetch a fresh snapshot immediately before clicking or reading a specific element.

Always quote selector refs and URLs that contain shell metacharacters:

```bash
agent-browser --auto-connect click '@e42'
agent-browser --auto-connect open 'https://example.com/path?tab=fav'
```

This matters across shells: zsh can treat `?` as a glob, and PowerShell can interpret unquoted `@e42` as syntax rather than a selector string. Do not rely on unquoted refs or raw query-string URLs.

Avoid multi-command chains when debugging browser state. Run one browser action, wait if needed, then verify. Chained commands can hide which step failed.

---

## Action Verification

A successful command response only means the browser command was accepted. It does not prove the intended page transition or tab switch happened.

After every click, form submit, navigation, tab switch, or fallback action, verify using at least two of:

- Current URL
- Current page title
- A page-specific key text or landmark
- The selected tab / active navigation state
- A screenshot when the snapshot and expected state disagree

Prefer page-specific evidence over generic titles. Some sites keep stale titles after SPA navigation; for example a page can show footmark content while the title still says "Favorites".

When a click returns success but URL and page content do not change, treat it as a failed click. Retry once with a fresh ref or the recommended JavaScript click fallback. If the platform file lists a fallback URL for that exact page, use it only after the click path fails and then verify page content.

For pages with known stale titles, status evidence should include the URL plus visible main-content text or selected-tab text. Do not use the title alone as evidence.

---

## Extraction Boundaries and Privacy

Never collect by saving the whole page text as a record. Modern pages include hidden tabs, right-rail recommendations, ads, footers, support links, logistics messages, and unrelated recommendations. Extract only from the current page's main content region and the active visible container for the data type being collected.

When accessibility snapshots include hidden or off-screen nodes, use visual confirmation or DOM geometry:

- Check the active tab/selected class where available.
- Restrict extraction to visible cards or rows whose `getBoundingClientRect()` falls inside the main content area.
- Ignore background page content when a modal/detail view is open.
- Use a screenshot when the accessibility snapshot and visible page seem inconsistent.

Logs and progress updates should be privacy-light. Do not paste addresses, phone numbers, pickup codes, full order numbers, or full raw page dumps into user-facing updates. Raw local JSON files may preserve necessary source fields, but summaries should redact or omit PII.

Debug screenshots are allowed when they are needed to resolve a visibility or navigation ambiguity. Prefer storing them under `<skill-root>/.tasteprint/debug/` or a temporary directory, name them by platform and issue, and never treat them as raw profile records. If a screenshot may contain sensitive page content, mention only that it was used for verification; do not quote or display its sensitive contents in the final response.

---

## Collection Status

For every platform/data-type attempt, record a status rather than silently treating failures as empty data:

- `collected`: Records were extracted.
- `empty`: The signed-in page was reached and visibly contained no records.
- `partial`: Some records were extracted but scrolling, pagination, login refresh, or rendering failed before completion.
- `login_required`: The platform redirected to sign-in or showed a login prompt.
- `challenged`: CAPTCHA, QR login, 2FA, suspicious activity, or security verification appeared.
- `inaccessible`: The page could not be reached after the allowed retry.
- `unsupported`: The platform does not expose this data type on PC web in the current session.

Include short evidence for the status: URL, title, selected tab, or key visible text. This lets recommendation work distinguish "the user has none" from "the agent failed to collect it."

Write the status envelope as soon as each data-type attempt reaches a stable outcome. If a long scroll, pagination, or extraction step later times out, preserve already extracted records and downgrade the status to `partial` with a short reason in `evidence`. Do not wait until an entire platform is complete before writing status files.

For lazy-loaded grids and infinite feeds, keep each extraction pass bounded: read visible cards, scroll, wait briefly, read newly visible cards, and stop at the first end state, repeated no-new-card state, challenge, or 100-record cap. If a JavaScript extraction command runs long or the page keeps rendering without convergence, stop and write `partial` rather than blocking the whole profile build.

---

## Login Precheck

After the user confirms authorized platforms and before data collection, check whether each platform is logged in.

For each platform:

1. Open the platform homepage or a lightweight signed-in page in the connected Chrome session with `agent-browser --auto-connect open ...`
2. Look for signed-in indicators: username, avatar, account menu, accessible order/favorites pages, or other account-only content
3. If the platform is logged in, continue to collection
4. If not logged in, leave the login page open for the user and prompt: "Please log in to [platform] in the browser, or tell me to skip it."
5. After the user says they logged in, recheck once
6. If the user chooses skip or login still fails, record the reason and do not collect that platform

If one platform is waiting for the user to log in and there are still other authorized platforms to precheck, open each remaining platform in a new tab. Do not navigate away from, refresh, or reuse the tab containing the pending login page.

CAPTCHA, 2FA, QR-code login, and password entry are user actions. Keep the browser open and wait for the user; do not attempt to bypass them.

---

## Handling Page Access Failures

When a platform's page cannot be opened, try alternative navigation paths (e.g., navigate from homepage instead of direct URL; locate entry from the user's profile page).

Boundaries:

1. Maximum 1 retry per platform, using `agent-browser` only
2. If retry fails, skip and continue to the next platform
3. Report all inaccessible platforms in the final summary

---

## Prohibited Operations

Never permitted under any circumstances:

- Access IP addresses directly as a substitute for domain names
- Bypass security policies, CAPTCHAs, 2FA, or login protections
- Use Chrome DevTools Protocol / CDP directly instead of `agent-browser`
- Use browser automation tools other than `agent-browser`
- Create a new dedicated browser profile for collection without explicit user approval
- Launch Chrome for Testing or a separate automation browser when the user has provided a real Chrome session
- Restart system services

When normal access fails, skip the platform or ask the user to complete the required login/action in the browser.

---

## General Notes

- Prefer clicking page buttons for navigation; only use URL navigation when clicking is not possible
- If the page is loading slowly, wait 2–3 seconds before interacting
- If element clicking fails, use the interaction fallback recommended by the current `agent-browser` help or loaded instructions
- Re-fetch the page snapshot after each click or navigation to verify that the page actually changed
