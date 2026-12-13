Use it to switch between two to five short options, such as a view, a range or a theme. It is a radio group drawn as a row of buttons. For panels that change with the choice use Tabs, and for several options on at once use Toggle Group.

Give the control a name: set `aria-label` on `t0SegmentedControl`, or put it in a `t0Field` with a `t0FieldLabel`. An agent finds the control by that name and chooses an item with `setValue` and the text of the item. Give an icon-only item an `aria-label`.

Write one `<span t0SegmentedControlIndicator></span>` as the first child. It draws the background of the chosen item and glides when the choice moves, so add no background to a checked item. Without it the choice shows in the color of the text alone. `followHover` on it makes it follow the pointer.

Each `t0SegmentedControlItem` goes on a `button` and takes a `value`, which is a string. Nothing starts chosen unless you set `defaultValue` or bind `[(value)]`, and the value is `null` until then. The arrow keys move the choice, and skip a `disabled` item.

Set `size` on `t0SegmentedControl` to `sm`, `default` or `lg`. The items read it from there. The control is as wide as its items. Add `class="w-full"` to fill the width, and the items share it. `orientation="vertical"` puts the items in a column.

Segmented control does not support `[formControl]` or `ngModel`. Use Signal Forms with `[formField]` on the control, or bind `[value]` and `(valueChange)`. Set `name` to submit the value with a native form.
