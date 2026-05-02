# Minimum Viable Recommender

Use this workflow for product recommendation requests after routing from `SKILL.md`.

## Principles

1. Use the profile as internal guidance. Do not reveal or summarize the full user profile.
2. Prefer a small set of genuinely suitable products over a padded list of generic bestsellers.
3. Search before recommending unless the user explicitly asks for general advice without live product lookup.
4. Treat top-ranked marketplace results as ad-influenced. Inspect enough candidates to choose deliberately.
5. Do not recommend products already present in the user's purchase or favorites history when that history is available.

## Workflow

1. **Anchor the request**: identify product category, use case, budget, constraints, and country/platform context. If a missing constraint can materially change the answer, ask one short question; otherwise make a reasonable assumption and state it.
2. **Read preference context**: read `openclaw/user-profile.md` if it exists, then read the relevant domain profile only if needed. Use raw data only to check purchase/favorites history or resolve uncertainty.
3. **Generate search queries**: combine the product keyword with user-relevant modifiers such as use case, budget, risk concerns, style, skin type, size, compatibility, or "review"/"comparison".
4. **Collect candidates**: search one or more shopping platforms or review/social sources as appropriate. Build 8-10 candidates before final ranking when possible.
5. **Format candidates**: record candidates using the schema below. Fill unknown fields as `unknown`; do not invent missing details.
6. **Filter hard mismatches**: remove products that exceed the budget without a strong reason, conflict with explicit user needs, have weak credibility, duplicate prior purchases/favorites, or carry profile-specific risks.
7. **Inspect details**: open detail pages for the strongest remaining candidates. Prefer concrete product attributes, recent reviews, recurring complaints, store credibility, and availability over generic listing copy.
8. **Rank by judgment**: rank candidates according to profile fit, price-value fit, evidence quality, risk control, and availability. Let the agent decide; do not use a script unless the user asks.
9. **Return 3-5 recommendations**: fewer is acceptable if only a few products genuinely fit. Include concerns and trade-offs.

When using Xiaohongshu as a research source, read `references/platforms/xiaohongshu.md` first and follow its note-opening rules. Open notes by clicking visible cover/title elements from the rendered feed or search results; do not construct or open bare note URLs.

## Candidate Format

Use this structure while collecting and comparing products:

```json
{
  "name": "",
  "brand": "",
  "platform": "",
  "url": "",
  "price": "",
  "shop_or_seller": "",
  "review_signal": "",
  "key_attributes": [],
  "matched_preferences": [],
  "risks_or_concerns": [],
  "evidence_notes": []
}
```

Field guidance:

- `review_signal`: rating, review count, sales signal, or a short note such as "many recent complaints about sizing".
- `key_attributes`: specific product facts from the listing or detail page, not generic marketing claims.
- `matched_preferences`: why this product fits the user's known or stated preferences.
- `risks_or_concerns`: reasons it might disappoint this user.
- `evidence_notes`: where the important claims came from, such as detail page, reviews, professional review, or social post.

## Final Answer Format

Start with one sentence naming the recommendation logic, without exposing the full profile.

For each product:

```text
[Product name]
Platform & price:
Best for:
Why it fits:
Key details:
Potential concerns:
Link:
```

After the list, optionally include:

```text
Not prioritized:
- [Product/type]: [short reason]
```

Quality bar:

- The first recommendation is the best overall match, not automatically the cheapest.
- Every recommendation must include at least one concrete product detail from research.
- Personalization must be specific enough that it would not work unchanged for any user.
- If evidence is thin or search results are poor, say so directly.
