# Data Collection Field Schemas

Field definitions for each data type collected per platform. All files are written to `<skill-root>/.tasteprint/raw-data/{platform}/{type}.json`.

Read this file before writing or rewriting any raw-data JSON file. Also use it as the storage map for the profile data architecture.

---

## Storage Overview

The runtime profile root is always inside the skill directory:

`<skill-root>/.tasteprint/`

Do not resolve profile paths relative to the user's current project, shell working directory, or host-agent memory directory.

Supporting files:

| File | Purpose |
|------|---------|
| `.tasteprint/cold-start-questionnaire.json` | Optional cold-start prior from the questionnaire |
| `.tasteprint/platform-consent.json` | Authorized platforms and data range |
| `.tasteprint/conversation.json` | Explicit reusable preference facts from chat |
| `.tasteprint/task-hypotheses/{task_id}.json` | Current-task assumptions and constraints |
| `.tasteprint/profile-events.jsonl` | Compact event log for meaningful maintenance operations |

Layered profile files:

| Layer | Path | Purpose |
|-------|------|---------|
| Raw data | `.tasteprint/raw-data/{platform}/{type}.json` | Per-platform records and collection status |
| Domain profiles | `.tasteprint/domain-profiles/{domain}.md` | Domain-level analysis by ecommerce/content/social |
| User profile | `.tasteprint/user-profile.md` | Cross-platform durable recommendation priors |

Domain profile mapping:

| Domain File | Covered Platforms |
|-------------|-------------------|
| `ecommerce.md` | Taobao/Tmall, JD, Amazon, Shopee, Douyin shopping |
| `content.md` | Xiaohongshu, Douyin content, TikTok, Bilibili, YouTube |
| `social.md` | Facebook, X, LinkedIn, ChatGPT |

Use `references/domain-profile-template.md` and `references/profile-template.md` for profile outputs.

---

## File Envelope and Collection Status

Each raw-data file should use an envelope rather than a bare array. This preserves whether a page was truly empty or simply could not be collected.

```json
{
  "platform": "taobao",
  "type": "purchases",
  "status": "collected",
  "collected_at": "2026-01-01T00:00:00+08:00",
  "data_range_months": 12,
  "source_page": "https://...",
  "evidence": "visible page title / selected tab / key text",
  "collection_notes": "optional short note about retries, partial collection, stale titles, or unsupported reason",
  "records": []
}
```

Allowed `status` values:

- `collected`: Records were extracted.
- `empty`: The signed-in page was reached and visibly contained no records.
- `partial`: Some records were extracted but scrolling, pagination, login refresh, or rendering failed before completion.
- `login_required`: The platform redirected to sign-in or showed a login prompt.
- `challenged`: CAPTCHA, QR login, 2FA, suspicious activity, or security verification appeared.
- `inaccessible`: The page could not be reached after the allowed retry.
- `unsupported`: The platform does not expose this data type on PC web in the current session.

Use only these exact values in raw-data files. Do not invent combined statuses such as `empty_or_unsupported` or navigation-test statuses such as `path_available`; choose the closest exact status and explain nuance in `evidence` or `collection_notes`.

If an older file exists as a bare array, read it as legacy raw data but rewrite it with this envelope on the next update.

For `partial`, keep every valid record collected so far in `records` and explain the stopping reason in `collection_notes`. For `empty`, `login_required`, `challenged`, `inaccessible`, and `unsupported`, use an empty `records` array and make `evidence` specific enough to distinguish the outcome from an extraction bug.

---

## purchases.json — Purchase Records (Basic)

Go to the orders page on each e-commerce platform.

| Field | Description |
|-------|-------------|
| item_name | Full product title |
| price | Amount actually paid |
| date | yyyy-mm-dd |
| platform | Source platform |
| category | Agent-assigned category |
| key_features | Key selling-point keywords extracted from the product detail page (e.g., "titanium frame") |
| alternatives | 1–2 competing product names and prices seen in recommendations |
| positioning | Premium / Mid-range / Value (inferred from product detail page language) |

