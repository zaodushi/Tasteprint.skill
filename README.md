# Tasteprint.skill

Tasteprint is a local-first Agent Skill that helps AI assistants remember what you actually like, avoid recommending things you already own, and turn messy shopping/content signals into better product recommendations.

It is built for recommendation tasks where generic "best of" lists are not good enough: gifts, gear, fashion, desk setups, travel kits, skincare, electronics, home upgrades, and any category where taste, constraints, evidence, and prior purchases matter.

**Live demo:** [Explore the Tasteprint Evidence Explorer](https://zaodushi.github.io/Tasteprint.skill/) to replay an agent recommendation workflow and inspect the evidence path from authorized signals to ranked products.

## Why Tasteprint

Most recommendation prompts start from zero every time. Tasteprint gives the agent a durable but cautious preference layer:

- remembers explicit preferences from conversation, such as likes, dislikes, owned items, avoid rules, budget habits, and evidence preferences;
- builds a profile from user-authorized shopping, content, social, and ChatGPT signals;
- keeps raw evidence separate from profile summaries;
- converts long-term profile signals into task-specific hypotheses before using them;
- avoids duplicate recommendations when prior purchases, cart items, favorites, or owned products are known;
- keeps profile data local under `.tasteprint/`, which is ignored by git.

## Quick Start

Install the skill into your Codex skills directory:

```bash
mkdir -p ~/.codex/skills
git clone https://github.com/zaodushi/Tasteprint.skill.git ~/.codex/skills/tasteprint
```

Then ask your agent something that should trigger Tasteprint:

```text
Build my Tasteprint profile.
```

```text
Help me pick a quiet mechanical keyboard for work.
```

```text
Remember that I trust long-term reviews more than influencer posts.
```

If no profile exists yet, Tasteprint can start with a short local questionnaire. Browser-based collection is optional and requires explicit platform authorization.

## What It Can Do

| Use case | What Tasteprint does |
| --- | --- |
| Product recommendation | Reads the profile, creates task hypotheses, researches candidates, and ranks by fit, evidence, risk, and trade-offs. |
| Conversation memory | Stores durable recommendation facts in `.tasteprint/conversation.json` without launching browser collection. |
| Profile building | Collects authorized platform signals, writes raw status envelopes, synthesizes domain profiles, then creates `.tasteprint/user-profile.md`. |
| Profile maintenance | Updates, syncs, inspects, or deletes profile data when the user asks. |
| Duplicate avoidance | Checks lower-layer records before recommending items the user may already own, have bought, carted, or favorited. |

## Example Triggers

Tasteprint should be used when the user asks things like:

- "What laptop stand should I buy?"
- "Find me a birthday gift for someone who likes coffee and travel."
- "Compare these headphones and pick the safer one."
- "Build my user profile."
- "Analyze my shopping habits."
- "I already own AirPods Pro, do not recommend another pair."
- "I usually avoid leather."
- "I no longer use Nespresso."
- "Remember that I prefer comparison tables for expensive items."

## Privacy Model

Tasteprint is designed around user-owned local profile data.

- Runtime data is stored under `.tasteprint/` inside the skill directory.
- `.tasteprint/` is gitignored by default and should not be committed.
- The agent should not proactively show raw behavioral data or full profile details in normal recommendations.
- Browser collection requires explicit consent in `.tasteprint/platform-consent.json`.
- Login, CAPTCHA, QR login, 2FA, OTP, and security checks are user actions. The agent should not bypass them.
- The user can ask to inspect or delete profile files at any time.

## Supported Signal Sources

Tasteprint includes platform guidance for:

- Shopping: Taobao/Tmall, JD, Amazon, Shopee
- Content and social: Xiaohongshu, Douyin, TikTok, Bilibili, YouTube, X, Facebook, LinkedIn
- Conversation/research: ChatGPT

Not every platform exposes every data type on desktop web. Tasteprint records explicit statuses such as `collected`, `empty`, `partial`, `login_required`, `challenged`, `inaccessible`, or `unsupported` so future recommendation work can distinguish missing data from real absence.

## How It Works

Tasteprint uses layered profile data:

| Layer | Path | Purpose |
| --- | --- | --- |
| Raw data | `.tasteprint/raw-data/{platform}/{type}.json` | Per-platform records and collection status |
| Domain profiles | `.tasteprint/domain-profiles/{domain}.md` | Summaries for ecommerce, content, and social signals |
| User profile | `.tasteprint/user-profile.md` | Durable recommendation priors |
| Conversation signals | `.tasteprint/conversation.json` | Explicit reusable facts from chat |
| Task hypotheses | `.tasteprint/task-hypotheses/{task_id}.json` | Current-task assumptions and constraints |

The user profile is not treated as truth. Before a recommendation, relevant profile signals are copied into a task hypothesis file, scoped to the current product category, and separated into hard constraints, strong preferences, soft preferences, and weak signals.

## Repository Structure

```text
tasteprint/
├── SKILL.md
├── README.md
├── scripts/
│   └── questionnaire.py
└── references/
    ├── browser-connection.md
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

`SKILL.md` is the entry point. Detailed workflow rules live in `references/` and are loaded only when relevant. `scripts/questionnaire.py` runs the local cold-start questionnaire and uses only the Python standard library.

## Requirements

- Codex or another Agent Skills-compatible assistant
- Python 3 for the local questionnaire
- At least one compatible UI provider for browser-based collection or live marketplace research

Tasteprint selects a provider at runtime and follows that provider's installed skill:

| Provider | Best fit | Session behavior |
| --- | --- | --- |
| Host-native Browser Use | Browser UI exposed by another Agent Skills-compatible host | Follow that provider's current documentation and verify whether its actual session is persistent or testing-only |
| [Codex Browser](https://learn.chatgpt.com/docs/browser) | Browser UI, local web apps, visual verification | The in-app Browser normally uses a profile separate from regular Chrome |
| [Codex Chrome plugin](https://learn.chatgpt.com/docs/chrome-extension) | Sites that should use the user's existing Chrome profile and tabs | Reuses the selected Chrome profile when installed and connected |
| [Codex Computer Use](https://learn.chatgpt.com/docs/computer-use) | Native or cross-app GUI flows; browser fallback when Browser is unavailable | Uses the allowed desktop app and refreshes visible/app state after actions |
| [`agent-browser`](https://agent-browser.dev/installation) | CLI-compatible browser fallback | Uses the session and connection method supported by its currently installed skill/CLI |

An explicit choice such as Browser Use, `@Browser`, `@Chrome`, or Computer Use is never silently replaced. Provider availability depends on the host, installed plugins, OS permissions, and workspace policy. The Codex built-in Browser is a desktop/web app capability, not a Codex CLI or IDE capability.

Chrome for Testing, bundled test Chromium, fresh or temporary profiles, headless-only sessions, and isolated automation sessions are allowed only for public research or smoke tests. They must never be used for signed-in collection of orders, carts, wish lists, follows, likes, subscriptions, or history, and a successful public test does not establish private-collection compatibility. Private collection requires a verified user-owned persistent identity context.

For the optional `agent-browser` fallback, follow its current [installation guide](https://agent-browser.dev/installation). Before the first browser command, load the core instructions required by the installed `agent-browser` skill; its connection flags and browser-session setup are version-specific. Codex Browser, Chrome, and Computer Use always follow their own current provider skills instead.

## What Tasteprint Is Not

- It is not a cloud profile service.
- It is not a scraper that bypasses platform security.
- It is not a personality test or demographic classifier.
- It is not meant to dump private browsing or chat history into prompts.

Tasteprint should preserve useful recommendation signals while keeping uncertainty, consent, and user control visible.

## Contributing

Useful contributions include:

- new platform references under `references/platforms/`;
- safer extraction rules for platform UI changes;
- better profile templates that reduce over-inference;
- test fixtures that use synthetic data only;
- improvements to the local questionnaire.

Do not include real `.tasteprint/` data, account identifiers, order details, addresses, screenshots with sensitive content, or private study notes in pull requests.
