Put buttons, inputs, select triggers and `t0ButtonGroupText` straight inside the group: it joins the corners and borders of its direct children by their `data-slot`. A wrapper element between the group and a control breaks the join. Set `orientation="vertical"` for a column. To leave a gap between sets of buttons, nest groups inside one outer group.

The group writes `role="group"`, as shadcn's does, so a screen reader says where the group starts and ends. Give it an `aria-label` that says what the buttons have in common, such as "Mail actions". A `role` you write on the element replaces it.

`t0ButtonGroupSeparator` is a ui-sdk `Separator` and keeps its default, `orientation="horizontal"`, where shadcn's defaults to vertical. In a row, write `orientation="vertical"`. It carries `data-slot="separator"`, where shadcn's carries `data-slot="button-group-separator"`. Buttons with the `outline` variant already draw a border between them, so the separator is for the other variants.

`t0ButtonGroupText` goes on any element, which stands in for shadcn's `render` prop: put it on a `<label for="…">` to name the input beside it.
