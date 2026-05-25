# Questionnaire and Platform Consent

Read this file before launching the questionnaire, creating platform consent, or doing the profile-collection login precheck.

## Files

- Cold-start questionnaire: `<skill-root>/openclaw/cold-start-questionnaire.json`
- Platform consent: `<skill-root>/openclaw/platform-consent.json`
- In-progress marker: `<skill-root>/openclaw/.questionnaire-in-progress.json`

The questionnaire asks the user to select authorized platforms and data range first, then asks cold-start preference questions.

## Consent Setup

1. Check both `cold-start-questionnaire.json` and `platform-consent.json`.
2. If both exist and are non-empty, use them. Do not launch the questionnaire again.
3. If either file is missing, check `.questionnaire-in-progress.json`.
4. If an in-progress marker exists, assume the user may already be filling it out. Do not start another questionnaire. Tell the user it is already open/in progress and ask them to notify you after completion; stop the current workflow.
5. Only when a required file is missing and no marker exists, launch the questionnaire once as a background/long-running process:

```bash
python <skill-root>/scripts/questionnaire.py
```

Wait only until the process prints `Questionnaire ready at ...` or the in-progress marker exists with a running `pid`. If the browser page does not open automatically, give the printed URL to the user.

Do not use `agent-browser` to open, navigate, or fill the questionnaire page. Do not kill the questionnaire process, keep polling for completion, or continue to browser collection in the same turn.

If launching seems slow or times out, do not re-run immediately. Re-check the questionnaire file, consent file, and in-progress marker first.

## Consent Config

Expected shape:

```json
{
  "authorized_platforms": ["taobao", "jd", "xiaohongshu"],
  "data_range_months": 12,
  "last_updated": "2026-01-01"
}
```

Supported platform ids: `taobao`, `jd`, `amazon`, `shopee`, `xiaohongshu`, `douyin`, `tiktok`, `bilibili`, `youtube`, `facebook`, `x`, `linkedin`, `chatgpt`.

Before collection, show the authorized platforms and data range from the consent file and ask the user to confirm. No re-confirmation is needed within the same session.

If the consent file is missing or empty, do not verbally ask the user to list platforms. Launch or resume the questionnaire.

## Login Precheck

Before collection, read `references/browser-guidelines.md` and connect with `agent-browser --auto-connect ...` to the user's existing regular Chrome session.

For each authorized platform:

1. Open the platform homepage or a lightweight signed-in page.
2. Look for signed-in indicators: username, avatar, account menu, accessible order/favorites pages, or other account-only content.
3. If logged in, continue to collection.
4. If not logged in, leave the login page open and ask the user to log in in the browser or skip that platform.
5. If other platforms still need login precheck, open them in new tabs. Do not navigate away from a pending login page.
6. After the user says they logged in, recheck once.
7. If the user chooses to skip or login still fails, record the platform as skipped/not logged in and do not collect it.

CAPTCHA, 2FA, QR-code login, password entry, OTP, and suspicious-activity checks are user actions. Do not bypass them.

## Self-Description

After authorization and before collection, ask if the user has preferences or self-descriptions to share. Record verbatim and give them priority when writing profiles.
