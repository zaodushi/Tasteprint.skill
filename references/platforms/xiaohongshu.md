# Xiaohongshu

Domain: `xiaohongshu.com`

## Data to Collect

- Favorites
- Likes
- User-published notes
- Profile counts and visible profile context

## Critical Pitfall: Hidden Tab DOM

Xiaohongshu mounts content for `笔记`, `收藏`, and `点赞` in the DOM at the same time, then hides inactive tabs with CSS. Because of this, `document.body.innerText` can contain text from all three tabs, including stale empty states such as `你还没有收藏任何内容哦` or `你还没有赞过任何内容哦`.

Do not use `document.body.innerText` to decide whether another tab is empty while you are still on the current tab. Seeing a hidden tab's empty-state text only proves that the hidden node exists; it does not prove the tab has been opened, rendered, scrolled, or collected.

Correct sequence for each tab:

1. Click `笔记`, `收藏`, or `点赞`.
2. Wait 3-5 seconds for SPA rendering.
3. Re-fetch the accessibility snapshot.
4. If snapshot content conflicts with the expected tab, take a screenshot and verify the visual active pill.
5. Record active-tab evidence for the status envelope: selected tab text/class, screenshot-visible active pill, or container/source marker.
6. Extract only visible cards from the active tab container. Prefer DOM geometry (`getBoundingClientRect()`) and the main content area over page-wide text.
7. Scroll repeatedly to trigger the virtual list.
8. Verify the active tab and visible content before extraction or emptiness judgment.

## Navigation Path

1. Go to `https://www.xiaohongshu.com/explore`.
2. Click "Me" in the bottom navigation bar to enter the personal profile. If the standard click does not work, use the JavaScript text-match fallback from `README.md` with the exact visible text `我`.
3. Key: after clicking, the URL may still be `/explore`, but the page content has switched. Confirm by the page title changing to "Username - Xiaohongshu".
4. On the personal profile, switch content by clicking the visible tabs: `笔记`, `收藏`, `点赞`. Use normal `agent-browser click` first; if it fails, use JavaScript text-matching click. Do **not** switch tabs by manually opening `?tab=fav` or `?tab=liked` URLs - repeated direct tab URL navigation can trigger Xiaohongshu CAPTCHA/risk checks.
5. After each tab click, wait 3-5 seconds, re-fetch the accessibility snapshot, then scroll down repeatedly to trigger the virtual list before deciding what content exists. Initial visible content may still show the previous tab until the SPA finishes rendering and the list loads.

PC web may expose counts such as following, followers, and total likes/saves on the profile header. In observed sessions it did not expose a stable clickable following-list anchor. Record visible counts as profile context, but do not require a `follows.json` account list for Xiaohongshu unless a real list is visibly reachable.

## Security Verification Handling

Observed safe path: opening `https://www.xiaohongshu.com/explore`, taking a fresh interactive snapshot, clicking the visible `我` entry, waiting 3-5 seconds, and verifying with URL/title/snapshot should normally enter the personal profile without a security challenge. This remained safe in testing after visiting Taobao, Amazon, and X in the same Chrome session.

Do not treat a simple visible click on `我` as inherently risky. If security verification appears after that click, treat it as a session/platform challenge, not as evidence that the click path is wrong.

If the page shows text such as `安全验证`, `请选择最符合描述的两张图片`, `验证`, or image-selection prompts:

1. Stop Xiaohongshu collection immediately.
2. Do not click challenge images, `换一换`, `验证`, close, refresh, or retry the same profile entry.
3. Do not switch to direct profile URLs, `?tab=fav`, `?tab=liked`, or note URLs as a workaround.
4. Write the relevant Xiaohongshu status envelopes as `challenged` with evidence from the visible security prompt.
5. Continue with other platforms or ask the user to complete verification manually.

Do not use `document.body.innerText.slice(...)` as a normal Xiaohongshu reading method. In testing, this did not by itself trigger a challenge, but it mixes hidden tabs, background feeds, modals, footer text, and security prompts, and it encourages whole-page extraction. Use accessibility snapshots, screenshots, active-tab classes, and scoped visible-container DOM geometry instead. A minimal page-text check is acceptable only as a last-mile challenge detector, not as collection evidence or profile data.

## Note Detail Navigation

