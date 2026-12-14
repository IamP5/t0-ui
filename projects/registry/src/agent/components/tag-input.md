Use it for a list of short values that people type, such as topics, labels or email addresses. The parts are named as ui-sdk's `TokenInput`. To choose from a fixed list use Combobox with chips, and for one line of text use Input.

Set `createToken` on `t0TokenInput`, a function that makes a token of typed text: `(text) => ({ type: 'tag', value: text.toLowerCase(), label: text })`. Enter, a comma, a paste that holds one and leaving the field then make tags. Return `null` for text that is not valid, and the text stays. Without `createToken` the field holds text and Enter submits the form.

Name the field: put it in a `t0Field` with a `t0FieldLabel`, or set `aria-label` on `t0TokenInputEditor`. The placeholder is not a name.

Write the template of a token as `<span *t0TokenInputTokenDef="let token" t0TokenInputToken>`, beside the editor and not inside it. Put `class="truncate"` on the label. `t0TokenInputTokenRemove` goes on a `span`, not a `button`. It is hidden from assistive technology, because Backspace removes a tag.

The value is an array of strings and tokens. Read the tags with `value.filter((part) => typeof part !== 'string')`. Do not change it in `(valueChange)` to make tags: `createToken` does that and keeps the caret and undo.

Use `[formField]` on `t0TokenInput` with Signal Forms. `readonly()` of the form is not passed on: write `[readOnly]="post.topics().readonly()"` beside it.

The motion needs nothing from you. Do not put `t0Presence` or `animate.leave` on a token, because the editor takes it out of the text at once.
