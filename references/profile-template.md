# User Recommendation Profile (Layer 3)

> Generated at: {{datetime}}
> Covered domains: {{domains}} (detailed domain profiles in `<skill-root>/.tasteprint/domain-profiles/`)
> Data time range: {{date_range}}

This file is the top-level long-term profile for product recommendation agents. Treat it as a durable prior, not as current-task truth. Preserve basic user information, but write every recommendation-relevant inference as an actionable rule with evidence, scope, and confidence. Do not include current-task hypotheses or a long "Deep Portrait" narrative.

---

## Writing Rules

1. **Keep basic information complete when evidence exists.** Include age range, gender, location/shopping context, work/lifestyle context, primary platforms, price sensitivity, risk tolerance, novelty tolerance, and aesthetic/style signals when supported.
2. **Separate facts, self-description, and inferred patterns.** User self-description has priority. Behavioral inference can refine or challenge it, but must not overwrite it silently.
3. **Use confidence labels.** For any discovered decision rule, keyword preference, aversion, or filter, mark `high`, `medium`, `low`, or `possible`. Avoid strong language unless evidence is strong.
4. **Evidence must be explicit.** Every important decision pattern must cite concise evidence from domain profiles, raw data summaries, questionnaire answers, or user self-description.
5. **Do not overfit keywords.** List keyword modifiers and caution terms only when useful. If evidence is insufficient for a field, write `Insufficient evidence` or omit the item. Never force-fill keyword lists.
6. **Prefer recommendation actions over personality prose.** Translate insights into search modifiers, ranking priorities, hard filters, soft caution signals, and explanation rules.
7. **Keep uncertainty visible.** If evidence suggests but does not prove a preference or dislike, phrase it as a possible tendency and explain what would confirm it.
8. **Handle demographic and presentation signals as evidence, not taboos.** Age, gender, job, location, body/fit context, and presentation/style cues may be inferred when the evidence is relevant and explicit enough for recommendations. Product categories and style signals can be weak evidence, especially when repeated across purchases, saves, authored posts, fit notes, sizing, or self-description. Mark confidence and scope clearly. Do not turn weak demographic or style inferences into hard filters, and do not infer product preferences from demographics alone.
9. **Prefer feature-level preferences over product-level preferences.** Do not write "likes product X" when the useful signal is "prefers feature Y / avoids feature Z." Mention products only as evidence, ownership, or duplication-avoidance facts.
10. **Exclude current-task hypotheses.** Temporary budgets, one-off priorities, and in-task corrections belong in `<skill-root>/.tasteprint/task-hypotheses/{task_id}.json`. Promote them here only when they are durable: explicit long-term preference, repeated cross-task pattern, ownership/status fact, or correction to the old profile.
11. **Profile-derived signals must be re-resolved per task.** A future recommendation agent should copy relevant profile priors into task hypotheses with `source: "profile_inference"` before using them for filtering, ranking, or explanation.

---

## 1. Basic Information

- **Age range**: {{age_range}}  
  Evidence: {{age_evidence}}
- **Gender / presentation context**: {{gender_or_presentation_context}}
  Evidence and confidence: {{gender_presentation_evidence}}
- **Location / shopping context**: {{location_or_market_context}}  
  Evidence: {{location_evidence}}
- **Work / lifestyle context**: {{work_lifestyle_context}}  
  Evidence: {{work_lifestyle_evidence}}
- **Primary consumption categories**: {{top_categories}}
- **Primary shopping platforms**: {{shopping_platforms}}
- **Primary research/content platforms**: {{research_platforms}}
- **Preferred purchasing channels**: {{channel_preferences}}
- **Price sensitivity**: {{price_sensitivity}}  
  Evidence: {{price_evidence}}
- **Risk tolerance**: {{risk_tolerance}}  
  Evidence: {{risk_evidence}}
- **Novelty tolerance**: {{novelty_tolerance}}  
  Evidence: {{novelty_evidence}}
- **Aesthetic / style signals**: {{aesthetic_style_signals}}  
  Evidence and confidence: {{aesthetic_evidence}}
- **Active hours**: {{active_hours}} (if observable)

> **User self-description excerpt**: {{user_self_description}}
> **Cold-start questionnaire summary** (if available): {{questionnaire_summary}}

---

## 2. Recommendation Summary

<!--
  Write a short operational summary for recommendation agents.
  It should say how to use this profile as a long-term prior, not as a fixed answer.
  Include default list size, whether to lead with safest / cheapest / premium option,
  how much explanation or caveat the user likely needs, and which assumptions must
  be checked in task hypotheses before use.
-->

{{recommendation_summary}}

---

## 3. Ranking Priorities

Long-term ranking tendencies to consider after current-task constraints are resolved:

1. {{ranking_factor_1}}  
   Evidence / confidence: {{factor_1_evidence}}
2. {{ranking_factor_2}}  
   Evidence / confidence: {{factor_2_evidence}}
3. {{ranking_factor_3}}  
   Evidence / confidence: {{factor_3_evidence}}
4. {{ranking_factor_4}}  
   Evidence / confidence: {{factor_4_evidence}}

Trade-off rules:

- {{tradeoff_rule_1}}  
  Evidence / confidence: {{tradeoff_1_evidence}}
- {{tradeoff_rule_2}}  
  Evidence / confidence: {{tradeoff_2_evidence}}
- {{tradeoff_rule_3}}  
  Evidence / confidence: {{tradeoff_3_evidence}}

