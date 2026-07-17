# Questionnaire and Platform Consent

Read this file before launching the questionnaire, creating platform consent, or doing the profile-collection login precheck.

## Files

- Cold-start questionnaire: `<skill-root>/.tasteprint/cold-start-questionnaire.json`
- Platform consent: `<skill-root>/.tasteprint/platform-consent.json`
- In-progress marker: `<skill-root>/.tasteprint/.questionnaire-in-progress.json`

The questionnaire asks the user to select authorized platforms and data range first, then asks cold-start preference questions.

The current questionnaire is a short cold-start micro-questionnaire, not a formal psychometric scale. It uses literature-backed constructs only as compact profiling cues:

- **Consumer Styles Inventory (CSI)**: Sproles & Kendall (1986) identify consumer decision-making styles such as quality consciousness, price/value consciousness, brand loyalty, novelty/fashion orientation, impulsiveness, and confusion from overchoice. The questionnaire adapts these as one forced-choice decision-style cue, not as a CSI score.
- **Consumption value frameworks**: Sheth, Newman & Gross (1991) describe functional, social, emotional, epistemic, and conditional consumption values; Sweeney & Soutar (2001) operationalize perceived value dimensions including emotional, social, quality/performance, and price/value. The questionnaire uses these to capture what "worth buying" means to the user.
- **Attitude-Behavior-Context logic**: context can moderate behavior. For recommendations, recipient, category, price tier, usage scenario, and risk level should explain why the same user may behave differently across purchases.
- **Cold-start recommender elicitation**: preference-elicitation research supports asking a small number of high-information questions because long questionnaires increase user effort and abandonment risk.

Treat every answer as a self-reported prior. During profile analysis, cross-check it against behavioral data before promoting it to a durable decision rule.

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

Do not use Codex Browser, Chrome, Computer Use, `agent-browser`, or another UI-control provider to open or drive the questionnaire. Let `questionnaire.py` open the page, or give its printed URL to the user to open manually. Do not navigate, fill, or submit it for the user; consent choices must be made by the user. Do not kill the questionnaire process, keep polling for completion, or continue to browser collection in the same turn.

If launching seems slow or times out, do not re-run immediately. Re-check the questionnaire file, consent file, and in-progress marker first.

## Consent Config

Expected shape:

```json
{
  "authorized_platforms": ["taobao", "jd", "xiaohongshu"],
  "data_range_months": 12,
  "last_updated": "2026-01-01",
  "source": "cold-start-questionnaire",
  "questionnaire_version": "lit-lite-2026-06"
}
```

Supported platform ids: `taobao`, `jd`, `amazon`, `shopee`, `xiaohongshu`, `douyin`, `tiktok`, `bilibili`, `youtube`, `facebook`, `x`, `linkedin`, `chatgpt`.

Before collection, show the authorized platforms and data range from the consent file and ask the user to confirm. No re-confirmation is needed within the same session.

If the consent file is missing or empty, do not verbally ask the user to list platforms. Launch or resume the questionnaire.

## Questionnaire Interpretation

The cold-start questionnaire writes `questionnaire_meta`, `construct_map`, answer `tags`, and `unanswered` into `cold-start-questionnaire.json`.

Interpret the questionnaire conservatively. It is a preference-elicitation aid for cold start, not a diagnostic scale, personality test, or durable profile by itself. Every answered item should enter analysis as a `questionnaire_hypothesis` with initial confidence `possible` or `low`. A skipped item means `no self-report signal`; never treat it as negative evidence.

### Interpretation Workflow

1. Read `authorized_platforms` and `data_range_months` first. They define which behavioral evidence can realistically confirm or weaken the questionnaire.
2. Read `unanswered`. Do not fill missing constructs from neighboring answers.
3. For each answered question, create a short internal hypothesis using the question's `construct_map` entry and answer `tags`.
4. Search behavioral data for support, contradiction, and scope. Prefer repeated evidence over isolated examples.
5. Convert the hypothesis into a profile rule only when it is supported by user confirmation, repeated behavior, or consistent cross-platform evidence.
6. If evidence is weak, keep the hypothesis in the analysis memo or profile open questions rather than writing it as a ranking rule.

