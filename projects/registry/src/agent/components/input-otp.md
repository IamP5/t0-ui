Write the groups, slots and separators in an `<ng-template>` inside `t0OTPInput`. The ui-sdk root is a component, so it renders inside the t0 part, and slots written as plain content would not find it. Give each `t0OTPInputSlot` its `[index]` from 0, and render as many slots as `maxLength`, which is 6 unless you set it. A `t0OTPInputSeparator` draws a dash unless you give it content.

The slots are a picture of one input. Name that input with `aria-label`, `aria-labelledby` or a `t0FieldLabel` around it. Other attributes on `t0OTPInput`, such as `id` and `aria-invalid`, stay on the part and do not reach the input, so mark a rejected code with `[invalid]` on the `t0Field` around it, and add `aria-invalid="true"` to each slot to draw it.

`pattern` is `digits`, `letters`, `alphanumeric` or a regular expression that one character must match. With `[formField]`, set the length with `maxLength()` in the form schema, because Angular refuses `[maxLength]` beside `[formField]`. A `pattern()` rule of the schema is a rule for the whole code, so it validates the form and does not filter what is typed.

An agent may fill and clear the code and never reads it.

Raise a count and bind it to `[shake]` each time your code refuses the code, as `t0Field` does. Inside a `t0Field`, bind it on one of the two. A typed character pops in its slot: do not add an animation to the slot.
