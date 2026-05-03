# Taobao / Tmall

Domains: `taobao.com`, `tmall.com`

## Data to Collect

- Order records
- Favorites
- Followed shops
- Review management
- Browsing history

## Navigation Hints

- Start from the homepage and find the personal account entry point by clicking visible account, avatar, "My Taobao", or similar page elements.
- Prefer clicking through the account center to reach orders, favorites, followed shops, reviews, and browsing history.
- Re-fetch the page content after each click; Taobao pages may update content without a meaningful URL change.

## Product Search

- Search from the visible Taobao/Tmall search box: click the input, type the query, and submit with the page's search button or Enter.
- Do not construct search URLs or modify query parameters such as `q`, `keyword`, sorting, or pagination. Repeated direct URL parameter changes can trigger Taobao risk controls.
- Change sort/filter options by clicking visible page controls. If normal clicking fails, stop or try another platform; do not fall back to URL parameter editing.

## Lazy-Loaded Lists

Favorites and followed shops are lazy-loaded. The first screen is only a partial list, not the full dataset.

When collecting favorites or followed shops:

1. Capture the visible items.
2. Scroll down repeatedly and wait after each scroll for more cards/shops to load.
3. Re-fetch the page content after each scroll and append only new items.
4. Stop only when repeated scrolls no longer add new items, the page clearly reaches the end, or the configured 100-record cap is reached.

Do not save `favorites.json` or `follows.json` from the first screen alone unless the page has been fully scrolled and verified to contain no more items.

## Fallback URLs

- Orders page: `https://buyertrade.taobao.com/trade/itemlist/list_bought_items.htm`

Use fallback URLs only after click navigation fails.
