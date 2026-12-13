Give the group an `aria-label` and each toggle a `value`. The group's value is always an array of the pressed values, also without `multiple`. A toggle's own `pressed` and `defaultPressed` do nothing inside a group.

`variant`, `size` and `spacing` go on the group and reach every toggle. `[spacing]="0"` joins the toggles into one bar. A toggle's own `variant` and `size` count only when the group sets none.

`[formField]` binds the group to a field that holds a string array. The field is touched when focus leaves the group. The group submits no value with a native form.

For a pressed background that glides from toggle to toggle, write one `<span t0ToggleGroupIndicator></span>` as the first child of the group. It must be the first child, or a joined group loses the corners of its last toggle. It works while one toggle is pressed at a time, and is off with `multiple`. For another color of the pressed toggle write both halves: the background on the indicator, such as `class="bg-primary"`, and on every toggle its text color and no background under the mouse, `class="data-pressed:text-primary-foreground data-pressed:hover:bg-transparent"`. With only the first, the label cannot be read. Set `[deselectable]="false"` when one toggle always has to be pressed. For a single choice in a form use Segmented Control, whose value is one string.
