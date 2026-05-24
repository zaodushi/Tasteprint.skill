---
name: user-profiler-and-recommender
description: |
  Personalized product recommendation and user preference profiling. When the user
  asks you to recommend, find, or pick any product — a cup, a keyboard, a gift, a cat
  bed, anything — read this skill FIRST. It takes seconds to check if a user profile
  already exists; if it does, you can recommend immediately without any data collection.
  Only if no profile exists yet does the skill guide you through building one via
  browser-based data collection (which the user can choose to do or skip).
  Trigger on: "recommend me X", "help me pick X", "what X should I buy", "find me
  a good X", or any shopping/product advice request.
  Also trigger when the user wants to build or update their profile: "analyze my
  shopping habits", "generate a user profile".
  Also trigger when the user explicitly shares recommendation-relevant preference
  facts in conversation, such as "I like X", "I don't like Y", "I already own Z",
  "I bought Z", "avoid recommending Y", or "remember that I prefer X".
  This skill is lightweight to consult — just reading a file — so always check it for any product recommendation.
---

# User Profiler Skill

## Core Principles

1. **Profile is for the recommendation agent, not the user.** Never show profile content, analysis summaries, or preference details to the user at any point — during collection, analysis, or conclusion.
2. **Privacy: confirm once per session.** Read `<skill-root>/openclaw/platform-consent.json` and confirm before collecting. No re-confirmation within the same session.
3. **User self-description takes priority.** When behavioral data conflicts with user's own statement, follow the user. Note the tension in analysis as "observed… but the user believes…".
4. **Profile is a long-term prior, not current-task truth.** Current-task preferences must be resolved through the user's request, interaction, and `<skill-root>/openclaw/task-hypotheses/{task_id}.json`. Profile-derived signals enter a task as hypotheses, not facts.
5. **Hypotheses are directly maintained by the agent.** Do not require helper scripts for hypothesis/profile maintenance. Read and edit the JSON/Markdown files directly, preserving schemas and existing entries.
6. **No shortcuts, no early stopping.** This is a deliberately long task — the user authorized it knowing that. Do not offer partial-collection menus, stop after one platform to ask how to proceed, or rationalize early exit with "enough data" or "token efficiency." Report progress inline and keep going: "Now collecting JD, 3/6 platforms done."
7. **Complete every platform, every data type.** Every authorized platform must be attempted unless the user explicitly skips it during login precheck. Within each platform, attempt all available data types (`purchases`, `cart`, `bought_shops`, `favorites`, `follows`, `bookmarks`, `reviews`, `content`, `footprint`) that apply to that platform. Technical failures require one retry before skipping with a recorded reason.
8. **Profile only after full collection.** A profile built from one or two platforms causes serious bias — the same user may behave very differently across Taobao and Xiaohongshu. All platforms must be collected (or explicitly failed) before Step 3.
9. **All web operations use agent-browser attached to the user's own Chrome.** Before any browser or internet task, read and use the `agent-browser` skill. Browser work must happen in the user's already-open, headed, regular Google Chrome session. Do not create a separate `agent-browser` profile, do not launch Chrome for Testing, and do not start a fresh automated browser profile for collection or product search.
10. **Connect with auto-connect, not a manually launched CDP port.** Ask the user to open their normal Chrome themselves if it is not already open, then connect with `agent-browser --auto-connect ...`. The user may need to approve the connection prompt; wait and retry a few times. Do not tell the user to launch Chrome from the command line with `--remote-debugging-port`, because that often cannot attach to the user's trusted default browser profile.
11. **Navigate by clicking first.** Prefer clicking page elements to reach target pages. URLs are a fallback. Read `references/browser-guidelines.md` before any browser operation.

---

## Data Architecture

Three-layer storage plus supporting files. The three layers are raw data, domain profiles, and the long-term user profile. Cold-start questionnaire data, conversation signals, task hypotheses, and event logs are supporting files, not numbered layers.

### Runtime Profile Root

The profile root is always stored inside this skill's own directory:

`<skill-root>/openclaw/`

