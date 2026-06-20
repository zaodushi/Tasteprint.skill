# Conversation Signals

Read this file before editing `<skill-root>/.tasteprint/conversation.json`.

Use conversation signals only for explicit, recommendation-relevant facts the user volunteers during normal chat. Do not launch browser collection or the questionnaire for this path.

## When to Update

Record reusable signals that can affect future recommendations:

- Likes or dislikes: "I like linen shirts", "I hate glossy plastic".
- Ownership or purchases: "I already own AirPods Pro 3", "I bought a 27-inch 4K monitor".
- Avoidance rules: "Do not recommend leather", "I don't want subscription products".
- Stable constraints: "I usually need compact gear because my desk is small".
- Evidence preferences: "I trust long-term reviews more than influencer posts".
- Corrections: "Actually I no longer use Nespresso".

Do not record signals that are only about the immediate task unless the user frames them as recurring. For example, "this time budget is $100" is a current-request constraint, while "I usually stay under $100 for headphones" is reusable.

Do not store general chat transcripts, fleeting task details, private/sensitive facts that are not needed for recommendations, or weak inferences from ambiguous wording.

## File Location

Path: `<skill-root>/.tasteprint/conversation.json`

This file is an overlay for future recommendations, not a replacement for `<skill-root>/.tasteprint/user-profile.md`. Do not sync it into the profile unless the user explicitly asks for a rebuild/sync or the signal satisfies durable profile-update rules during a profile update.

## Schema

If the file does not exist, create it:

```json
{
  "version": 1,
  "last_updated": "2026-01-01T00:00:00+08:00",
  "signals": [
    {
      "id": "chat-20260101-001",
      "timestamp": "2026-01-01T00:00:00+08:00",
      "signal_type": "like | dislike | owns | bought | avoids | constraint | evidence_preference | correction",
      "domain": "optional broad domain, such as ecommerce, content, travel gear, coffee",
      "category": "optional product category",
      "item_or_attribute": "specific product, brand, attribute, material, style, or decision factor",
      "verbatim": "short exact user statement",
      "recommendation_implication": "how future recommendations should use this",
      "durability": "stable | contextual | temporary",
      "confidence": "explicit | possible",
      "status": "active | superseded",
      "superseded_by": null
    }
  ]
}
```

## Maintenance Rules

- Preserve existing active signals.
- Merge obvious duplicates instead of appending near-identical entries.
- Mark contradicted signals as `superseded` and point `superseded_by` to the new signal id when possible.
- If the user asks not to remember something, remove it or mark it `superseded`.
- Keep wording concise and recommendation-useful. Preserve a short exact `verbatim` phrase when it matters.

## Event Log

For meaningful changes, append one compact JSON line to `<skill-root>/.tasteprint/profile-events.jsonl`.

Examples:

```json
{"timestamp":"2026-01-01T00:00:00+08:00","event_type":"conversation_signal_created","target":"chat-20260101-001","reason":"User explicitly said they already own the item."}
{"timestamp":"2026-01-01T00:00:00+08:00","event_type":"conversation_signal_superseded","target":"chat-20260101-001","reason":"User corrected an older preference."}
```
