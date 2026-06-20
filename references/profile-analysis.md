# Profile Analysis and Synthesis

Read this file only after every authorized platform has been collected or explicitly failed with a status envelope.

Do not load all raw data into context at once. Read Layer 1 JSON files one at a time.

## Inputs

- Raw data: `<skill-root>/.tasteprint/raw-data/{platform}/{type}.json`
- Cold-start prior: `<skill-root>/.tasteprint/cold-start-questionnaire.json`, if present
- Conversation overlay: `<skill-root>/.tasteprint/conversation.json`, if relevant
- Domain profile template: `references/domain-profile-template.md`
- User profile template: `references/profile-template.md`

Cold-start answers are conservative hypotheses, not ground truth. Before interpreting `cold-start-questionnaire.json`, follow the `Questionnaire Interpretation` rules in `references/questionnaire-and-consent.md`. If the file contains `construct_map`, answer `tags`, or `unanswered`, use them to create low-confidence questionnaire hypotheses and then confirm, refine, scope, or reject them with behavioral data. Promote a questionnaire-derived rule into the profile only when it has supporting behavior, explicit user confirmation, or clear response-format relevance such as Q6. When user self-description conflicts with behavioral data, follow the user and note the tension in the internal analysis memo.

## Analysis Passes

### Cross-Platform Consistency

Scan all platforms for a coherent picture. Different personas across platforms are valuable profile data. Flag fundamental contradictions as `needs verification` rather than forcing a single interpretation.

### Same-Category Choice Analysis

In high-volume categories, identify what the user chose versus alternatives not chosen. Infer deciding factors such as price, brand, feature set, material, design, durability, convenience, or evidence quality.

### Timeline Analysis

Arrange data chronologically. Observe category shifts, price-range changes, brand loyalty, seasonal bursts, browse-to-buy speed, and repeat-purchase patterns.

### Favorites-to-Purchase Conversion

High conversion can imply decision certainty. Low conversion can imply hesitation, sale-waiting, aspirational browsing, or abandoned categories. Treat this as a hypothesis until supported by multiple data points.

### Content vs. Actual Consumption

Compare what the user reads/saves/likes with what they buy. Discrepancies are useful: they may reveal aspiration, research behavior, fandom, professional curiosity, or categories the user likes to inspect but not purchase.

### Open-Ended Trait Discovery

Review the data like a behavioral analyst. Do not force fixed trait categories. Use these guiding questions:

1. What did this person give up? Trade-offs reveal true preferences.
2. Does this pattern repeat across categories? Cross-category patterns are stronger than isolated events.
3. What does the timing reveal? Timing can reveal decision style, not just category preference.

Every discovered trait must be backed by at least 2 data points.

## Output Notes

Before writing profiles, organize conclusions as concise internal notes. Keep evidence attached to each inferred rule, and mark confidence.

## Domain Profiles

For each domain with sufficient data, generate `<skill-root>/.tasteprint/domain-profiles/{domain}.md` using `references/domain-profile-template.md`.

Include category/brand preferences, price sensitivity, decision factors, behavioral patterns, discovered traits, and an Analysis Memo under 500 words. Skip domains with insufficient data.

## Cross-Platform User Profile

Read all domain profiles, then generate `<skill-root>/.tasteprint/user-profile.md` using `references/profile-template.md`.

Write the profile as durable recommendation priors:

- ranking tendencies
- trade-off tendencies
- decision patterns
- search modifiers
- filters
- evidence preferences
- duplication avoidance
- explanation rules
- open questions

Do not include current-task hypotheses, temporary constraints, a raw data dump, or a long Deep Portrait. Mark inferred decision rules and keywords with evidence and confidence. Do not force-fill fields without support.