**When to deep-dive**: For top items in high-frequency categories, high-ticket items, and repeat-purchased items, click into the product detail page to extract `key_features`, `alternatives`, and `positioning`, and append a competitor comparison. For low-ticket everyday consumables, recording just `item_name` and `price` is sufficient.

---

## cart.json — Cart / Basket Items (Basic, Read-Only)

Go to the shopping cart or basket page. Cart items are strong current-intent and duplication-avoidance signals. Do not add, remove, save for later, change quantities, select items, apply coupons, or proceed to checkout.

| Field | Description |
|-------|-------------|
| item_name | Full product title |
| price | Current cart price |
| platform | Source platform |
| quantity | Visible quantity, if shown |
| seller_or_shop | Seller/shop/brand, if shown |
| variant | Size/color/SKU/options, if shown |
| status | In cart / Saved for later / Unavailable |
| note | Important visible context such as promotion or stock warning |

---

## bought_shops.json — Purchased Shops / Frequent Sellers (Basic)

Go to "purchased shops", "buy again from shops", or equivalent pages when exposed by e-commerce platforms. This is distinct from followed shops: it captures where the user actually bought.

| Field | Description |
|-------|-------------|
| name | Shop/seller/brand name |
| platform | Source platform |
| category | Visible platform category or agent-assigned category |
| purchase_context | Bought before / frequently browsed / recently bought, as visible |
| follow_status | Followed / Not followed / Unknown |
| visible_count_or_rank | Count, page position, or category bucket when visible |

---

## favorites.json — Favorites / Wish List (Basic)

Go to the favorites page on each platform.

| Field | Description |
|-------|-------------|
| item_name | Full product/content title |
| price | Listed price (if applicable) |
| platform | Source platform |
| date | Date favorited, yyyy-mm-dd (if visible) |
| status | Still saved / Already purchased / Removed |

---

## follows.json — Follows / Subscriptions (Basic)

Record shops, brands, bloggers, UP hosts, and creators the user follows.

| Field | Description |
|-------|-------------|
| name | Shop/account name |
| platform | Source platform |
| type | Shop / Brand / Blogger / UP host |
| domain | Agent-assigned category (e.g., "tech reviews", "fashion") |

---

## bookmarks.json — Saved Posts / Bookmarks (Basic/Deep)

For social/content platforms that expose bookmarks or saved posts separately from likes. Bookmarks are stronger intent than a passive feed view.

| Field | Description |
|-------|-------------|
| title_or_excerpt | Visible title or short excerpt |
| platform | Source platform |
| author | Author/account name |
| topic | Agent-assigned topic |
| url | Stable URL if visible and safe to reuse |
| date | Date saved or posted, if visible |
| conclusion | Optional 1-2 sentence takeaway after opening the item, when safe |

---

## reviews.json — User Reviews and Posts (Deep)

Go to the review management page. These are the most direct first-hand expressions — collect as many as possible.

| Field | Description |
|-------|-------------|
| platform | Source platform |
| content_type | Product review / Post / Comment / Note |
| related_item | Associated product name or topic |
| excerpt | Key quotes from the user (1–2 sentences) |
| date | yyyy-mm-dd |
| sentiment | Positive / Neutral / Negative |

---

## content.json — Content Consumption (Deep)

For saved/liked content on content platforms (Xiaohongshu, Douyin, Bilibili, etc.), browse into the content to extract topic, tone, and conclusion — don't just record the title.

| Field | Description |
|-------|-------------|
| title | Content title |
| platform | Source platform |
| topic | Content topic tag (agent-assigned) |
| conclusion | Core conclusion or recommended product from the content (1–2 sentences) |
| date | Date saved/liked (if visible) |

---

## footprint.json — Browsing Footprint (If Accessible)

Quickly scan recent browsing history for categories frequently viewed but not purchased or saved — "interested but ruled out" reverse signals. Summarize by category, not item by item.

| Field | Description |
|-------|-------------|
| category | Product category |
| price_range | Primary price range |
| platform | Source platform |
| note | Additional observations (optional) |