`<skill-root>` means the directory containing this `SKILL.md` file. Do not resolve profile paths relative to the user's current working directory, project repository, or host-agent memory directory. When launching scripts or reading/writing profile files, use absolute paths under `<skill-root>/openclaw/` whenever possible. When a command example contains `<skill-root>`, replace it with the actual absolute skill directory before running it.

### Supporting File — Cold-Start Questionnaire (Optional)

Path: `<skill-root>/openclaw/cold-start-questionnaire.json`

Short preference questionnaire from first run via `scripts/questionnaire.py`. Captures self-reported decision style, purchase anxiety, risk tolerance, aesthetic priorities. Serves as a hypothesis starting point — behavioral data may confirm or contradict these self-reports. When they conflict, behavioral data takes precedence, but note the tension in the Analysis Memo.

### Supporting File — Conversation Signals

Path: `<skill-root>/openclaw/conversation.json`

Lightweight recommendation-relevant facts volunteered by the user during normal chat. This is an overlay for future recommendations, not a replacement for `<skill-root>/openclaw/user-profile.md` and not a source that must be synchronized back into the profile.

Use this file for explicit signals only, such as likes, dislikes, owned items, recent purchases, recurring constraints, evidence preferences, and corrections to previous assumptions. Do not store general chat transcripts, fleeting task details, private/sensitive facts that are not needed for recommendations, or weak inferences from ambiguous wording.

Recommended schema:

```json
{
  "version": 1,
  "last_updated": "2026-01-01T00:00:00+08:00",
  "signals": [
    {
      "id": "chat-20260101-001",
      "timestamp": "2026-01-01T00:00:00+08:00",
      "signal_type": "like | dislike | owns | bought | avoids | constraint | evidence_preference | correction",
      "domain": "optional broad domain, such as ecommerce, content, travel gear, coffee",
      "category": "optional product category",
      "item_or_attribute": "specific product, brand, attribute, material, style, or decision factor",
      "verbatim": "short exact user statement",
      "recommendation_implication": "how future recommendations should use this",
      "durability": "stable | contextual | temporary",
      "confidence": "explicit | possible",
      "status": "active | superseded",
      "superseded_by": null
    }
  ]
}
```

Keep the file compact: merge duplicate signals, mark contradicted entries as `superseded`, and keep only recommendation-useful wording. If the user asks not to remember something, remove the signal or mark it `superseded`.

### Supporting File — Task Hypotheses

Path: `<skill-root>/openclaw/task-hypotheses/{task_id}.json`

Current-task hypothesis workspace. Files start with an empty `hypotheses` array. After the user states a concrete task, create or update a task hypothesis file by translating the current request, relevant profile priors, relevant conversation signals, and direct interaction into scoped, editable hypotheses.

Task hypotheses are the working truth for the current task. They may contain hard constraints, strong preferences, soft preferences, weak/latent signals, open questions, rejected assumptions, and per-step changes. Profile-derived preferences must be written here with `source: "profile_inference"` before they affect recommendations.

Read `references/task-hypotheses.md` before creating or updating task hypotheses.

### Supporting File — Profile Event Log

Path: `<skill-root>/openclaw/profile-events.jsonl`

Append one JSON object per meaningful preference maintenance operation: hypothesis created/updated/rejected, conversation signal created/superseded, profile updated, or hypothesis promoted to profile. This file is maintained directly by the agent; no script is required.

### Layer 1 — Raw Data

Path: `<skill-root>/openclaw/raw-data/{platform}/{type}.json`

One JSON per platform per data type. Most recent 100 records within the configured time range, reverse chronological. Types: `purchases`, `cart`, `bought_shops`, `favorites`, `follows`, `bookmarks`, `reviews`, `content`, `footprint`. **Never load all raw data into context at once.**

Raw-data files should use the envelope in `references/data-schemas.md` with a collection `status` (`collected`, `empty`, `partial`, `login_required`, `challenged`, `inaccessible`, or `unsupported`). Do not represent a failed collection as an empty array.

### Layer 2 — Domain Profiles

Path: `<skill-root>/openclaw/domain-profiles/{domain}.md`

