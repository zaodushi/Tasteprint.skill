# Taobao / Tmall

Domains: `taobao.com`, `tmall.com`

## Data to Collect

- Order records (`purchases`)
- Cart items (`cart`)
- Purchased shops (`bought_shops`)
- Favorites (`favorites`)
- Followed shops (`follows`)
- Review management (`reviews`)
- Browsing history / footprint (`footprint`)

## Login and Entry

Start at `https://www.taobao.com` in the selected provider's verified browser identity context. A signed-in page commonly exposes the username plus links such as `已买到的宝贝`, `我的淘宝`, `购物车`, `收藏夹`, `已买到`, `买过的店`, and `足迹`.

Taobao clicks can return `✓ Done` without changing the page. After every click, verify with URL plus visible page text. Do not rely on the page title alone; some Taobao pages keep a stale title after SPA navigation.

If the selected provider reports a local connection or permission error, follow that provider's troubleshooting instructions before interpreting it as a Taobao access failure. For the `agent-browser` fallback, a sandbox/socket error under `~/.agent-browser` is a local permission problem, not platform evidence.

## Orders / Purchases

Preferred path:

1. From the homepage, click the visible `已买到的宝贝` or `已买到` entry.
2. Wait briefly and verify URL/content.
3. If URL and visible content do not change, treat the click as failed.

Fallback URL after click failure:

`https://buyertrade.taobao.com/trade/itemlist/list_bought_items.htm`

The newer order page usually exposes:

- Left navigation for `已买到的宝贝`, `宝贝收藏有降价`, `关注店铺`, `我的足迹`, `购买过的店铺`, `评价管理`
- Order tabs such as `所有订单`, `待付款`, `待发货`, `待收货`, `待评价`
- Order cards with date, order number, shop, item title, SKU/options, item price, paid price, status, and operation links
- Pagination at the bottom

Extract only order cards. The page can also contain logistics status blocks, pickup contacts, addresses, phone numbers, pickup codes, after-sale/help links, order recommendations, "recently viewed" products, and footer links. Do not include any of those in `purchases.json`.

Pagination controls may accept a click without changing pages. After each pagination attempt, verify at least two of: active page number changed, URL/page parameter changed, first visible order card changed, or visible order dates changed. If a normal click fails, capture fresh state and retry once with the page's own visible pagination control through the selected provider's documented fallback. If the page still does not change, keep the records already extracted and write `purchases.json` with `status: "partial"` and the pagination failure in `collection_notes`. Stop when visible records fall outside the configured date range.

## Cart

Use the visible cart link or fallback:

`https://cart.taobao.com/cart.htm`

Collect visible cart items and saved/unavailable states only. Do not select items, change quantities, remove items, save for later, apply coupons, or proceed to checkout. If the cart is visibly empty, write `cart.json` with `status: "empty"` and evidence.

## Favorites

Preferred path: from the Taobao account center left navigation click `宝贝收藏有降价` or the homepage `收藏夹`.

Observed route:

`https://i.taobao.com/my_itaobao/itao-tool/collect`

Favorites are lazy-loaded card grids. The first screen is incomplete.

Collection rules:

1. Verify the page text contains `我的收藏` or `全部宝贝`.
2. Capture visible item cards only, not search suggestions or nav.
3. Scroll in bounded passes: capture visible cards, scroll, wait briefly, capture newly visible cards, then write progress.
4. Stop when repeated scrolls add no new cards, an end state is visible, a challenge appears, or the 100-record cap is reached.
5. If scrolling or the selected provider's extraction step runs long, write `favorites.json` with `status: "partial"` and the records captured so far.

Favorite dates are often not visible. Leave `date` null rather than inventing one.

## Followed Shops

Preferred path: from the Taobao account center left navigation click `关注店铺`.

Observed route:

`https://i.taobao.com/my_itaobao/subscription`

The page can expose shop name, follow age (`14天前关注`, `30天前关注`, etc.), recent visit count, tabs such as `全部`, `常逛`, `买过`, `最近关注`, and shop product shelves.

Collect only shop/account-level metadata for `follows.json`: shop name, visible follow recency, recent visit signal, category/domain, and follow status. Do not treat the shop's displayed product shelf as user purchase/favorite behavior.

## Purchased Shops

This is distinct from followed shops and should be collected as `bought_shops.json` when available.

Fallback URL after visible navigation fails:

`https://favorite.taobao.com/list_bought_shops_n.htm?itemtype=0`

Quote this URL in shell commands because of the `?`.

The page can expose category buckets, shop list, follow status, and pagination. Collect shop rows and paginate until the configured cap or page end. Do not click follow/unfollow/delete controls.

The page title may remain `收藏夹` even when the visible body is `购买过的店铺`. For status evidence, prefer the URL plus visible body text/category tabs over the browser title alone.

## Reviews

Preferred path: from account center click `评价管理`.

Observed route:

`https://rate.taobao.com/myRate.htm`

Important: the default view may mix `来自卖家的评价` with user-written feedback. For preference analysis, switch to `给他人的评价` and collect only user-authored review text when present.

