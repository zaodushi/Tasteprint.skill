# Manual accessibility review

Use a production build at each listed viewport. Record the date and reviewer beside every completed pass.

## Keyboard and focus

- Traverse header, stage navigation, source filters, rows, comparison, sandbox, inspector, and Audit using only Tab, Shift+Tab, Enter, Space, and arrow keys.
- On tablet and mobile, open the inspector, confirm initial heading focus, cycle past both focus boundaries, close with Escape, and confirm focus returns to the trigger.
- Confirm browser Back and Forward restore stage, selection, filters, comparison, and sandbox state without moving focus unexpectedly.

## Screen reader

- Verify landmarks and heading hierarchy in VoiceOver.
- Confirm source identity is announced in text, trace relationships include relation labels, unknown facts read as `Not captured`, and sandbox updates use a polite live region.
- Confirm archived, derived, and reconstructed artifact statuses are announced wherever they appear.

## Reflow and perception

- Check 200% browser zoom and 320 CSS-pixel width with no two-dimensional page scrolling or clipped controls.
- Check 1440x900, 1280x800, 768x1024, 390x844, and 360x800.
- Check text and non-text contrast, forced-colors mode, reduced motion, long product names, long URLs, and unavailable-media fallbacks.
- Confirm every touch control is at least 44x44 CSS pixels or has equivalent spacing from adjacent targets.

## Motion and content integrity

- With reduced motion enabled, confirm panels no longer translate, scrolling is not smooth, and no staggered trace animation remains.
- Confirm the persistent archived-case label, historical listing warning, reconstruction labels, and non-causal limitation remain visible and understandable.
