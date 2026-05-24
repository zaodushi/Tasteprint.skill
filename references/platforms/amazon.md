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

## Completion Notes

Amazon is highly login-dependent. If the user is not signed in, it is usually correct to stop after recording `login_required` for orders and lists. Do not downgrade this to `empty`.

If 2FA, password entry, OTP, CAPTCHA, suspicious activity, or another security challenge appears, pause for the user or skip the platform. Do not attempt to bypass it.