Filter out:

- `评价方未及时做出评价,系统默认好评!`
- `此用户没有填写评价。`
- Seller praise/thanks templates shown in received evaluations
- `不计分` markers unless useful for status

When the user-written review is absent, record the related item only if needed for review coverage, with no inferred sentiment.

If the `给他人的评价` view contains only default praise, "not filled in" text, received seller messages, or seller thanks/templates after filtering, write `reviews.json` as `empty` rather than `collected`. A review counts as collected only when there is visible user-authored text or another explicit user-written signal.

## Footprint / Browsing History

Preferred path: from account center click `我的足迹`.

Observed route:

`https://i.taobao.com/my_itaobao/itao-tool/footMark`

The title can remain stale, so verify by visible text such as `我的足迹` and date groups. Footprint records are grouped by month/day (`05月24日`) and may include labels such as `今天` or `昨天`. Infer the year from the current date and configured data range; be careful around New Year boundaries.

Collect by visible date group and card. Scroll to load more. Store summary-level browsing categories in `footprint.json` unless item-level detail is needed for a current recommendation.

## Product Search

Use this section for recommendation-time marketplace research as well as collection-time lookup.

### Search Entry

1. Start from the current Taobao/Tmall page or `https://www.taobao.com` in the selected provider's verified browser identity context.
2. Use the visible search box. Click the input, type the query, and submit with the page's `搜索` button or Enter.
3. Verify the result by at least two signals: URL/title contains the query, the search input still shows the intended query, and the visible result cards match the query.

Do not construct search URLs or modify query parameters such as `q`, `keyword`, sorting, page number, or pre-load origin. Repeated direct URL parameter changes can trigger Taobao risk controls or stale SPA states.

### Result Page Extraction

Taobao result cards often expose the whole card as one large link. Parse the visible card text into:

- product title and variant keywords
- price range
- visible buyer/payment count or sales signal
- shipping/location/service labels
- shop name and store credibility signal if visible
- whether the result looks promoted, if visible

Ignore chat/customer-service links (`旺旺在线`), shop navigation links, `搜同款`, `收藏`, `不感兴趣`, filter chips, footer links, and recommendation sections unless the current task explicitly needs them.

Interaction targets change after sorting, filtering, lazy loading, or tab/window switches. Capture fresh state before every click and extract only the currently visible main result list. Do not reuse locators, node ids, accessibility indices, refs, or coordinates from earlier state.

### Sorting and Filtering

Use visible controls such as `综合`, `销量`, `价格`, `区间`, `发货地`, `包邮`, `次日达`, `开票服务`, or similar filter chips. Verify by the selected tab/control and by changed visible results. The URL may not change after a successful sort.

After sorting by sales or applying broad filters, re-check relevance. Taobao may broaden the result set to adjacent categories, so high sales alone is not enough evidence that the item fits the query.

If clicking a control fails, capture fresh state and retry once with the selected provider's documented interaction fallback. If it still fails, keep the current results or use another platform. Do not fall back to URL parameter editing.

### Product Detail Research

Open a product by clicking the visible product title/card, not chat, shop, cart, buy, or favorite controls. Taobao often opens the detail page in a new tab/window; after clicking, inspect the provider's current tabs/windows or fresh page state and verify the active page by URL/title and visible product title.

Do not strip, rewrite, or manually construct item URLs from `id=` unless no visible click path works. Detail URLs include tracking/session parameters; editing them can increase risk-control friction.

On the detail page, collect from bounded sections:

- title, current price, shop name, and store credibility
- SKU/variant options and default selection
- delivery, service, invoice, return, and availability text
- review count/summary and a few concrete recent review signals when needed
- `参数信息` for brand/model/version/material/compatibility
- `图文详情` for specifications, usage constraints, wiring notes, compatibility, FAQ, or warnings

Some useful detail sections load only after scrolling. Scroll in bounded passes, capture fresh state after each pass, and stop once `参数信息`, `图文详情`, review summary, and key specs have been inspected or the page stops adding relevant content. Do not dump the whole page text as product evidence.

Do not click `加入购物车`, `立即购买`, `收藏`, `客服`, `进店`, quantity controls, address controls, coupons, or promotion buttons unless the user explicitly asks. SKU options may change price/stock; click them only when the recommendation depends on comparing variants, and never change quantity or cart state.

### Risk-Control Notes

Prefer human-like navigation: visible search, visible sort/filter, bounded scroll, then detail click. Avoid rapid repeated refreshes, direct URL parameter edits, many near-identical searches in a row, and opening many item pages at once. If a login prompt, CAPTCHA, slider, QR check, or suspicious-activity page appears, pause or skip Taobao; do not try to bypass it.

## Completion Notes

For each data type, write an envelope with status and evidence. Examples:

- `purchases`: `collected` with order page URL and visible `所有订单`
- `cart`: `empty` with visible `购物车空空如也`
- `favorites`: `partial` if scrolling failed before reaching the end
- `reviews`: `collected` only after checking `给他人的评价`
