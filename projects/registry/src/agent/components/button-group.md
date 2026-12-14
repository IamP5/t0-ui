Put buttons, inputs, select triggers and `t0ButtonGroupText` straight inside the group: it joins the corners and borders of its direct children by their `data-slot`. A wrapper element between the group and a control breaks the join. Set `orientation="vertical"` for a column. To leave a gap between sets of buttons, nest groups inside one outer group.

The group writes `role="group"`, as shadcn's does, so a screen reader says where the group starts and ends. Give it an `aria-label` that says what the buttons have in common, such as "Mail actions". A `role` you write on the element replaces it.

`t0ButtonGroupSeparator` is a ui-sdk `Separator` and keeps its default, `orientation="horizontal"`, where shadcn's defaults to vertical. In a row, write `orientation="vertical"`. It carries `data-slot="separator"`, where shadcn's carries `data-slot="button-group-separator"`. Buttons with the `outline` variant already draw a border between them, so the separator is for the other variants.

`t0ButtonGroupText` goes on any element, which stands in for shadcn's `render` prop: put it on a `<label for="…">` to name the input beside it.

For a background that glides from button to button under the mouse and the focus, write one `<span t0ButtonGroupIndicator></span>` as the first child of a group whose buttons have `variant="ghost"`. It skips buttons of every other variant, so leave it out of an outline or a filled group. It finds direct children only: with nested groups, write it in the group that holds the buttons. It has no `data-slot`, because the group would join its neighbor to it.

For a split button, join a `t0Button` and a `t0MenuTrigger` of the same variant, with a vertical separator between them, and give the trigger an `aria-label`. To press the group as one, write `class="motion-press not-has-[>[data-slot=button]:active]:[--motion-press-scale:1] *:[--motion-press-scale:1]"` on it. To turn the chevron while the menu is open, write `class="motion-morph group-aria-expanded/button:rotate-180"` on the icon.