Opening note details is allowed and often necessary for useful profile collection. The safe path is to open a note from inside the already-rendered Xiaohongshu page by clicking the visible card cover or visible title. Observed safe sources include the discovery feed, the user's own `笔记` grid, and the `收藏` grid. A successful in-page click changes the URL to `/explore/{note_id}?xsec_token=...&xsec_source=pc_feed|pc_user|pc_collect` and opens the detail view without triggering risk control.

The risky path is URL construction. Xiaohongshu note cards can expose multiple links for the same visible note. Some DOM anchors are hidden, zero-size, or bare note URLs such as `/explore/{note_id}`. Opening or constructing a bare note URL can redirect to a 404/security page with error code `300031` and the message `当前笔记暂时无法浏览`.

Safe rule: open notes by clicking the visible card cover image or visible title inside the page. Do not manually construct note URLs from note IDs. Do not use `agent-browser open` on a bare `/explore/{note_id}` URL extracted from the DOM.

When extracting note links for later use:

1. Prefer the exact `href` from a visible cover/title anchor, not the first or outer anchor inside a card.
2. Require the URL to contain `xsec_token=` before treating it as a reusable note URL.
3. Treat empty-text anchors and bare `/explore/{note_id}` links as unsafe navigation targets.
4. If the task is to read the note now, click the visible card element instead of opening the href.
5. If the 404/security page appears, stop retrying that note, go back to the feed/search page, and continue with another visible card. Do not refresh repeatedly or try to bypass the check.

Useful visible-entry selectors, if a selector is needed after a fresh snapshot: `a.cover`, `a.title`, or a specific accessible title link from the snapshot. Prefer `agent-browser click` on the visible title/cover over JavaScript navigation.

## Tab Collection Rules

- Collect `笔记`, `收藏`, and `点赞` separately. Treat them as separate content sources even though they live on the same profile page. Never skip a tab based on text observed while another tab is active.
- A successful click result does not guarantee that Xiaohongshu's client state changed. After each tab click, verify the switch before extracting data. Prefer the accessibility snapshot because it reflects visible elements; if the visible item list is unchanged after clicking, waiting, and scrolling, retry the click with the JavaScript text-match fallback from `README.md`.
- If DOM inspection is needed, check visible state rather than page-wide text. Useful signals include the active/selected class near `.reds-tab-item`, or a feeds/waterfall container whose `getComputedStyle(el).display !== 'none'` and `offsetHeight` indicate it is visible.
- Extract content only from the visible tab container or from accessibility nodes whose geometry is inside the visible main content area. Do not bulk-extract from `document.body.innerText`; it mixes hidden `笔记`, `收藏`, and `点赞` content.
- Accessibility snapshots can still list hidden/off-screen cards from other tabs. If this happens, use a screenshot and a geometry filter. Example rule: keep card/title anchors whose bounding boxes are inside the viewport and to the right of the sidebar, and whose href/source matches the active tab (`pc_collect`, `pc_like`, or profile notes) when available.
- For `收藏` and `点赞`, prefer records that satisfy all available signals: active tab verified, card bounding box visible inside the main grid, and URL/source markers such as `pc_collect` or `pc_like` matching the active tab. If one signal is unavailable, say so in `collection_notes` and keep the stricter visible-container filter.
- Only record a tab as empty when all conditions are true: the tab was clicked, the switch was verified, the page rendered for 3-5 seconds, multiple scroll attempts completed, and the empty-state text is visible in the active tab's visible container or snapshot.
- If CAPTCHA, QR login, or other risk checks appear, pause for the user or skip the platform. Do not keep refreshing, direct-opening tab URLs, or attempting to bypass the check.

## Note Detail Extraction

When details are useful, open a bounded number of visible notes from the active tab or feed by clicking their visible cover/title. Detail opening is not itself a reason to mark a tab `partial`.

When opening a note, the background profile/feed can remain mounted and appear in the snapshot together with the detail view. Restrict detail extraction to the active detail container: visible title/body text, author, tags, posted date if visible, like/save/comment counts, and top comments if needed.

Do not extract profile-grid titles from the background as if they were part of the opened note. Treat the background grid/feed as off-limits while a detail view is open. If the detail view is visually open but hard to identify in the snapshot, take a screenshot and use visible coordinates or DOM classes around the open overlay/detail panel before saving any note content.

Use browser Back or the visible close/back control to return from a detail page to the originating feed/profile tab, then re-snapshot before clicking another note. Do not click like, collect, follow, comment input, send, or reply controls during profile collection unless the user explicitly asks.