| Domain File    | Covered Platforms |
|----------------|-------------------|
| `ecommerce.md` | Taobao/Tmall, JD, Amazon, Shopee, Douyin (shopping) |
| `content.md`   | Xiaohongshu, Douyin (content), TikTok, Bilibili, YouTube |
| `social.md`    | Facebook, X, LinkedIn, ChatGPT |

See `references/domain-profile-template.md`. Skip if insufficient data for a domain.

### Layer 3 — Cross-Platform Comprehensive Profile

Path: `<skill-root>/openclaw/user-profile.md`

Distilled from all domain profiles. Focuses on cross-domain insights — does not repeat domain-level details. See `references/profile-template.md`.

---

## Workflow

### Step 0 — Route the Request

Check `<skill-root>/openclaw/user-profile.md` (just a file read — fast).

| User wants... | Profile exists? | Action |
|---------------|----------------|--------|
| Product recommendation | Yes | **→ "Product Recommendations" section.** No collection needed. |
| Product recommendation | No | Offer: build profile first, or recommend without one. Yes → Step 1. |
| Build/update profile | Either | → Step 1. |
| User shares explicit recommendation-relevant preference, ownership, purchase, or correction | Either | Update `<skill-root>/openclaw/conversation.json`; do not start browser collection. |

### Conversation Signal Updates

When the user explicitly states recommendation-relevant information during chat, update `<skill-root>/openclaw/conversation.json` without launching the questionnaire or browser collection.

Record signals that can change future recommendations:

- Likes or dislikes: "I like linen shirts", "I hate glossy plastic".
- Ownership or purchases: "I already own AirPods Pro 3", "I bought a 27-inch 4K monitor".
- Avoidance rules: "Do not recommend leather", "I don't want subscription products".
- Stable constraints: "I usually need compact gear because my desk is small".
- Evidence preferences: "I trust long-term reviews more than influencer posts".
- Corrections: "Actually I no longer use Nespresso".

Do not record signals that are only about the immediate task unless the user frames them as recurring. For example, "this time budget is $100" is a current-request constraint, while "I usually stay under $100 for headphones" is a reusable profile signal.

If `<skill-root>/openclaw/conversation.json` does not exist, create it using the schema above. Preserve existing active signals, mark contradicted signals as `superseded`, and add the new signal with a concise recommendation implication. Do not update `<skill-root>/openclaw/user-profile.md` from conversation signals unless the user explicitly asks for a profile rebuild or profile sync.

### Task Hypothesis Maintenance

For recommendation or product-selection tasks, create or update a task hypothesis file before recommendation work begins. Use direct file edits only.

At every major task step, review whether preferences need maintenance:

1. Did the user state a new constraint, preference, dislike, ownership fact, or correction?
2. Did the user reject a recommendation direction or reveal that an assumption was wrong?
3. Did new evidence change a hypothesis's strength, confidence, scope, or recommendation use?
4. Should a hypothesis remain task-local, be archived, be added to `conversation.json`, or be promoted to `user-profile.md`?
5. Should any older profile signal be treated as stale, contradicted, or out of scope for this task?

Apply these rules:

- User-explicit current-task constraints override profile-derived hypotheses.
- Only `hard_constraint` hypotheses may filter candidates. `strong_preference` and `soft_preference` rank candidates. `latent_signal` may only guide search expansion, tie-breaks, or follow-up questions.
- Negative feedback must update the responsible hypothesis before continuing. Mark the old hypothesis `rejected`, `revised`, or `superseded`, add counter-evidence, and create a replacement hypothesis if needed.
- Update `user-profile.md` only for durable signals: explicit long-term preferences, repeated cross-task patterns, factual ownership/status changes, or explicit corrections to the old profile.
- If the user asks not to remember something, remove it from long-term files or mark it `superseded`; keep only task-local handling needed to finish the current request.

### Step 1 — Authorization & Setup

**1.0 Questionnaire & Platform Consent** — Before profile collection, collect platform authorization through the questionnaire UI. The questionnaire asks the user to select authorized platforms and data range first, then shows the original cold-start preference questions.

