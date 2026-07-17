# Minimum Viable Recommender

Use this workflow for product recommendation requests after routing from `SKILL.md`.

## Principles

1. Use the profile and conversation signals as recommendation guidance, but do not proactively reveal or summarize the full user profile during recommendations. If the user explicitly asks to manage their profile, help them open `<skill-root>/.tasteprint/` or delete the requested profile data according to their request.
2. Prefer a small set of genuinely suitable products over a padded list of generic bestsellers.
3. Search before recommending unless the user explicitly asks for general advice without live product lookup.
4. Search and research with the surface selected through `references/browser-connection.md`. Honor an explicit host-native Browser Use, Browser, Chrome, Computer Use, or `agent-browser` choice. Public marketplace research may use a testing browser when eligible, but that never qualifies the provider for private collection. For a non-UI semantic lookup, use a purpose-built connector/API/CLI when the active provider's routing rules require it; visually verify claims whose truth depends on current page state, inventory, price, or interactive filters.
5. Treat top-ranked marketplace results as ad-influenced. Inspect enough candidates to choose deliberately.
6. Do not recommend products already present in the user's purchases, cart, favorites, or closely related ownership history when that history is available.
7. If the top-level profile or `<skill-root>/.tasteprint/conversation.json` suggests the user may already own, recently bought, added to cart, favorited, or researched related products/categories, verify the concrete records in lower layers when available before recommending.
8. Treat active conversation signals as the freshest durable explicit input. If they conflict with older profile inferences, follow the conversation signal and keep the conflict internal.
9. Treat `<skill-root>/.tasteprint/user-profile.md` as a prior, not current-task truth. Convert relevant profile signals into task hypotheses before using them. A task-hypothesis file is scoped working state, not a user profile: create and maintain it even when the user asks to recommend without building or updating their profile, while leaving durable profile/conversation files unchanged.
10. User corrections and current-task statements override profile-derived hypotheses. Update the task hypothesis file before continuing after negative feedback.

## Recommendation Quality Constraints

Apply these as ranking principles, not rigid cutoffs:

1. Rank by the combined fit: current-task hypotheses, current request, budget, concrete product attributes, rating/review quality, buyer volume, seller reliability, availability, and risk.
2. Downgrade or filter products with clearly low ratings, recurring serious complaints, very low buyer/review volume, unreliable sellers, or only promoted-placement evidence.
3. If the user prefers safe or reliable choices, favor stronger review/sales evidence and credible stores over novelty or marginal feature gains.
4. Avoid popularity bias: popular products still need user fit, and niche products can rank well when evidence is credible and the trade-off is clear.

## Workflow

1. **Anchor the request**: identify product category, use case, budget, constraints, and country/platform context. If a missing constraint can materially change the answer, ask one short question; otherwise make a reasonable assumption and state it.
2. **Read preference context**: read `references/task-hypotheses.md`, then read `<skill-root>/.tasteprint/user-profile.md` if it exists, then read `<skill-root>/.tasteprint/conversation.json` if it exists. Treat missing files as empty.
3. **Create or update task hypotheses**: create `<skill-root>/.tasteprint/task-hypotheses/{task_id}.json` if needed with an empty `hypotheses` array, then directly edit it with current-task information. Convert relevant profile priors to hypotheses with `source: "profile_inference"`. Convert relevant active conversation signals to hypotheses with `source: "conversation_signal"`. Convert current user statements to hypotheses with `source: "user_explicit"`.
4. **Resolve preference strength**: split active hypotheses into `hard_constraint`, `strong_preference`, `soft_preference`, and `latent_signal`. Only `hard_constraint` may filter candidates. Use `strong_preference` and `soft_preference` for ranking. Use `latent_signal` only for search expansion, tie-breaks, or follow-up questions.
5. **Ask when necessary**: if a missing or weakly inferred dimension would materially change the recommendation, ask one short question before searching. Record the answer in the task hypothesis file. Do not ask about low-impact unknowns.
6. **Apply conversation signals**: filter `<skill-root>/.tasteprint/conversation.json` to `status: active` signals. Prioritize signals whose category, domain, item, attribute, or recommendation implication is relevant to the current request. Ignore `temporary` signals unless they match the current request context. If no signals are relevant, continue without mentioning the file.
7. **Drill down when related consumption is indicated**: if the top-level profile, active conversation signals, or active task hypotheses mention relevant prior purchases, cart items, owned items, favorite categories, recent research, duplication avoidance, or category-specific decision patterns, read the relevant Layer 2 domain profile and then inspect the relevant Layer 1 raw data files one at a time when available to find concrete records. Use these records as recommendation evidence.
8. **Generate search queries**: combine the product keyword with current hard constraints, user-explicit preferences, and relevant soft/latent modifiers such as use case, budget, risk concerns, style, skin type, size, compatibility, or "review"/"comparison".
9. **Maintenance checkpoint**: before collecting candidates, update the task hypothesis file if request understanding or query planning changed any hypothesis.
10. **Load platform search guidance**: before searching a marketplace, read `references/platforms/README.md` and the specific platform file, such as `references/platforms/taobao.md` or `references/platforms/amazon.md`. Follow that file's product search/detail rules instead of generic URL construction.
11. **Collect candidates**: use the provider selected through `references/browser-connection.md` to search shopping platforms or review/social sources as appropriate. Keep one verified identity context per platform and build 8-10 candidates before final ranking when possible.
12. **Keep marketplace research read-only**: never click add-to-cart, buy, favorite/save/list, follow, coupon, quantity, checkout, seller-contact, helpful/report, or other account-mutating controls unless the user explicitly asks. Product-title links, search boxes, visible sort/filter controls, bounded scroll, and non-mutating "read more" expanders are acceptable when needed.
13. **Format candidates**: record candidates using the schema below. Fill unknown fields as `unknown`; do not invent missing details.
14. **Filter hard mismatches**: remove products that exceed the budget without a strong reason, conflict with active `hard_constraint` hypotheses, duplicate prior purchases/cart/favorites, have weak credibility, or conflict with active conversation avoidance signals. Do not filter solely on profile-derived soft preferences.
15. **Inspect details**: open detail pages for the strongest remaining candidates. Prefer concrete product attributes, recent reviews, recurring complaints, store credibility, and availability over generic listing copy.
16. **Maintenance checkpoint**: after filtering and detail inspection, update hypothesis confidence, evidence, or open questions if the candidate pool reveals a bad assumption.
17. **Rank by judgment**: rank candidates according to active task-hypothesis fit, active conversation-signal fit, price-value fit, market evidence, prior consumption evidence, risk control, and availability. Let the agent decide; do not use a script unless the user asks.
18. **Return 3-5 recommendations**: fewer is acceptable if only a few products genuinely fit. Include concerns and trade-offs.
19. **Maintenance checkpoint after feedback**: if the user reacts negatively or corrects the recommendation logic, update the responsible hypothesis first, then re-filter or re-rank before continuing.

