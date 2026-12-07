Put a t0 control inside `t0Field`: `t0Input`, `t0Textarea`, a `t0Select`, `t0Checkbox` or `t0Switch`. The field gives it the label as its name, and the description and the error as its description. `t0FieldControl` is for a native control that t0-ui does not ship, such as a `<select>`, and an agent cannot fill it.

`t0FieldError` has no `errors` input. Write the message as its content, as the example does, or leave it empty to show the browser's own message. It shows only while the field is invalid and not disabled. `t0Field` has no `role="group"`, unlike shadcn/ui. Group fields with `fieldset[t0FieldSet]`, which its `legend[t0FieldLegend]` names.

For a choice card, wrap a whole `t0Field` in `label[t0FieldLabel]` and use `t0FieldTitle` for the title inside it. A click anywhere on the card then toggles its checkbox or switch. `t0FieldSeparator` draws a line between two sections of a `t0FieldGroup`. Words inside it, such as "Or continue with", sit on the line.
