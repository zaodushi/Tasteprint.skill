# Data Collection Field Schemas

Field definitions for each data type collected per platform. All files are written to `<skill-root>/openclaw/raw-data/{platform}/{type}.json`.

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
