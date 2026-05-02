# Browser Operation Guidelines

Complete this connection setup before any browser-based data collection or product search.

---

## Required Browser Tool

All web operations must use `agent-browser` connected to the user's Chrome. If command syntax is unclear, run:

```bash
agent-browser --help
```

Do not guess unsupported commands. Some installed versions support `agent-browser skills get agent-browser`; some do not. If it fails, rely on `agent-browser --help`.

Use the user's own headed regular Google Chrome session, not Chrome for Testing and not a new automation-only browser profile. Do not use built-in browser tools, Playwright, Puppeteer, OpenClaw browser APIs, or direct CDP commands outside `agent-browser`.

All browser control commands must connect to the user's already-open Chrome with auto-connect:

```bash
agent-browser --auto-connect <command>
```

---

## Chrome Ownership and Profile Policy

The user owns the browser session. The user must open their normal Google Chrome themselves, using the same profile they normally use for the authorized platforms. Do not launch Chrome for the user from the command line as the default path; a command-line-launched browser may fail to attach to the trusted default profile or may force a different data directory.

Do not create, edit, or rely on `~/.agent-browser/config.json` `profile` settings for this skill. Do not launch a dedicated profile such as `user-preference-profiler`. A new profile lacks the user's normal cookies, device trust, extensions, and browsing reputation, which can cause login challenges, CAPTCHA, QR-code loops, or platform risk-control blocks.

If Chrome is not open, ask the user to open their regular Chrome from their usual launcher and keep it available. Do not provide a `--remote-debugging-port` command as the normal instruction. Use a CDP port only as an explicit lower-trust fallback if the user asks for it and accepts that it may not preserve login trust.

---

## Connecting to the User's Browser

Before any browser task, try a read-only auto-connect command:

```bash
agent-browser --auto-connect snapshot -i
```

Treat a successful snapshot as proof that the connection works. Continue every browser operation with the same prefix:

```bash
agent-browser --auto-connect <command>
```

Examples:

```bash
agent-browser --auto-connect open https://example.com
agent-browser --auto-connect snapshot -i
```

If auto-connect does not work immediately:

1. Tell the user to approve any Chrome/agent-browser connection prompt if one appears
2. Wait 2-3 seconds and retry `agent-browser --auto-connect snapshot -i`
3. Retry a few times because the approval handshake can lag
4. If it still fails, ask the user to confirm that their normal Chrome is open and the connection prompt was approved
5. Do not launch a replacement profile unless the user explicitly requests it

Do not restart system services or switch to another browser automation stack.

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
