Use it for a date, or a range of dates, that a person types or picks. For a calendar that is always on the page use Calendar. For a time use an Input with `type="time"`.

Write the parts in one `<ng-template>` inside `t0DatePicker`. Without it the parts are not drawn. Put `t0DatePickerInput` in a `t0InputGroup`, with `t0DatePickerClear` and `t0DatePickerTrigger` in a `t0InputGroupAddon align="inline-end"`. Leave the two buttons empty: they draw their icons.

Write no calendar in `t0DatePickerContent`. It draws one by itself. Put only `t0DatePickerPreset` buttons in it, and a footer if there is one. In an `@for` a preset is the only element of the block.

Options go on `t0DatePicker`: `mode`, `min`, `max`, `unavailable`, `months`, `locale`, `name`, `required`, `disabled`, `readOnly`. The value is an ISO date, `null`, or `[start, end]` in range mode. Never pass a `Date`.

For a range write two inputs, with `end` on the second, and give `t0DatePickerContent` the input group as `[anchor]`.

Name the field: put it in a `t0Field` with a `t0FieldLabel`, or set `aria-label` on the input. In a range each input needs its own `aria-label`, and a `t0FieldSet` with a `t0FieldLegend` names the two. The trigger names itself "Choose date" and the date. With more than one picker on a page, give each trigger and each clear button its own `aria-label`.

For a button with no input, set `variant="outline"` on the trigger and write the date as its text. In a `t0Field` write `t0FieldControl` on that trigger, or the label names nothing.

Set `presentation="auto"` to open a sheet on small touch screens.

Date picker does not support `[formControl]` or `ngModel`. Use Signal Forms with `[formField]` on `t0DatePicker`, or bind `[value]` and `(valueChange)`. Text that is no date makes the field red and keeps the old value, so add `validate(path.date, () => this.picker()?.state().invalid ? { kind: 'date', message: 'Enter a valid date.' } : undefined)` with `picker = viewChild(DatePicker)`. Without it the form submits the old date. `readonly()` of the form is not passed on: write `[readOnly]` beside `[formField]`.
