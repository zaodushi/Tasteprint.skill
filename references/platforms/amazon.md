# Amazon

Domains: Amazon regional marketplaces such as `amazon.com`, `amazon.sg`, `amazon.co.jp`, `amazon.de`, etc.

## Data to Collect

- Order records (`purchases`)
- Cart / basket (`cart`)
- Wish list / saved lists (`favorites`)
- Saved for later items, when exposed in the cart (`cart`)

## Marketplace Detection

Do not assume `amazon.com` is the correct marketplace. Start from the user's normal Amazon entry point or open `https://www.amazon.com`, then record the actual domain after redirects. Some sessions stay on `.com` while showing delivery, currency, language, or account context for another country.

Use the actual current domain for all subsequent navigation. Amazon routes, labels, currency, and list surfaces vary by country. In status evidence, record both the current domain and the visible marketplace context when available, such as delivery country, currency, language, or localized labels.

## Login Precheck

Confirm login from the top navigation:

- Signed in: `Hello, [name] Account & Lists` plus `Returns & Orders`
- Not signed in: `Hello, sign in Account and Lists`

If `Returns & Orders` opens an Amazon Sign-In page, write `login_required` for orders and pause for the user. Do not try to fill credentials, bypass 2FA, solve CAPTCHA, or continue collecting orders as if the page were empty.

## Orders

Preferred path:

1. From the current Amazon regional homepage, click top-nav `Returns & Orders`.
2. Verify a signed-in `Your Orders` page.
3. Use visible controls such as `Search all orders`, `Buy Again`, `Not Yet Shipped`, `Digital Orders`, and order-year/time-range dropdowns.

Do not construct year URLs or marketplace-specific order paths from memory. Use visible controls because Amazon varies routes by region and account state.

For each order, collect visible order date, item title, paid price, order status, seller/brand if visible, and marketplace. Avoid collecting addresses, payment details, full order IDs, or tracking details unless explicitly needed for a current task.

## Cart / Basket

Preferred path: click the top-nav cart link, such as `0 items in cart` or `Basket`.

Fallback route on the current marketplace, after click failure:

`/gp/cart/view.html`

Cart collection is strictly read-only. Do not add, remove, save for later, change item quantities, select checkboxes, apply promo codes, or proceed to checkout.

Logged-out carts can be empty or non-personalized. If the page invites the user to sign in for personalized recommendations, record `login_required` or `empty` according to visible evidence and note that it is not a full signed-in cart.

If the page clearly says `Your Amazon Cart is empty` or equivalent, write active cart status as `empty`. Separately inspect any visible `Saved for later` section: saved-for-later items may be recorded in `cart.json` with `status: "Saved for later"` and a `collection_notes` distinction, but they must not be counted as active cart items. Ignore Prime prompts and product recommendations.

## Wish List / Saved Lists

Hover or expand `Account & Lists`, then inspect `Your Lists`.

Possible states:

- A visible existing user list or wish list: click it and collect visible items.
- Signed-in list area is visible, but no user list/items exist: write `empty` with evidence.
- Only generic `Create a List`, `Find a List or Registry`, registry discovery, saved-books, or intro pages are visible and no personal list surface is reachable: write `unsupported` with evidence. Do not create a list or change list settings.
- Sign-in required: write `login_required`.

Do not rely on a hidden DOM link named `Your Wishlist` unless it corresponds to a visible, signed-in list entry. Opening list intro pages repeatedly can waste time and may trigger account checks.

## Region and Language Variants

Labels vary by marketplace. Examples:

- `Cart` vs `Basket`
- `Returns & Orders` vs localized equivalents
- `Account & Lists` vs localized equivalents
- `Your Orders`, `Your Account`, `Your Lists`, `Create a List`

Use visible navigation and current-domain relative links. If a country/region selector is visible, do not change it unless the user explicitly asks.

## Product Search

Use this section for recommendation-time marketplace research as well as collection-time lookup.

### Search Entry