## Related Consumption Drill-Down

Use this when `<skill-root>/.tasteprint/user-profile.md`, `<skill-root>/.tasteprint/conversation.json`, or active task hypotheses signal possible related consumption. Triggers include:

- `Duplication and Ownership Avoidance` lists a related item/category.
- `Category Decision Map` includes the requested category or an adjacent one.
- `Decision Patterns` cite relevant purchases, cart items, favorites, saved notes, bookmarks, reviews, or research behavior.
- The profile says the user may already own, have recently bought, added to cart, favorited, bookmarked, or researched similar products.
- Active conversation signals say the user owns, bought, dislikes, avoids, or prefers a related product, brand, attribute, or category.
- Active task hypotheses mention duplication avoidance, ownership, recent research, replacement/upgrade intent, or category-specific decision factors.

Required sequence:

1. Read only the relevant Layer 2 file in `<skill-root>/.tasteprint/domain-profiles/` to understand the category-level pattern.
2. Locate the likely Layer 1 files under `<skill-root>/.tasteprint/raw-data/{platform}/`, prioritizing `purchases`, `cart`, `favorites`, `bought_shops`, `bookmarks`, `reviews`, and then `footprint` or content records if useful.
3. Read raw data files one at a time. Do not load all raw data into context.
4. Extract concrete related records: product/note title, brand, platform, date if available, price if available, action type (purchased/in cart/favorited/bookmarked/reviewed/viewed/saved), and why it matters.
5. Use the records to decide whether to avoid duplicates, recommend refills/accessories, suggest upgrades/replacements, or treat past behavior as evidence for ranking.

If the top-level profile only vaguely hints at related consumption and lower layers do not confirm it, say internally that the signal was unconfirmed and proceed without treating it as a fact. Record the uncertainty in the task hypothesis if it affects ranking. If an active conversation signal is explicit, it can be used directly even without lower-layer confirmation. Do not expose private raw records in full to the user; summarize only the recommendation implication.

## Task Hypothesis Maintenance

Maintain `<skill-root>/.tasteprint/task-hypotheses/{task_id}.json` directly while recommending. Do not use a script.

Minimum checkpoints:

- After request anchoring
- After reading profile/conversation context
- After query planning
- After filtering candidates
- After ranking candidates
- After any user correction or negative feedback
- Before ending the task

At each checkpoint:

1. Add new user-explicit constraints/preferences.
2. Downgrade profile-derived assumptions that do not fit the current task.
3. Mark contradicted hypotheses `rejected`, `revised`, or `superseded`.
4. Add evidence/counter-evidence from user statements or candidate research.
5. Promote only durable signals to `conversation.json` or `user-profile.md`.

Negative feedback protocol:

1. Identify which hypothesis caused the bad direction.
2. Add user correction as `counter_evidence`.
3. Set status to `rejected`, `revised`, or `superseded`.
4. Set `recommendation_use` to `do_not_use` when the hypothesis should not affect the rest of the task.
5. Create a replacement hypothesis from the user's correction.
6. Re-filter or re-rank candidates before answering again.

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
  "task_hypothesis_fit": [],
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
- `task_hypothesis_fit`: active task hypotheses that affect filtering or ranking. Include the hypothesis id and whether it is a hard constraint, strong preference, soft preference, or latent signal.
- `prior_consumption_evidence`: concrete lower-layer records that affect the recommendation, such as "recently bought similar sunscreen, avoid duplicate", "same chip is currently in cart", or "favorited several compact travel versions". Keep this internal unless the user asks for detail.
- `conversation_signal_fit`: active `<skill-root>/.tasteprint/conversation.json` signals that affect ranking, such as explicit dislikes, ownership, or recurring constraints. Keep this concise and internal unless directly useful to explain the recommendation.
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
- Do not expose the task hypothesis file or profile contents. Explain the recommendation logic in ordinary language.
- Low rating, thin buyer evidence, seller risk, or promoted-only evidence must affect ranking or be disclosed as a concern.
- Do not let popularity alone dominate the list.
- If evidence is thin or search results are poor, say so directly.
