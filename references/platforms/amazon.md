# Amazon

Domains: `amazon.com`


## Data to Collect

- Order records
- Wish list
- Cart

## Navigation Hints

- Start from the regional Amazon site relevant to the user's account.
- Confirm login from the top navigation: a signed-in session shows `Hello, [name] Account & Lists` plus `Returns & Orders`.
- Orders path: from the homepage or any Amazon page, click the top-nav `Returns & Orders` link. This routes to `Your Orders`.
- On `Your Orders`, useful controls include the `Search all orders` box, tabs such as `Buy Again`, `Not Yet Shipped`, `Digital Orders`, and the order-year/time-range dropdown. Use these visible controls rather than constructing year URLs.
- Cart path: from the homepage or any Amazon page, click the top-nav cart link such as `0 items in cart` or `1 item in cart`. This routes to `Amazon.com Shopping Cart`. Do not add, remove, save for later, or change item quantities.
- Wish list / saved list path: hover or expand `Account & Lists`, then look under `Your Lists`. In one observed session, the accessibility snapshot exposed `Create a List`, `Find a List or Registry`, and `Your Saved Books`, while a hidden DOM link named `Your Wishlist` routed to `/gp/registry/wishlist/` and then `/hz/wishlist/intro`.
- If `Your Lists` opens an intro page with only `Create a List`, treat it as no visible user wish list in that account/session. Do not create a list or modify list settings.
- Do not assume one region's navigation applies to another; Amazon surfaces vary by country.
- If 2FA or a security challenge appears, pause for the user rather than attempting to bypass it.
