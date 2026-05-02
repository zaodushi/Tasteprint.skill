# Shopee 

Domain: `shopee.<region>` (depend on user)

## Data to Collect

- Order records
- Reviews from completed orders

## Navigation Hints

- Start from `https://shopee.<region>/`.
- Confirm login by checking the top-right username, e.g. `zhurongjie`.
- Open the username menu. It exposes `My Account`, `My Purchase`, and `Logout`.
- Orders path: click `My Purchase`. The order page shows tabs: `All`, `To Pay`, `To Ship`, `To Receive`, `Completed`, `Cancelled`, `Return Refund`.
- Reviews path: open `My Purchase`, then click `Completed`. If completed orders exist, look for review/rating actions on those order cards.
- Do not use `Seller Centre` or `Start Selling`; those are merchant-side pages.
