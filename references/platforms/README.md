# Platform Navigation Reference

Use this directory for platform-specific browser collection and product-research guidance. Read this `README.md` once before platform collection or marketplace search, then read only the files for the platforms being accessed.

**Core principle: Navigate like a human user. Prefer clicking buttons, links, tabs, menus, and in-page route controls. URL navigation is a last resort.** Platform UIs change frequently, hard-coded URLs can break at any time, and direct URL jumps or guessed route patterns can trigger risk-control checks. The location of the personal account entry point varies by platform (it may be called "Personal Center", an avatar, "My Account", a sidebar, etc.) - find it on the page yourself. Do not guess route URLs.

Use the provider selected through `references/browser-connection.md`. In this directory, **snapshot** means a fresh page-state capture from that provider, not a required command name. A click target may be a Browser locator/node, a Computer Use accessibility element/coordinate, or an `agent-browser` ref; derive it from fresh state and never carry it across a UI change.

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
2. Capture fresh page state to inspect visible controls, account entry points, menus, sidebars, and tabs.
3. Derive one unambiguous interaction target and click the visible button/link/tab a human user would use.
4. Wait only as needed for a concrete render or route transition.
5. Capture fresh state again and confirm that the visible title, selected tab, page text, or structure changed as expected.

Only use direct URL navigation when click-based navigation and the selected provider's documented interaction fallback have both failed, or when the platform-specific file explicitly lists a fallback URL. If a fallback URL causes CAPTCHA, QR login, login expiry, or suspicious-activity checks, stop using that URL path and return to visible in-page navigation.

### Don't Just Check the URL After Clicking

Many modern web apps use SPA (Single Page Application) architecture - after clicking a button, the URL may not change but the page content has already updated. For example on Xiaohongshu: after clicking "Me" in the bottom navigation bar, the URL may still be `/explore`, but the page title changes from "Xiaohongshu - Your Life Interest Community" to "Username - Xiaohongshu" and the content switches to the personal profile.

**Correct approach**: After each click, capture fresh visible page state and judge success by changes in the page title, page text, selected state, or structure. Do not rely solely on the URL.

### Keep Refs Fresh and Extraction Scoped

Interaction targets are valid only for the state that produced them. A locator, node id, accessibility index, ref, or coordinate can point to a different control after navigation or re-render. Capture fresh state before clicking, and never carry targets between pages, tabs/windows, or long waits.

Do not extract from the whole page. Right rails, footers, hidden tabs, recommendations, and modals can appear in DOM or accessibility state. Limit extraction to the main content region, selected tab, current modal/detail container, or visible cards/rows. When state conflicts with what you expect, use the selected provider's visual or scoped visibility checks before deciding what to save; write `partial` if the provider cannot isolate the active content safely.

If screenshot inspection is needed, save it as a debug artifact, not as profile data. Prefer `<skill-root>/.tasteprint/debug/` or a temporary directory, and mention only the navigation/visibility fact it confirmed.

### Fallback for Tab Switching

Tabs on a page (e.g., "Notes", "Favorites", "Likes") are sometimes not standard clickable links or buttons - they may have no stable accessibility ref or the click may not change visible content. In that case, try in the following order:

1. **Try the normal visible click first** - derive the text/tab target from fresh state, confirm it is unambiguous, and click once.
2. **Use the provider's documented interaction fallback** - for example, a more stable scoped Browser locator, a visible DOM/vision action, a fresh Computer Use screenshot and coordinate, or an `agent-browser` fallback allowed by its loaded skill. Do not invent JavaScript or another provider's API.
3. **Try an exact fallback URL** - only if the provider fallback also fails and the platform file lists that URL.

This strategy applies beyond just Xiaohongshu. You may encounter similar issues with the time filter on Taobao's "Items I've Bought" page, tab switching within Bilibili's favorites folders, and so on.

### Explore the Page Rather Than Guessing URLs

After entering a platform, don't construct URLs from imagination (e.g., guessing paths like `/user/profile`). The correct approach is: start from the platform's homepage, find the personal account entry point (usually an avatar, "My Account", "Personal Center", etc.), click in, observe the page structure, and then find the entry points for orders, favorites, follows, and other sub-pages from there. If a sub-page entry is not obvious, explore the sidebar, dropdown menus, and various tabs further.

## General Notes

- **Use the selected provider consistently**: Follow `references/browser-connection.md` and `references/browser-guidelines.md` before opening any platform. Honor an explicit surface choice and keep the verified provider/profile identity context for the platform.
- **Check login before collection**: After the user authorizes platforms, check each platform's login state before collecting data. If a platform is not logged in, leave its login page open and ask the user to log in in the browser or choose to skip it. If other platforms still need checking, open them in new tabs so the pending login page is not overwritten. Recheck once after the user logs in.
- **Navigate by clicking first**: After entering a platform, find the personal account entry point on the page (avatar, "My Account", sidebar, etc.), then navigate to sub-pages by clicking within the page. Avoid URL jumps because they can break session state or trigger risk controls. Fallback URLs are only for when click navigation fails.
- **Use state, action, state as the default loop**: Capture current state, act on one visible unambiguous target, then capture fresh state to confirm success before extracting data or acting again.
- **Verify actions after each operation**: After each click or navigation, re-fetch the page content to confirm success. Do not rely solely on the URL - many SPA pages don't change the URL when switching content.
- **Record collection status**: Every data type must end as `collected`, `empty`, `partial`, `login_required`, `challenged`, `inaccessible`, or `unsupported` with brief evidence. Do not treat failed collection as empty data.
- **Write status immediately**: After each data-type attempt, write the envelope before continuing. If you extracted some records but pagination, scrolling, or a command timeout prevents completion, write `partial` with the records you already have.
- **Use only documented provider fallbacks**: If a standard click fails, refresh state and use the fallback allowed by the selected provider's current skill. Do not guess JavaScript, selectors, app indices, coordinates, or another provider's commands.
- Access platform pages through their desktop-web experience first; information density is usually higher.
- If a login prompt, CAPTCHA, QR code, or 2FA appears during collection, pause for the user to complete it in the browser or choose to skip. Do not bypass it automatically.
- Some platforms' "footprint" and "browsing history" features may require the user to have them enabled manually - skip that dimension if inaccessible.
- When collecting content consumption data, keep time spent deep-browsing each piece of content reasonable - extract the topic and conclusion and move on.