Use this internal note format when interpreting each answer:

```text
Questionnaire hypothesis:
- Source: Q{n} / {construct}
- Self-report signal: {answer label and tags}
- Initial confidence: possible
- Supporting evidence:
- Contradicting or limiting evidence:
- Scope:
- Recommendation use:
- Promote to profile: yes/no, with reason
```

### Promotion Rules

Questionnaire answers may affect output only at these strengths:

| Evidence state | Allowed use |
| --- | --- |
| Questionnaire answer only | Treat as a weak hypothesis. Use only for gentle defaults, open questions, or what to verify next. |
| Questionnaire plus one relevant behavioral pattern | Use as a low-confidence soft preference with clear scope. |
| Questionnaire plus repeated behavior or explicit user confirmation | Use as a medium/high-confidence profile rule, depending on evidence quality. |
| Questionnaire contradicted by behavior | Do not discard either signal. Write a conditional rule or mark `needs verification`. |

Never promote a questionnaire-only signal to:

- a hard constraint;
- a demographic, identity, income, or lifestyle inference;
- a stable category preference;
- a dislike or exclusion rule;
- a high-confidence ranking rule.

The exception is `assistant_interaction_preference` from Q6. It may be used directly as a default presentation style, because it describes how the user wants the assistant to respond. It still should be changed immediately if the user asks for a different format later.

### Construct Guide

| Construct | Conservative interpretation | Behavioral evidence to compare |
| --- | --- | --- |
| `purchase_context` | Indicates whether historical purchases may include self-use, household, gifts, or mixed contexts. Use it mainly to avoid over-attributing purchases to personal taste. | gift/recipient language, family-use categories, duplicate items, business or household purchases |
| `decision_style` | Suggests a possible shopping decision style, not a consumer type. Scope it by category, price tier, and risk. | browse-to-buy time, comparison/favorite depth, repeat brands, sale timing, impulse-like same-day purchases |
| `evidence_preference` | Suggests what evidence may persuade or reassure the user. It is often safer as an explanation-style cue than as a product-ranking rule. | review pages, saved reviews/videos, creator follows, specs-heavy categories, price-history behavior |
| `consumption_value` | Suggests what makes a purchase feel worthwhile. Validate through actual product attributes and trade-offs. | product attributes, review language, premium vs budget choices, aesthetic/style repetition |
| `risk_and_novelty_context` | Suggests how the user handles unfamiliar brands/categories. Always scope by price, category, and urgency. | new-brand adoption, warranty/return checks, category-specific experimentation, price-tier differences |
| `assistant_interaction_preference` | Use as a default response-format preference, not as a product preference. | later user corrections, preferred list length, requests for more/less detail |

### Conflict Handling

Conflicts are expected. Do not frame them as user inconsistency or data failure. Most conflicts mean the questionnaire answer needs scope.

Examples:

- If Q2 suggests quality-first but behavior shows frequent sale waiting, write: `possible quality-first tendency for higher-risk purchases; price/value still matters for routine or low-risk categories`.
- If Q4 suggests aesthetic/emotional value but purchase records are utilitarian, write: `aesthetic preference may influence browsing/saving more than final purchase; confirm in style-sensitive categories`.
- If Q5 suggests familiar-brand preference but content data shows new-brand curiosity, write: `curious in research/content behavior, conservative at purchase time`.

When a questionnaire answer and fresh user statement conflict, follow the fresh user statement and treat the questionnaire answer as stale or context-limited.

## Login Precheck

Before collection, read `references/browser-connection.md`, select and preflight a provider, then read `references/browser-guidelines.md` and follow the selected provider's current skill. Keep the same verified identity context for login precheck and collection.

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
