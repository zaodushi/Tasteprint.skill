# Minimum Viable Recommender

Use this workflow for product recommendation requests after routing from `SKILL.md`.

## Principles

1. Use the profile and conversation signals as internal guidance. Do not reveal or summarize the full user profile.
2. Prefer a small set of genuinely suitable products over a padded list of generic bestsellers.
3. Search before recommending unless the user explicitly asks for general advice without live product lookup.
4. Product search and product research are browser tasks: use `agent-browser` connected to the user's Chrome. Do not use generic web search as a shortcut.
5. Treat top-ranked marketplace results as ad-influenced. Inspect enough candidates to choose deliberately.
6. Do not recommend products already present in the user's purchase or favorites history when that history is available.
7. If the top-level profile or `<skill-root>/openclaw/conversation.json` suggests the user may already own, recently bought, favorited, or researched related products/categories, verify the concrete records in lower layers when available before recommending.
8. Treat active conversation signals as the freshest explicit user input. If they conflict with older profile inferences, follow the conversation signal and keep the conflict internal.

## Recommendation Quality Constraints

Apply these as ranking principles, not rigid cutoffs:

1. Rank by the combined fit: user profile/current request, budget, concrete product attributes, rating/review quality, buyer volume, seller reliability, availability, and risk.
2. Downgrade or filter products with clearly low ratings, recurring serious complaints, very low buyer/review volume, unreliable sellers, or only promoted-placement evidence.
3. If the user prefers safe or reliable choices, favor stronger review/sales evidence and credible stores over novelty or marginal feature gains.
4. Avoid popularity bias: popular products still need user fit, and niche products can rank well when evidence is credible and the trade-off is clear.

## Workflow

1. **Anchor the request**: identify product category, use case, budget, constraints, and country/platform context. If a missing constraint can materially change the answer, ask one short question; otherwise make a reasonable assumption and state it.
2. **Read preference context**: read `<skill-root>/openclaw/user-profile.md` if it exists, then read `<skill-root>/openclaw/conversation.json` if it exists. Use the profile for broad ranking priorities, filters, search modifiers, and ownership/research signals. Use active conversation signals as a freshness overlay for explicit likes, dislikes, owned items, recent purchases, avoidance rules, stable constraints, evidence preferences, and corrections.
3. **Apply conversation signals**: if `<skill-root>/openclaw/conversation.json` is missing, treat it as empty. Otherwise filter it to `status: active` signals. Prioritize signals whose category, domain, item, attribute, or recommendation implication is relevant to the current request. Ignore `temporary` signals unless they match the current request context. If no signals are relevant, continue without mentioning the file.
4. **Drill down when related consumption is indicated**: if the top-level profile or active conversation signals mention relevant prior purchases, owned items, favorite categories, recent research, duplication avoidance, or category-specific decision patterns, read the relevant Layer 2 domain profile and then inspect the relevant Layer 1 raw data files one at a time when available to find concrete records. Use these records as recommendation evidence.
5. **Generate search queries**: combine the product keyword with user-relevant modifiers such as use case, budget, risk concerns, style, skin type, size, compatibility, or "review"/"comparison".
6. **Collect candidates**: use `agent-browser` in the user's Chrome to search shopping platforms or review/social sources as appropriate. Build 8-10 candidates before final ranking when possible.
7. **Format candidates**: record candidates using the schema below. Fill unknown fields as `unknown`; do not invent missing details.
8. **Filter hard mismatches**: remove products that exceed the budget without a strong reason, conflict with explicit user needs, have weak credibility, duplicate prior purchases/favorites, active conversation avoidance signals, profile-specific risks, or weak review/seller evidence.
9. **Inspect details**: open detail pages for the strongest remaining candidates. Prefer concrete product attributes, recent reviews, recurring complaints, store credibility, and availability over generic listing copy.
10. **Rank by judgment**: rank candidates according to profile fit, active conversation-signal fit, price-value fit, market evidence, prior consumption evidence, risk control, and availability. Let the agent decide; do not use a script unless the user asks.
11. **Return 3-5 recommendations**: fewer is acceptable if only a few products genuinely fit. Include concerns and trade-offs.

## Related Consumption Drill-Down

Use this when `<skill-root>/openclaw/user-profile.md` or `<skill-root>/openclaw/conversation.json` signals possible related consumption. Triggers include:

- `Duplication and Ownership Avoidance` lists a related item/category.
- `Category Decision Map` includes the requested category or an adjacent one.
- `Decision Patterns` cite relevant purchases, favorites, saved notes, reviews, or research behavior.
- The profile says the user may already own, have recently bought, have favorited, or have researched similar products.
- Active conversation signals say the user owns, bought, dislikes, avoids, or prefers a related product, brand, attribute, or category.

Required sequence:

1. Read only the relevant Layer 2 file in `<skill-root>/openclaw/domain-profiles/` to understand the category-level pattern.
2. Locate the likely Layer 1 files under `<skill-root>/openclaw/raw-data/{platform}/`, prioritizing `purchases`, `favorites`, `reviews`, and then `footprint` or content records if useful.
3. Read raw data files one at a time. Do not load all raw data into context.
4. Extract concrete related records: product/note title, brand, platform, date if available, price if available, action type (purchased/favorited/reviewed/viewed/saved), and why it matters.
5. Use the records to decide whether to avoid duplicates, recommend refills/accessories, suggest upgrades/replacements, or treat past behavior as evidence for ranking.

If the top-level profile only vaguely hints at related consumption and lower layers do not confirm it, say internally that the signal was unconfirmed and proceed without treating it as a fact. If an active conversation signal is explicit, it can be used directly even without lower-layer confirmation. Do not expose private raw records in full to the user; summarize only the recommendation implication.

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
  "market_evidence": "",
  "key_attributes": [],
  "matched_preferences": [],
  "prior_consumption_evidence": [],
  "conversation_signal_fit": [],
  "risks_or_concerns": [],
  "evidence_notes": []
}
```

Field guidance:

- `review_signal`: rating, review count, review quality, or a short note such as "many recent complaints about sizing".
- `market_evidence`: sales/buyer signal, seller reliability, official/authorized store status, or whether the result looked sponsored/promoted.
- `key_attributes`: specific product facts from the listing or detail page, not generic marketing claims.
- `matched_preferences`: why this product fits the user's known or stated preferences.
- `prior_consumption_evidence`: concrete lower-layer records that affect the recommendation, such as "recently bought similar sunscreen, avoid duplicate" or "favorited several compact travel versions". Keep this internal unless the user asks for detail.
- `conversation_signal_fit`: active `<skill-root>/openclaw/conversation.json` signals that affect ranking, such as explicit dislikes, ownership, or recurring constraints. Keep this concise and internal unless directly useful to explain the recommendation.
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
- Low rating, thin buyer evidence, seller risk, or promoted-only evidence must affect ranking or be disclosed as a concern.
- Do not let popularity alone dominate the list.
- If evidence is thin or search results are poor, say so directly.
