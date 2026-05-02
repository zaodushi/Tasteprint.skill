# Facebook

Domain: `facebook.com`

## Data to Collect

- Followed pages
- Saved content
- Liked content
- Activity log

## Navigation Hints

- Start from `https://www.facebook.com/`.
- Confirm login by checking the top navigation and account controls: `首页`, `Reels`, `好友`, `小组`, `Facebook 菜单`, Messenger, notifications, and `你的个人主页`.
- Profile path: click the left sidebar profile/name link, or the top-right `你的个人主页` account button and then the profile name. The profile page shows the user's name, posting box, and profile controls.
- Saved content path: from the home left sidebar, click `收藏夹`. This opens `已收藏`, with `收藏内容`, `我的收藏夹`, and saved-item previews.
- Activity log path: click top-right `你的个人主页` account button, open `设置与隐私`, then click `动态记录`. This opens a `动态记录` page with a left-side filter list and a main activity list.
- Liked content path: in `动态记录`, expand `你的 Facebook 动态`, then expand `评论和心情`, then click `点赞和心情`.
- Followed/liked pages path: in `动态记录`, expand `你的 Facebook 动态`, then expand `公共主页`, then click `公共主页、公共主页赞和兴趣`. If visible, also check `已关注的信息中心` under the same `公共主页` group.
- Facebook refs change after menus open and dynamic routes load; wait briefly and re-fetch the snapshot after each click.
- Pause for checkpoint, CAPTCHA, 2FA, or security verification flows.
