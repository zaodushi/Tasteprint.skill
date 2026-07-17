# Bilibili

Domain: `bilibili.com`

## Data to Collect

- Favorites
- Follow list
- Liked videos
- Watch history
- User comments

## Navigation Hints

- Start from the homepage or user space and locate the signed-in user's personal space/account menu.
- For favorites, click into each folder to view specific content. Do not only record folder names and counts.
- For tab or folder switching, standard clicking may not always expose a stable link. If needed, capture fresh state and use the selected provider's documented interaction fallback from `references/platforms/README.md`.
- Re-fetch content after each tab/folder click and scroll enough to load virtualized lists.

## Fallback URLs

- Follows: `https://space.bilibili.com/{user_id}/fans/follow`

Use fallback URLs only after discovering the user's ID and after click navigation fails.
