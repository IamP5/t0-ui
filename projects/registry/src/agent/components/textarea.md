Name the textarea with a `t0FieldLabel` in the same `t0Field`, or with `aria-label`. It starts at `min-h-16` and grows with its text through `field-sizing-content` in browsers that support CSS `field-sizing`. `autoResize` makes it grow in every browser. Bound either with a `max-h-*` class, past which the text scrolls.

`submitShortcut` is `enter`, with Shift+Enter for a new line, or `mod+enter`, with Enter for a new line. The shortcut emits `(submit)` with the text as `$event.value`. With no `(submit)` listener it submits the form the textarea is in. Without `submitShortcut`, Enter always adds a line.

`[formField]` binds the textarea to a string field of Signal Forms, and marks the field touched when focus leaves. `$event.cancel()` in `(beforeValueChange)` refuses an edit, and the text stays as it was.
