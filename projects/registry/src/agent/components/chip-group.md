Use it for filters that a person turns on and off, such as topics, kinds or tags. For one choice in a form use Segmented Control or Radio Group, and for a label that nobody presses use Badge.

Give the group an `aria-label` and each chip a `value`. The value of the group is always an array, also without `multiple`. An agent finds the group by its name and selects with `setValue`.

Write the check yourself, as a direct child of the chip: `<svg lucideCheck data-show="selected" />`. The chip makes room for it when it is selected, so write it with no `@if`. Add `<svg lucideCar data-show="idle" />` beside it to show an icon until then. The chip then keeps its width, which is better in a row that must not move. Do not center chips that have only the check, because every chip in the row moves when one opens.

Do not put a button in a chip, such as one that removes it: a button cannot hold another. `pressed`, `defaultPressed` and `focusableWhenDisabled` do nothing inside a group.

`[formField]` binds the group to a field that holds a string array. The group submits no value with a native form.

For another color of the selected chip write four classes: `data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary`.