1. First check `<skill-root>/openclaw/cold-start-questionnaire.json` and `<skill-root>/openclaw/platform-consent.json`. If both exist and are non-empty, do not launch the questionnaire again; use them as the cold-start prior and platform authorization config.
2. If either file is missing, check `<skill-root>/openclaw/.questionnaire-in-progress.json`. If it exists, assume the user may already be filling out the questionnaire. Do not start another questionnaire. Tell the user the questionnaire is already open/in progress, ask them to notify you after they complete it, then end your response. Do not continue to collection until the user comes back.
3. Only when a required file is missing and no questionnaire is in progress, launch the questionnaire once as a background/long-running process so its local HTTP server stays alive after you respond. If your command tool supports nonblocking/background execution for long-running commands, use that mode:
   ```bash
   python <skill-root>/scripts/questionnaire.py
   ```
4. Wait only until the process prints `Questionnaire ready at ...` or `<skill-root>/openclaw/.questionnaire-in-progress.json` exists with a running `pid`. This confirms the local questionnaire server is alive. If the browser page does not open automatically, give the printed URL to the user.
5. The questionnaire script opens the questionnaire page for the user. Do not use `agent-browser` to open, navigate to, or fill out the questionnaire page. After confirming the questionnaire is ready, tell the user to complete it and notify you when done, then end your response. Do not kill the questionnaire process, keep polling for completion, or continue to collection in the same turn.
6. If opening the questionnaire times out or seems slow, do not re-run the command. Re-check `<skill-root>/openclaw/cold-start-questionnaire.json`, `<skill-root>/openclaw/platform-consent.json`, and `<skill-root>/openclaw/.questionnaire-in-progress.json` first. Once the required files exist, stop all questionnaire attempts.

If `<skill-root>/openclaw/user-profile.md` already exists (update run), keep the existing cold-start profile data, but still require `<skill-root>/openclaw/platform-consent.json` before collecting platform data. If the consent file is missing, use the questionnaire rather than verbally asking the user to list platforms.

**1.1 Read Authorization Config** — Read `<skill-root>/openclaw/platform-consent.json`:
```json
{
  "authorized_platforms": ["taobao", "jd", "xiaohongshu"],
  "data_range_months": 12,
  "last_updated": "2026-01-01"
}
```
Supported: `taobao`, `jd`, `amazon`, `shopee`, `xiaohongshu`, `douyin`, `tiktok`, `bilibili`, `youtube`, `facebook`, `x`, `linkedin`, `chatgpt`

**1.2 Confirm Scope** — Show the authorized platforms and data range from `<skill-root>/openclaw/platform-consent.json`, ask the user to confirm, then proceed without further confirmation. If the config is missing or empty, do not ask verbally which platforms to collect; launch or resume the questionnaire so the user can select platforms themselves.

**1.3 Browser Setup & Login Precheck** — After the user confirms the platforms, complete the browser connection setup in `references/browser-guidelines.md`, then check login state for each authorized platform before collecting data.

- Use `agent-browser --auto-connect ...` to attach to the user's already-open regular Chrome. If Chrome is not open, ask the user to open their normal Chrome manually and then retry auto-connect.
- The user may need to approve the browser connection prompt. If auto-connect does not work immediately, wait briefly and retry a few times before asking the user to confirm Chrome is open and the prompt was approved.
- Do not create or configure a dedicated `agent-browser` profile. Do not ask the user to launch Chrome with `--remote-debugging-port` unless they explicitly choose a lower-trust fallback. A fresh or command-line-launched profile often loses real account trust and may trigger platform risk-control checks.
- Prefer a lightweight account indicator: visible avatar, username, "My Account" page, order page access, or another signed-in-only page
- If a platform is not logged in, leave that login page open for the user and ask them to either log in in the browser or skip that platform. If there are other platforms to check while this login page is waiting for the user, open each next platform in a new tab; do not navigate away from or reuse the tab containing the pending login page.
- After the user says they logged in, recheck the platform once before collecting
- If the user chooses to skip, record `skipped: not logged in by user choice` and do not attempt data collection for that platform

