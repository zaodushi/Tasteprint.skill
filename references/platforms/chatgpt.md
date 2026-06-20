# ChatGPT

Domain: `chatgpt.com`

## Access Goal

- Recent conversation titles and visible conversation contents (`content.json`)

ChatGPT is a social/domain signal source for this skill, but it is not an e-commerce or public social platform. Do not create empty `purchases`, `cart`, `bought_shops`, `favorites`, `follows`, `bookmarks`, `reviews`, or `footprint` files unless the main skill explicitly asks for exhaustive status files. If exhaustive status is required, mark those non-ChatGPT data types as `unsupported` with evidence such as "ChatGPT PC web exposes chat history, not shopping/orders/follows."

## Navigation Hints

- Start from `https://chatgpt.com/`.
- Confirm login by checking the left sidebar for chat history controls such as `历史聊天记录` / `Chat history`, `新聊天` / `New chat`, or `搜索聊天` / `Search chats`.
- Recent conversation titles are links under the sidebar `最近` / `Recent` or `最近聊天` / `Recent chats` section.
- Click a recent conversation title to open it. The URL changes to `/c/<conversation-id>` and the page title becomes the conversation title.
- After opening a conversation, re-fetch the snapshot to read the visible conversation content.
- Scroll and re-fetch for longer conversations.
- Pause for login, 2FA, or security prompts.

## Collection Notes

- Store extracted conversations in `.tasteprint/raw-data/chatgpt/content.json`.
- Keep records concise: title, topic, short conclusion or preference-relevant takeaway, date if visible, and source URL if safe.
- Do not save entire private conversations as raw dumps. Extract recommendation-relevant signals only.
