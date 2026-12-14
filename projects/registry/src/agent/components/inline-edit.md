Use it for one short text that people read more often than they change, such as a title or a name in a detail view. In a form that people fill in, use Input.

Write `<button t0InlineEditPreview></button>` and `<input t0InlineEditInput />` inside `t0InlineEdit`. The preview draws the value by itself. Set `value`, `placeholder`, `disabled` and `readOnly` on `t0InlineEdit`, and not on the input.

Give it a name: set `aria-label` on `t0InlineEdit`, or put it in a `t0Field` with a `t0FieldLabel`. The name goes to the field and, with the value after it, to the preview. An agent finds the component by that name and changes the text with `edit`, then `setValue`, then `submit`.

Bind `[(value)]`. It changes once, when the text is saved. Enter saves, Escape cancels, and focus that leaves the field saves. Set `[submitOnBlur]="false"` to make a key or a button decide.

To refuse a text, call `cancel()` on the event of `(beforeValueChange)`. The field stays open. Set `[invalid]` on the `t0Field` around it and show a `t0FieldError`. To save to a server, do it in `(valueChange)`, and set the value back when it fails.

`t0InlineEditSubmit` and `t0InlineEditCancel` are optional buttons after the field. Give one that has only an icon `size="icon"` and an `aria-label`. They keep their place while nobody is editing. Nothing else says that a text can be edited until the mouse is on it, so put an icon in the preview where that is not clear: `<button t0InlineEditPreview><svg lucidePencil class="text-muted-foreground" /></button>`.

To change the size of the text, put the same classes on the preview and on the input, such as `h-12 text-2xl`. With other classes on each, the text moves when editing starts. In a heading, put `t0InlineEdit` on a `span`.

It does not support `[formControl]` or `ngModel`. Use Signal Forms with `[formField]` on `t0InlineEdit`. `readonly()` of the form is not passed on: write `[readOnly]="profile.name().readonly()"` beside it. Set `name` on the input to submit the saved text with a native form.