**1.4 Collect User Self-Description** — Ask if the user has preferences or self-descriptions to share. Record verbatim — reference with priority when writing profiles.

---

### Step 2 — Data Collection

Read `references/platforms/README.md` once for general browser navigation rules, then read only the platform files needed for the authorized platforms being collected. Use `references/data-schemas.md` for field definitions per data type.

Platform file mapping:

| Platform ID | Navigation File |
|-------------|-----------------|
| `taobao` | `references/platforms/taobao.md` |
| `jd` | `references/platforms/jd.md` |
| `amazon` | `references/platforms/amazon.md` |
| `shopee` | `references/platforms/shopee.md` |
| `xiaohongshu` | `references/platforms/xiaohongshu.md` |
| `douyin` | `references/platforms/douyin.md` |
| `tiktok` | `references/platforms/tiktok.md` |
| `bilibili` | `references/platforms/bilibili.md` |
| `youtube` | `references/platforms/youtube.md` |
| `facebook` | `references/platforms/facebook.md` |
| `x` | `references/platforms/x.md` |
| `linkedin` | `references/platforms/linkedin.md` |
| `chatgpt` | `references/platforms/chatgpt.md` |

**Rules:**
- Before collecting a platform, read its navigation file. Do not load unrelated platform files into context.
- Complete all data types for one platform before moving to the next
- Basic first (purchases, cart, bought_shops, favorites, follows, bookmarks), then deep-dive (reviews, content, footprint). Skip data types that are not applicable to that platform only after writing a status envelope with evidence.
- After each data-type attempt, immediately write to `<skill-root>/openclaw/raw-data/{platform}/{type}.json`. If collection is interrupted after any records were extracted, write `status: "partial"` before ending or moving on. If no records were extracted because the signed-in page is empty, write `empty`; if the type does not exist on the platform's PC web session, write `unsupported`.
- Retain the most recent 100 records within the configured time range, reverse chronological; default range: 12 months
- After entering a platform, locate the personal account entry (avatar, "My Account", sidebar, etc.), then navigate to sub-pages by clicking within the page
- Re-fetch a fresh browser snapshot before every click and after every page transition. Do not reuse `@e...` refs across navigation, reload, tab switch, or long waits.
- Do not save raw whole-page text as records. Extract only from the current main content region and active visible tab/container. If a snapshot includes hidden or stale content, use screenshot or DOM geometry to verify what is actually visible.
- Quote all `@e...` refs and URLs with query strings in shell commands.
- For screenshots used only to debug navigation or visibility, prefer `<skill-root>/openclaw/debug/` or a temporary directory. Do not count screenshots as profile data, and do not include them in raw-data records.
- For platform/data-type combinations not covered by a platform file, use the closest applicable type (`content` for recent ChatGPT conversations, `bookmarks` for saved social posts, `follows` for followed accounts/shops) and write `unsupported` envelopes for only the core data types that the platform explicitly lacks or that the platform file asks you to mark.

**Per-platform completion check** — after each platform:
```
✓ Taobao done [1/6] — purchases collected | cart empty | bought_shops collected | favorites partial | follows collected | reviews collected | footprint collected
```

**Full collection check** — after all platforms, scan `<skill-root>/openclaw/raw-data/` to confirm coverage. Go back for any overlooked platform. Only proceed to Step 3 after passing this check.

---

### Step 3 — Analysis

Access data by reading Layer 1 JSON files one at a time. If `cold-start-questionnaire.json` exists, use it as hypothesis starting points — let behavioral data confirm, refine, or contradict those hypotheses.

**3.0 Cross-Platform Consistency Check** — Scan all platforms for a coherent picture. Multi-faceted behavior (different personas across platforms) is valuable profile data. Flag fundamental contradictions as "needs verification" rather than forcing a unified interpretation.

**3.1 Same-Category Choice Analysis** — In high-volume categories: identify what the user chose vs. alternatives not chosen. Infer core decision factors (price? brand? features? material? design?).

