# TikTok

Domain: `tiktok.com`

## Data to Collect

- Following
- Liked videos

## Navigation Hints

- Start from `https://www.tiktok.com/`.
- Confirm login by checking the left sidebar entries such as `推荐` / `For You`, `已关注` / `Following`, `好友` / `Friends`, `消息` / `Messages`, and `主页` / `Profile`.
- Profile path: click the left sidebar `主页` / `Profile` link. This opens the user's `@username` profile page.
- Following path: on the profile page, click the `已关注` / `Following` count. This opens a dialog with tabs for `已关注` / `Following`, `粉丝` / `Followers`, `好友` / `Friends`, and `推荐` / `Suggested`.
- Liked videos path: on the profile page, click the `已赞` / `Liked` tab. This shows videos the user liked if they are visible.
- TikTok pages are dynamic; after each click, wait briefly and re-fetch the snapshot before judging success.
- Pause for login, verification, CAPTCHA, or security prompts.
