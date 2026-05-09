# LinkedIn

Domain: `linkedin.com`

## Data to Collect

- Connections
- Saved content
- Activity log

## Navigation Hints

- Start from `https://www.linkedin.com/feed/`.
- Confirm login by checking the top navigation: `首页` / `Home`, `人脉` / `My Network`, `职位` / `Jobs`, `消息` / `Messaging`, `通知` / `Notifications`, and `我` / `Me`.
- Connections path: click top-nav `人脉` / `My Network`. This routes to `/mynetwork/grow/`; use visible counts/links such as `好友` / `Connections`, `已关注` / `Following`, and invitations.
- Saved content path: from the feed left sidebar, click `已收藏项目` / `Saved items`. This routes to `/my-items/saved-posts/` and shows `已收藏的动态` / `Saved posts`.
- Profile path: click the left sidebar profile card/name, or open top-nav `我` / `Me` and click `查看档案` / `View profile`. This routes to `/in/<profile-slug>/`.
- Activity path: from the profile page, use the `动态` / `Activity` section's `显示全部` / `Show all` link. Fallback URL pattern: `/in/<profile-slug>/recent-activity/all/`.
- LinkedIn may ask for re-authentication or verification; pause for the user if that happens.