---

## 4. Decision Patterns

<!--
  Include only patterns with enough evidence to help recommendations.
  Each pattern should be cautious, falsifiable, and operational.
  Include scope: when the pattern likely applies and when it should not be assumed.
  Use this format:

  ### {{Pattern name}}
  - Inference:
  - Scope:
  - Confidence:
  - Evidence:
  - Recommendation implication:
  - Task-hypothesis use:

  If a pattern is only weakly supported, label it as `possible` and do not turn it into a hard filter.
-->

{{decision_patterns}}

---

## 5. Search Keywords and Modifiers

Use these as query expansion hints only when relevant. Do not force-fill fields without evidence.

### Strongly Supported Positive Modifiers

{{strong_positive_modifiers}}

### Category-Specific Positive Modifiers

{{category_specific_positive_modifiers}}

### Possible Negative / Caution Keywords

<!--
  These are not hard dislikes unless confidence is high and evidence is strong.
  For each item, include confidence and evidence.
-->

{{negative_or_caution_keywords}}

### Unsupported / Do Not Infer

<!--
  List common assumptions that should not be inferred from the current evidence.
  Do not write blanket rules like "do not infer gender from style records" when style,
  sizing, fit, self-description, or authored content provides relevant evidence. Instead,
  record a scoped, confidence-labeled gender/presentation context in Basic Information
  or leave the field as insufficient evidence.
  This prevents future recommendation agents from inventing preferences.
-->

{{unsupported_assumptions}}

---

## 6. Hard Filters

Durable hard filters. Apply only when evidence is strong, the user explicitly stated the constraint as long-term, or the product category has obvious safety / compatibility requirements. In a concrete task, copy applicable filters into task hypotheses before filtering.

- {{hard_filter_1}}  
  Evidence / confidence: {{hard_filter_1_evidence}}
- {{hard_filter_2}}  
  Evidence / confidence: {{hard_filter_2_evidence}}
- {{hard_filter_3}}  
  Evidence / confidence: {{hard_filter_3_evidence}}

---

## 7. Soft Caution Signals

These should lower ranking or trigger extra research, but should not automatically exclude the product.

- {{soft_caution_1}}  
  Evidence / confidence: {{soft_caution_1_evidence}}
- {{soft_caution_2}}  
  Evidence / confidence: {{soft_caution_2_evidence}}
- {{soft_caution_3}}  
  Evidence / confidence: {{soft_caution_3_evidence}}

---

## 8. Category Decision Map

<!--
  Keep this concise. Include only categories with enough data or strong user self-description.
  If a category has weak evidence, label the row as low-confidence.
  Express product/category behavior through features, constraints, evidence preferences,
  and red flags, not just named products.
-->

| Category | Budget posture | Key factors | Trusted signals | Red flags | Confidence |
|----------|----------------|-------------|-----------------|-----------|------------|
| {{category_1}} | {{budget_posture_1}} | {{key_factors_1}} | {{trusted_signals_1}} | {{red_flags_1}} | {{confidence_1}} |
| {{category_2}} | {{budget_posture_2}} | {{key_factors_2}} | {{trusted_signals_2}} | {{red_flags_2}} | {{confidence_2}} |

---

## 9. Evidence Preferences

Most persuasive evidence for this user:

1. {{trusted_evidence_1}}
2. {{trusted_evidence_2}}
3. {{trusted_evidence_3}}

Weak evidence for this user:

- {{weak_evidence_1}}
- {{weak_evidence_2}}
- {{weak_evidence_3}}

---

## 10. Duplication and Ownership Avoidance

Recent products/categories already purchased, owned, in cart, bookmarked, or heavily favorited:

- {{owned_or_recent_item_1}}: {{recommendation_implication_1}}
- {{owned_or_recent_item_2}}: {{recommendation_implication_2}}

Rules:

- Do not recommend duplicates unless the user asks for replacement, upgrade, refill, or comparison.
- Prefer accessories, refills, complementary products, or upgrade paths when recent ownership is clear.
- Treat current cart items as active intent and duplication-avoidance evidence before recommending adjacent products.

---

## 11. Explanation Rules

When explaining recommendations to this user:

- Emphasize: {{emphasize}}
- Downplay: {{downplay}}
- Warn about: {{warn_about}}
- Compare by: {{compare_by}}
- Tone / detail level: {{tone_detail_level}}

---

## 12. Profile Maintenance Notes

<!--
  Record durable updates only. Do not paste task hypotheses here.
  If a previous profile signal was corrected or made stale by the user, record the
  correction briefly with evidence and date. For task-local changes, refer to the
  relevant task hypothesis file instead.
-->

{{profile_maintenance_notes}}

---

## 13. Ask Before Recommending

Ask a clarification question when:

- {{ask_condition_1}}
- {{ask_condition_2}}
- {{ask_condition_3}}

Recommended question style:

- {{question_style_1}}
- {{question_style_2}}

---

## 14. Open Questions

Important unknowns that may affect recommendations:

- {{open_question_1}}
- {{open_question_2}}
- {{open_question_3}}

---

## 15. Analysis Memo

<!--
  Strictly under 500 words.
  Record only the most important cross-domain reasoning conclusions, evidence limitations,
  and tensions that recommendation agents must remember.
  Do not include a long narrative portrait.
-->

{{analysis_memo}}

---

## Changelog

| Date | Change Summary |
|------|----------------|
| {{date}} | Initial generation |
