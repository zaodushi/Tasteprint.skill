# Xiaohongshu

Domain: `xiaohongshu.com`

## Data to Collect

- Favorites
- Likes
- User-published notes

## Critical Pitfall: Hidden Tab DOM

Xiaohongshu mounts content for `笔记`, `收藏`, and `点赞` in the DOM at the same time, then hides inactive tabs with CSS. Because of this, `document.body.innerText` can contain text from all three tabs, including stale empty states such as `你还没有收藏任何内容哦` or `你还没有赞过任何内容哦`.

Do not use `document.body.innerText` to decide whether another tab is empty while you are still on the current tab. Seeing a hidden tab's empty-state text only proves that the hidden node exists; it does not prove the tab has been opened, rendered, scrolled, or collected.

Correct sequence for each tab:

1. Click `笔记`, `收藏`, or `点赞`.
2. Wait 3-5 seconds for SPA rendering.
3. Re-fetch the accessibility snapshot.
4. Scroll repeatedly to trigger the virtual list.
5. Verify the active tab and visible content before extraction or emptiness judgment.

## Navigation Path

1. Go to `https://www.xiaohongshu.com/explore`.
2. Click "Me" in the bottom navigation bar to enter the personal profile. If the standard click does not work, use the JavaScript text-match fallback from `README.md` with the exact visible text `我`.
3. Key: after clicking, the URL may still be `/explore`, but the page content has switched. Confirm by the page title changing to "Username - Xiaohongshu".
4. On the personal profile, switch content by clicking the visible tabs: `笔记`, `收藏`, `点赞`. Use normal `agent-browser click` first; if it fails, use JavaScript text-matching click. Do **not** switch tabs by manually opening `?tab=fav` or `?tab=liked` URLs - repeated direct tab URL navigation can trigger Xiaohongshu CAPTCHA/risk checks.
5. After each tab click, wait 3-5 seconds, re-fetch the accessibility snapshot, then scroll down repeatedly to trigger the virtual list before deciding what content exists. Initial visible content may still show the previous tab until the SPA finishes rendering and the list loads.

## Tab Collection Rules

- Collect `笔记`, `收藏`, and `点赞` separately. Treat them as separate content sources even though they live on the same profile page. Never skip a tab based on text observed while another tab is active.
- A successful click result does not guarantee that Xiaohongshu's client state changed. After each tab click, verify the switch before extracting data. Prefer the accessibility snapshot because it reflects visible elements; if the visible item list is unchanged after clicking, waiting, and scrolling, retry the click with the JavaScript text-match fallback from `README.md`.
- If DOM inspection is needed, check visible state rather than page-wide text. Useful signals include the active/selected class near `.reds-tab-item`, or a feeds/waterfall container whose `getComputedStyle(el).display !== 'none'` and `offsetHeight` indicate it is visible.
- Extract content only from the visible tab container or from the accessibility snapshot. Do not bulk-extract from `document.body.innerText`; it mixes hidden `笔记`, `收藏`, and `点赞` content.
- Only record a tab as empty when all conditions are true: the tab was clicked, the switch was verified, the page rendered for 3-5 seconds, multiple scroll attempts completed, and the empty-state text is visible in the active tab's visible container or snapshot.
- If CAPTCHA, QR login, or other risk checks appear, pause for the user or skip the platform. Do not keep refreshing, direct-opening tab URLs, or attempting to bypass the check.
