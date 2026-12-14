Use it for a quantity, a price, a percent or a measurement. The item is `number-field` and its parts are named `NumberInput*`. For a number that is an id or a code, such as a postal code, use Input.

Write `t0NumberInput` around `t0NumberInputGroup`, and an `input t0NumberInputControl` inside the group. The two step buttons, `t0NumberInputDecrement` and `t0NumberInputIncrement`, are optional and stand where you write them. Leave them empty: they bring their icon and the names `Decrease` and `Increase`. Set `aria-label` to translate a name.

Name the field: put it in a `t0Field` with a `t0FieldLabel`, or set `aria-label` on the control. An agent finds the field by that name and sets it with `setValue` and a number. The step buttons belong to the field, so several fields may each have a button named `Increase`.

The value is a number or `null`, never a string. Set `min`, `max` and `step` on `t0NumberInput`. For money, percents and units pass `Intl.NumberFormat` options to `[format]`, from a field of the class. Do not write the symbol beside the number yourself. `0.15` is 15% in a percent format.

Bind `[(value)]` to follow every step. Use `(valueCommit)` to save, because it runs once when a press, a drag or the typing ends.

For a label that people drag to change the number, put `t0NumberInputScrubArea` around the `t0FieldLabel`, inside `t0NumberInput`, with an empty `<span t0NumberInputScrubAreaCursor></span>` after the label.

Number field does not support `[formControl]` or `ngModel`. Use Signal Forms with `[formField]` on `t0NumberInput`, and set the bounds with `min()` and `max()` in the form, because Angular refuses `[min]` next to `[formField]`. Or bind `[value]` and `(valueChange)`. `readonly()` of the form is not passed on: write `[readOnly]="order.guests().readonly()"` beside `[formField]`. Set `name` to submit the plain number with a native form.