1. Start from the user's current Amazon regional marketplace. Record the actual domain plus visible context such as delivery country, currency, language, and account state when it matters.
2. Use the visible Amazon search box and submit with the `Go`/search button or Enter. Use the category dropdown only through visible controls when the category materially matters.
3. Verify the result by at least two signals: URL contains `/s?k=...`, the page title/search heading matches the query, the search input still shows the query, and visible result cards match the query.

Do not hand-edit Amazon query parameters such as `k`, `s`, `rh`, `page`, `qid`, `sprefix`, or marketplace paths. Amazon changes these by region/session, and guessed URL edits can produce stale or riskier pages.

### Result Page Extraction

When the selected provider supports scoped DOM inspection, `div[data-component-type="s-search-result"]` is a useful product-card boundary. With accessibility/vision-only state, identify the visible results region and cards instead. For each candidate, capture:

- ASIN from `data-asin`
- title
- product URL from the first visible product link or a link containing `/dp/` or `/gp/product/`
- price
- rating and review count
- delivery/availability snippet if visible
- sponsored/promoted flag
- seller/store signal if visible

Search results contain nav links, filters, brand modules, personalized rows, browsing history, sponsored carousels, and `Add to cart` buttons. Ignore these unless the current task explicitly needs them. Personalized browsing-history sections are not search candidates.

Sponsored results can be considered, but mark them as sponsored and do not let sponsored-only evidence dominate ranking.

### Sorting and Filtering

Use the visible sort dropdown and filter links only. The sort dropdown may expose options such as `Featured`, `Price: Low to High`, `Price: High to Low`, `Avg. Customer Review`, `Newest Arrivals`, and `Best Sellers`.

After changing sort or filters, verify by the selected dropdown/filter label, the search heading, and changed result cards. The URL may change, but URL change alone is not enough evidence. Do not hand-edit `s=`, `rh=`, or `page=` parameters.

## Product Detail Research

Open a product by clicking the visible product title/link, not `Add to cart`, `Buy Now`, quantity controls, list buttons, sponsored ads, or comparison widgets. Amazon usually opens the detail page in the same tab; use browser Back to return to results when needed. Verify detail pages by URL containing `/dp/` or `/gp/product/` and by a visible product title.

Useful DOM anchors on many Amazon detail pages:

- `#productTitle` for title
- `.a-price .a-offscreen` for the visible price
- `#bylineInfo` for brand/store
- `#feature-bullets li span.a-list-item` for key bullets
- `#ASIN` or `input[name=ASIN]` for ASIN
- `#availability` for stock state
- `#merchant-info` for ships-from/sold-by text
- `#poExpander` or `#productOverview_feature_div` for product overview rows
- `#productDetails_techSpec_section_1` and `#productDetails_detailBullets_sections1` for technical details

Collect concrete product facts, compatibility constraints, included accessories, seller/fulfillment, availability, and review quality signals. Use the review count, rating, customer-says/aspect summaries, and a few top review themes when needed. Avoid treating recommendations, "frequently bought together", sponsored carousels, or browsing-history blocks as product evidence.

Do not click `Add to cart`, `Buy Now`, `Add all 3 to Cart`, `Add to List`, quantity selectors, coupon claim buttons, subscription/auto-buy controls, prechecked frequently-bought-together checkboxes, `Helpful`, `Report`, or seller contact flows. A `Read more` expander inside product description/reviews is acceptable only when needed to reveal already visible text and it does not mutate account/cart/list state.

## Risk-Control Notes

Stay within the normal marketplace session. Avoid rapid repeated searches, direct URL parameter editing, opening many product pages at once, repeated refreshes, marketplace/region switching, or interacting with account-changing controls. If sign-in, OTP, CAPTCHA, suspicious-activity, or robot-check pages appear, pause for the user or skip Amazon; do not attempt to bypass them.

## Completion Notes

Amazon is highly login-dependent. If the user is not signed in, it is usually correct to stop after recording `login_required` for orders and lists. Do not downgrade this to `empty`.

If 2FA, password entry, OTP, CAPTCHA, suspicious activity, or another security challenge appears, pause for the user or skip the platform. Do not attempt to bypass it.
