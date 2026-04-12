# Claudio Notes

## Debugging lessons

- **Check visibility before assuming state is broken.** When something "disappears", add console logs to confirm whether the state is actually wrong or the element is just hidden. Here: `pinTab` was working the whole time — the pinned section had `display: none` in CSS and was never becoming visible.

- **`style.display = ''` does not override a CSS rule.** Setting an inline style to empty string removes the inline style, but the stylesheet rule still applies. Use `style.display = 'block'` to explicitly override it.

- **Inconsistent mutation patterns cause subtle bugs.** Mixing in-place mutation (`splice`, `push`) with reassignment (`filter`) across state functions makes references go stale in unexpected ways. Prefer one pattern — immutable updates (`find` + `filter` + spread) are easier to reason about and test.

- **Console logs on state entry points reveal the truth fast.** Log the inputs and outputs of the core state function being questioned. If the logs look right, the bug is downstream (rendering, CSS, DOM) — not in the logic.