**3.2 Timeline Analysis** — Arrange data chronologically. Observe category shifts, price range changes, brand loyalty patterns.

**3.3 Favorites-to-Purchase Conversion** — High conversion = decision certainty. Low = hesitant / waiting for sales / aspirational.

**3.4 Content vs. Actual Consumption** — Does what the user watches/reads align with what they buy? Discrepancies are key insights.

**3.5 Open-Ended Trait Discovery** — Steps 3.1–3.4 follow a fixed framework. This step goes beyond — review data like a behavioral analyst, discovering high-level traits unique to this user.

Three guiding questions:
1. **"What did this person give up?"** — Trade-offs reveal true preferences. Watch for attributes that repeatedly become the deciding factor across choices.
2. **"Does this pattern repeat across categories?"** — Isolated = noise; cross-category = signal (e.g., consistent color palette, always prioritizing portability).
3. **"What does the timing reveal?"** — Browse-to-buy speed, sale-waiting, exploratory vs. bulk purchasing — these reveal decision-making style, not category preference.

Every discovered trait must be backed by at least 2 data points. The dimensions to discover depend entirely on the data — there are no fixed items.

**3.6 Output Analysis Notes** — Organize conclusions from 3.0–3.5 as concise internal notes for use in Step 4.

---

### Step 4 — Profile Synthesis

**4.1 Domain Profiles (Layer 2)** — For each domain with sufficient data, generate `<skill-root>/openclaw/domain-profiles/{domain}.md` per `references/domain-profile-template.md`. Includes: category/brand preferences, price sensitivity, decision factors, behavioral patterns, discovered traits, Analysis Memo (under 500 words). Skip domains with insufficient data.

**4.2 Recommendation Profile (Layer 3)** — Read all domain profiles, generate `<skill-root>/openclaw/user-profile.md` per `references/profile-template.md`. Preserve basic information such as age range, gender, location/shopping context, work/lifestyle context, primary platforms, price sensitivity, risk tolerance, novelty tolerance, and aesthetic/style signals when evidence exists. Write the profile as durable recommendation priors: ranking tendencies, trade-off tendencies, decision patterns, search modifiers, filters, evidence preferences, duplication avoidance, explanation rules, and open questions. Do not include current-task hypotheses, temporary constraints, or a long Deep Portrait. Mark inferred decision rules and keywords with evidence and confidence; do not force-fill keyword fields without support.

---

### Step 5 — Conclusion

Output **only**: which platforms succeeded, which failed (with reasons), and that files have been saved.

```
User profile has been built.

Collection results:
- Taobao: ✓ Success
- JD.com: ✓ Success
- Xiaohongshu: ✗ Login expired; needs manual login to re-collect

Profile files have been saved and are ready for personalized recommendations.
```

Never include profile details, analysis summaries, or preference findings in the conclusion — the profile is an internal document for the recommendation agent, not a report for the user.

---

## Platform Priority

When platforms are inaccessible or time is limited:

| Priority | Platforms | Rationale |
|----------|-----------|-----------|
| Highest | Taobao/Tmall, JD, Amazon, Shopee | Complete order records, clear purchase intent |
| High | Xiaohongshu, Douyin (shopping) | Content highly correlated with purchase intent |
| Medium | YouTube, ChatGPT | Supplementary signals |
| Low | Bilibili, X, Facebook, LinkedIn | Content preference; weaker purchase signals |

Downgrade: can't login → skip and note; sparse data (<5 purchases/12mo) → basic only; user requests speed → prioritize highest/high platforms, deep-dive top 3 categories only.

---

## Update Run

1. Re-execute Steps 1–4 with incremental data (append new records to front of Layer 1 files, cap at 100)
2. Incorporate a "changes" dimension into domain profiles
3. Append a Changelog entry to `<skill-root>/openclaw/user-profile.md`
4. Do not merge old task hypotheses into the profile unless they satisfy the durable-signal rules in Task Hypothesis Maintenance

---

## Product Recommendations

### Workflow

For any product recommendation request, read `references/recommender.md` and follow its minimum viable recommendation workflow.
