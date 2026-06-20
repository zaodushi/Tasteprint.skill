# Platform Navigation Reference

Use this directory for platform-specific browser collection and product-research guidance. Read this `README.md` once before platform collection or marketplace search, then read only the files for the platforms being accessed.

**Core principle: Navigate like a human user. Prefer clicking buttons, links, tabs, menus, and in-page route controls. URL navigation is a last resort.** Platform UIs change frequently, hard-coded URLs can break at any time, and direct URL jumps or guessed route patterns can trigger risk-control checks. The location of the personal account entry point varies by platform (it may be called "Personal Center", an avatar, "My Account", a sidebar, etc.) - find it on the page yourself. Do not guess route URLs.

Platforms marked with ⚠️ have no prior agent navigation experience; explore their page structure on your own.

## Platform Files

| Platform | File |
|----------|------|
| Taobao / Tmall | `taobao.md` |
| JD.com | `jd.md` |
| Amazon | `amazon.md` |
| Shopee | `shopee.md` |
| Xiaohongshu | `xiaohongshu.md` |
| Douyin | `douyin.md` |
| TikTok | `tiktok.md` |
| Bilibili | `bilibili.md` |
| YouTube | `youtube.md` |
| Facebook | `facebook.md` |
| X | `x.md` |
| LinkedIn | `linkedin.md` |
| ChatGPT | `chatgpt.md` |

## General Navigation Strategy

The following strategies apply to all platforms, drawn from lessons learned during actual data collection.

### Navigate by Clicks, Not Guessed URLs

Do not infer URL rules from visible pages or construct paths from imagination. Many platforms bind navigation to client-side state, account/session checks, anti-bot heuristics, or one-time route parameters. Jumping directly to guessed URLs such as `/user/profile`, `/orders`, `/favorites`, or query-string tabs can fail silently, show stale content, or trigger CAPTCHA/risk-control flows.

Use this sequence instead:

1. Start from the platform homepage or an already opened platform page.
2. Use `snapshot` to inspect visible controls, account entry points, menus, sidebars, and tabs.
3. Use `click` on the visible button/link/tab that a human user would use, quoting the fresh ref such as `click '@e42'`.
4. Use `wait` briefly for client-side rendering, especially after tab switches or route changes.
5. Use `snapshot` again to confirm that the visible title, selected tab, page text, or DOM structure changed as expected.

Only use direct URL navigation when click-based navigation and JavaScript click fallback have both failed, or when the platform-specific file explicitly lists a fallback URL. If a fallback URL causes CAPTCHA, QR login, login expiry, or suspicious-activity checks, stop using that URL path and return to visible in-page navigation.

### Don't Just Check the URL After Clicking

Many modern web apps use SPA (Single Page Application) architecture - after clicking a button, the URL may not change but the page content has already updated. For example on Xiaohongshu: after clicking "Me" in the bottom navigation bar, the URL may still be `/explore`, but the page title changes from "Xiaohongshu - Your Life Interest Community" to "Username - Xiaohongshu" and the content switches to the personal profile.

**Correct approach**: After each click, re-fetch the page content (snapshot / accessibility tree) and judge success by changes in the page title, page text, or DOM structure. Do not rely solely on the URL.

### Keep Refs Fresh and Extraction Scoped

Element refs are only valid for the current snapshot. A ref can point to a different control after navigation or re-render. Re-snapshot before clicking, and never carry refs between pages, tabs, or long waits.

Do not extract from the whole page. Right rails, footers, hidden tabs, recommendations, and modals often appear in snapshots. Limit extraction to the main content region, selected tab, current modal/detail container, or visible cards/rows. When the snapshot conflicts with what you expect, take a screenshot and use visible geometry or active-tab classes before deciding what to save.

If screenshot inspection is needed, save it as a debug artifact, not as profile data. Prefer `<skill-root>/.tasteprint/debug/` or a temporary directory, and mention only the navigation/visibility fact it confirmed.

### Fallback for Tab Switching

Tabs on a page (e.g., "Notes", "Favorites", "Likes") are sometimes not standard clickable links or buttons - they may have no stable accessibility ref or the click may not change visible content. In that case, try in the following order:

1. **Try standard click first** - attempt to click the text element corresponding to the tab.
2. **Fall back to JavaScript through agent-browser** - if standard click doesn't work, use the JavaScript/evaluate workflow from the loaded `agent-browser` instructions, find the target element by text matching, and trigger a click:
   ```javascript
   document.querySelectorAll('*').forEach(el => {
     if (el.textContent.trim() === 'Favorites' && el.children.length === 0) el.click();
   });
   ```
3. **Try a fallback URL** - if JavaScript also fails, try the fallback URL listed in the platform file, if available.

This strategy applies beyond just Xiaohongshu. You may encounter similar issues with the time filter on Taobao's "Items I've Bought" page, tab switching within Bilibili's favorites folders, and so on.

### Explore the Page Rather Than Guessing URLs

After entering a platform, don't construct URLs from imagination (e.g., guessing paths like `/user/profile`). The correct approach is: start from the platform's homepage, find the personal account entry point (usually an avatar, "My Account", "Personal Center", etc.), click in, observe the page structure, and then find the entry points for orders, favorites, follows, and other sub-pages from there. If a sub-page entry is not obvious, explore the sidebar, dropdown menus, and various tabs further.

## General Notes

- **Use agent-browser for all web operations**: Follow `references/browser-guidelines.md` before opening any platform. Browser work must happen in the user's own headed regular Google Chrome session, opened by the user through their normal launcher; connect with `agent-browser --auto-connect ...`.
- **Check login before collection**: After the user authorizes platforms, check each platform's login state before collecting data. If a platform is not logged in, leave its login page open and ask the user to log in in the browser or choose to skip it. If other platforms still need checking, open them in new tabs so the pending login page is not overwritten. Recheck once after the user logs in.
- **Navigate by clicking first**: After entering a platform, find the personal account entry point on the page (avatar, "My Account", sidebar, etc.), then navigate to sub-pages by clicking within the page. Avoid URL jumps because they can break session state or trigger risk controls. Fallback URLs are only for when click navigation fails.
- **Use click, wait, snapshot as the default loop**: Click the visible control, wait for rendering or route transition, then re-fetch the page snapshot to confirm success before extracting data or clicking again.
- **Verify actions after each operation**: After each click or navigation, re-fetch the page content to confirm success. Do not rely solely on the URL - many SPA pages don't change the URL when switching content.
- **Record collection status**: Every data type must end as `collected`, `empty`, `partial`, `login_required`, `challenged`, `inaccessible`, or `unsupported` with brief evidence. Do not treat failed collection as empty data.
- **Write status immediately**: After each data-type attempt, write the envelope before continuing. If you extracted some records but pagination, scrolling, or a command timeout prevents completion, write `partial` with the records you already have.
- **Try JavaScript when interaction fails**: If standard clicking doesn't work (element has no ref, clicking has no effect), use the JavaScript/evaluate workflow from the loaded `agent-browser` instructions.
- All pages should be accessed via the PC web browser first - information density is higher.
- If a login prompt, CAPTCHA, QR code, or 2FA appears during collection, pause for the user to complete it in the browser or choose to skip. Do not bypass it automatically.
- Some platforms' "footprint" and "browsing history" features may require the user to have them enabled manually - skip that dimension if inaccessible.
- When collecting content consumption data, keep time spent deep-browsing each piece of content reasonable - extract the topic and conclusion and move on.
