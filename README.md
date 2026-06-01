# User Preference Profiler

This skill builds and maintains a preference profile for personalized product recommendations. It combines explicit user input, authorized platform data, conversation signals, and task-specific recommendation context.

The profile is designed to support better recommendations without treating past behavior as absolute truth. Long-term profile signals are used as priors, while each recommendation request gets its own task-level assumptions and constraints.

## What It Does

- Collects preference-relevant signals from authorized shopping, content, and social platforms.
- Records user-provided preferences, ownership, purchases, dislikes, and avoidance rules from conversation.
- Converts raw behavior into domain profiles and a long-term user profile.
- Uses the profile cautiously during product recommendations through task hypotheses.
- Helps avoid duplicate recommendations when prior purchases, cart items, favorites, or owned products are known.

## When To Use It

Use this skill when the user:

- Asks for a product recommendation, comparison, or shopping decision.
- Wants to build, update, inspect, or delete their preference profile.
- Shares reusable recommendation facts, such as "I like linen shirts", "do not recommend leather", or "I already bought this".

If `openclaw/user-profile.md` already exists, recommendations can use it immediately. Data collection is only needed when no profile exists, the user asks to build one, or the user asks to update it.

## Core Approach

### Layered Profile Data

All runtime profile data lives under `openclaw/` inside this skill directory.

| Layer | Path | Purpose |
| --- | --- | --- |
| Raw data | `openclaw/raw-data/{platform}/{type}.json` | Per-platform records and collection status |
| Domain profiles | `openclaw/domain-profiles/{domain}.md` | Domain-level summaries for ecommerce, content, and social data |
| User profile | `openclaw/user-profile.md` | Durable recommendation priors |
| Conversation signals | `openclaw/conversation.json` | Explicit reusable preference facts from chat |
| Task hypotheses | `openclaw/task-hypotheses/{task_id}.json` | Current-task constraints and assumptions |

The long-term profile is not used directly as a recommendation result. Relevant profile signals must first be copied into a task hypothesis file before they affect filtering, ranking, or explanations.

### User-Owned Profile Data

Profile files are working documents for recommendations, but they belong to the user.

- Do not proactively display the full profile, raw behavioral evidence, or analysis details during normal recommendations.
- If the user asks to inspect their profile, help them open the `openclaw/` directory or the requested profile file.
- If the user asks to delete profile data, delete the requested file or directory after resolving any ambiguity and following destructive-action approval rules.
- Keep progress updates and summaries privacy-light; avoid exposing addresses, phone numbers, full order numbers, and other sensitive details.

### Consent-Gated Collection

Platform collection requires explicit user authorization. Consent and cold-start answers are stored in:

- `openclaw/platform-consent.json`
- `openclaw/cold-start-questionnaire.json`

If either file is missing, run the local questionnaire:

```bash
python <skill-root>/scripts/questionnaire.py
```

The questionnaire asks the user to choose authorized platforms, select a data range, and answer a short set of cold-start preference questions. These answers are treated as hypotheses, not facts.

### Browser Collection

Browser-based collection uses the user's existing regular Chrome session through `agent-browser --auto-connect`. Collection should behave like normal human browsing:

- Use the user's trusted Chrome profile.
- Check login state before collection.
- Let the user handle login, CAPTCHA, QR login, 2FA, and security checks.
- Prefer visible clicks, tabs, menus, and in-page controls over guessed URLs.
- Verify page state after every navigation or click.
- Extract only the visible main content for the current data type.

## Workflow

### Step 0: Route The Request

Check `openclaw/user-profile.md`.

- Recommendation request with an existing profile: use the recommendation workflow.
- Recommendation request without a profile: ask whether to build a profile first or recommend without one.
- Build or update request: start authorization and collection.
- Explicit reusable preference in conversation: update `openclaw/conversation.json` without browser collection.

### Step 1: Authorization And Setup

Read `references/questionnaire-and-consent.md`.

Use existing non-empty consent and questionnaire files when available. If required files are missing, launch the questionnaire once and wait for the user to complete it.

After consent is available, show the authorized platforms and data range for confirmation.

### Step 2: Login Precheck

Read `references/browser-guidelines.md`, then connect to the user's Chrome with:

```bash
agent-browser --auto-connect snapshot -i
```

For each authorized platform, check whether the user is logged in. If not, leave the login page open and ask the user to log in or skip that platform.

### Step 3: Platform Collection

Before collection, read:

- `references/data-schemas.md`
- `references/platforms/README.md`
- The relevant platform file under `references/platforms/`

Common data types include:

- `purchases`
- `cart`
- `bought_shops`
- `favorites`
- `follows`
- `bookmarks`
- `reviews`
- `content`
- `footprint`

After each data-type attempt, immediately write a status envelope to:

```text
openclaw/raw-data/{platform}/{type}.json
```

Allowed statuses are:

- `collected`
- `empty`
- `partial`
- `login_required`
- `challenged`
- `inaccessible`
- `unsupported`

This makes it clear whether a page was truly empty, partially collected, inaccessible, or blocked by login/security requirements.

### Step 4: Analysis And Profile Synthesis

After every authorized platform has either been collected or explicitly failed, read `references/profile-analysis.md`.

Analysis should look for:

- Cross-platform consistency and contradictions.
- Same-category trade-offs.
- Price, brand, feature, material, design, reliability, and evidence preferences.
- Favorites-to-purchase conversion.
- Differences between content interest and actual purchases.
- Timeline shifts and repeat-purchase patterns.

Generate:

- `openclaw/domain-profiles/{domain}.md`
- `openclaw/user-profile.md`

### Step 5: Recommendations

Before a recommendation, read:

- `references/task-hypotheses.md`
- `references/recommender.md`
- `openclaw/user-profile.md`, if present
- `openclaw/conversation.json`, if present

Recommendation flow:

1. Identify the category, use case, budget, constraints, and market context.
2. Create or update a task hypothesis file.
3. Convert relevant profile and conversation signals into task hypotheses.
4. Separate hard constraints, strong preferences, soft preferences, and weak signals.
5. Research real candidates using the authorized browser workflow.
6. Filter hard mismatches, duplicates, low-credibility products, and avoid-list conflicts.
7. Rank by fit, evidence quality, risk, availability, and trade-offs.
8. Return a small set of genuinely suitable recommendations.

If the user gives negative feedback, update or reject the responsible task hypothesis before continuing.

## Directory Structure

```text
user-preference-profiler/
├── SKILL.md
├── README.md
├── scripts/
│   └── questionnaire.py
└── references/
    ├── browser-guidelines.md
    ├── conversation-signals.md
    ├── data-schemas.md
    ├── domain-profile-template.md
    ├── profile-analysis.md
    ├── profile-template.md
    ├── questionnaire-and-consent.md
    ├── recommender.md
    ├── task-hypotheses.md
    └── platforms/
```

`SKILL.md` is the entry point and routing guide. Detailed rules live in `references/` and are loaded only when relevant. `scripts/questionnaire.py` provides the local cold-start questionnaire. `openclaw/` is generated at runtime.

## Maintenance Notes

- Keep `SKILL.md` concise and use it mainly for routing and core principles.
- Put detailed workflows, schemas, and platform rules in `references/`.
- When adding a platform, add `references/platforms/{platform}.md` and update `references/platforms/README.md`.
- When changing data schemas or statuses, update `references/data-schemas.md` and any related collection instructions.
- Keep profile handling user-owned: do not proactively expose profile contents, but support inspection and deletion when requested.
