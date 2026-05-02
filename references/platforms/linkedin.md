# LinkedIn

Domain: `linkedin.com`

## Data to Collect

- Connections
- Saved content
- Activity log

## Navigation Hints

- Start from `https://www.linkedin.com/feed/`.
- Confirm login by checking the top navigation: `首页`, `人脉`, `职位`, `消息`, `通知`, and `我`.
- Connections path: click top-nav `人脉`. This routes to `/mynetwork/grow/`; use visible counts/links such as `好友`, `已关注`, and invitations.
- Saved content path: from the feed left sidebar, click `已收藏项目`. This routes to `/my-items/saved-posts/` and shows `已收藏的动态`.
- Profile path: click the left sidebar profile card/name, or open top-nav `我` and click `查看档案`. This routes to `/in/<profile-slug>/`.
- Activity path: from the profile page, use the `动态` section's `显示全部` link. Fallback URL pattern: `/in/<profile-slug>/recent-activity/all/`.
- LinkedIn may ask for re-authentication or verification; pause for the user if that happens.
