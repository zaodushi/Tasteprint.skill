# Browser Connection Preflight

Read this before any browser-based collection, login precheck, or marketplace research.

Use `agent-browser --auto-connect` only after this preflight passes. Do not trust the `agent-browser` error text by itself: the same "No running Chrome instance found" message can mean Chrome is closed, the remote debugging setting is off, or Chrome is waiting for the user to approve control.

---

## Required Setup

The normal setup path is Chrome's built-in setting page, not a launch flag.

Ask the user to:

1. Open their regular Google Chrome profile.
2. Visit `chrome://inspect/#remote-debugging`.
3. Enable **Allow remote debugging for this browser instance**.
4. Confirm Chrome shows `Server running at: 127.0.0.1:9222`.

Do not ask the user to launch Chrome with `--remote-debugging-port` as the normal path. A command-line-launched browser may use a different profile and lose the user's login trust.

---

## Preflight Command

Try a read-only command first:

```bash
agent-browser --auto-connect snapshot -i
```

If it succeeds, the browser connection is ready. Continue all browser commands with:

```bash
agent-browser --auto-connect <command>
```

If it fails, run the diagnostic checks below before telling the user what to do.

---

## Diagnostic Checks

Use these checks only to classify the local connection state. Do not use `curl`, direct CDP, Playwright, Puppeteer, or browser-internal endpoints to control pages or collect profile data.

### 1. Check Whether Chrome Is Running

```bash
pgrep -x "Google Chrome" >/dev/null
```

- No Chrome process: ask the user to open their regular Chrome profile, then retry the read-only `agent-browser --auto-connect snapshot -i`.
- Chrome process exists: continue to the port check.

If `pgrep` is unavailable, use the local OS process tool if available, or ask the user to confirm that regular Chrome is open.

### 2. Check Whether the Remote Debugging Port Is Listening

```bash
lsof -nP -iTCP:9222 -sTCP:LISTEN
```

- No listener on `127.0.0.1:9222`: Chrome is open but the remote debugging setting is not active. Ask the user to visit `chrome://inspect/#remote-debugging`, enable **Allow remote debugging for this browser instance**, and confirm the `Server running at: 127.0.0.1:9222` line.
- Listener exists: continue to the DevTools endpoint check.

If `lsof` is unavailable, try the endpoint check directly.

### 3. Check Whether Chrome Has Exposed CDP after User Approval

```bash
curl -sS --max-time 2 -i http://127.0.0.1:9222/json/version
```

Interpret the result:

| Result | Meaning | Next action |
| --- | --- | --- |
| HTTP 200 with JSON containing `webSocketDebuggerUrl` | Chrome has exposed DevTools after approval | Retry `agent-browser --auto-connect snapshot -i` |
| HTTP 404 from port 9222 | Port is open, but Chrome has not exposed DevTools to the agent yet | Tell the user to click **Allow** on the Chrome remote debugging prompt, wait 2-3 seconds, then retry |
| Connection refused / timeout | Port is not available | Ask the user to enable the Chrome remote debugging setting page |

When the state is "port open but HTTP 404", do not say Chrome is closed. The likely issue is the pending Chrome permission prompt. Retry the read-only `agent-browser --auto-connect snapshot -i` up to three times with 2-3 seconds between attempts, because the approval handshake can lag.

---

## Permission Prompt Handling

Chrome may show a dialog similar to:

```text
Allow remote debugging?
An external app is requesting full control of this Chrome session.
```

The user must approve this prompt before `agent-browser --auto-connect` can control the existing session. If the user is slow to approve it:

1. Wait 2-3 seconds.
2. Retry `agent-browser --auto-connect snapshot -i`.
3. Repeat up to three attempts.
4. If it still fails, ask the user to confirm that they clicked **Allow** and that `chrome://inspect/#remote-debugging` still shows `127.0.0.1:9222`.

Do not switch to another browser automation stack, launch Chrome for Testing, create a fresh profile, or use direct CDP commands as a workaround.
