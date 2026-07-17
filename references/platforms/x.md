# X

Domain: `x.com`

Also known as Twitter.

## Data to Collect

- Posts (`content`)
- Replies (`content`, when exposed on profile)
- Likes (`content`)
- Following (`follows`)
- Bookmarks (`bookmarks`, if visible from the More menu)

## Login and Entry

Start from `https://x.com/home` and confirm login through the left sidebar: `Home`, `Explore`, `Notifications`, `Profile`, and the account menu. A signed-in page also shows the user's account name/handle near the lower-left account menu.

If the page shows a sign-in wall, security check, or CAPTCHA, pause for the user or write `login_required` / `challenged`.

## Profile and Posts

Click the left sidebar `Profile` link to open the user's profile page. The URL should become `https://x.com/{handle}`.

Profile timeline tabs usually include `Posts`, `Replies`, `Highlights`, `Articles`, `Media`, and `Likes`. Use visible tabs; re-fetch a snapshot after each click.

Important: if the user has no posts or likes, X may fill the main area with `Who to follow` recommendations. Do not treat recommended accounts as user posts. Extract only `article` nodes that belong to the selected profile timeline region and match the current tab. If there are no user articles, write `status: "empty"` with evidence such as `0 posts` or `0 Likes`.

Empty timeline rule: the selected tab is active, the main profile timeline region has no user-owned `article` nodes after waiting, and the remaining visible content is only header/search/empty-state/recommendation content. In that case write `empty`. Do not convert `Who to follow` cards into either `content` or `follows`.

## Likes

Click the `Likes` tab on the profile page. If the normal click fails, capture fresh state and retry once with the selected provider's documented visible-interaction fallback for the exact tab text `Likes`.

Collect visible liked posts from the main timeline only. Ignore right-rail `Trending`, `Who to follow`, ads, and profile header metadata. Scroll to load more and de-duplicate by post URL/author/text.

## Following

Click the `Following` count/link on the profile page. The URL usually becomes `https://x.com/{handle}/following`.

The main region is commonly named `Following` and contains account cards with account name, handle, bio, and a `Following @handle` button.

Read account name, handle, bio, and visible domain tags. Do not click the `Following @...` button because it is an unfollow action. Treat any `Follow`/`Following` button as a mutation control, not a data source to interact with. Scroll and de-duplicate by handle.

## Bookmarks

Open the left sidebar `More` menu, then click `Bookmarks`. The URL is commonly:

`https://x.com/i/bookmarks`

Bookmarks are a strong saved-intent signal and should be collected when visible. If the page has only the `Bookmarks` heading, search/header controls, and no saved-post articles in the main region after waiting, write `status: "empty"` even if there is no strong empty-state sentence. If X hides bookmarks behind a subscription/security state, record the appropriate status.

## Extraction Boundaries

X pages always include right-rail modules such as `Trending now`, `Who to follow`, search boxes, footer links, and sometimes ads. These should never enter user-profile raw data.

Collect only from the main timeline/region for the current data type:

- Profile posts/replies/likes: `article` nodes under the profile timeline region
- Following: account cards under the `Following` region
- Bookmarks: saved-post articles under the `Bookmarks` region

After scrolling, re-fetch the snapshot and append new items only. X is dynamic; dates and counters may be relative (`13h`, `May 23`) and should be stored as visible text if exact conversion is uncertain.

## Safety Notes

- Do not click `Follow`, `Following`, `Repost`, `Like`, `Bookmark`, `Share`, or post composer controls during collection.
- Pause for login challenge, CAPTCHA, or security checks.
- If a list is empty, record `empty` with evidence rather than inferring the user has no interest in that category.
