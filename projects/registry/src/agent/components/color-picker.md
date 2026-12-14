Use it to choose any color, such as a brand or a theme color. For a choice between a few fixed colors use `t0ColorPickerSwatches` alone inside the picker, or Radio Group when each color needs a text beside it.

Put the parts you need inside `t0ColorPicker`. An area needs its `t0ColorPickerAreaThumb`, and each `t0ColorPickerSlider channel="hue"` its `t0ColorPickerSliderThumb`. The elements stay empty. Set `channel` on every slider and on every `t0ColorPickerChannelInput`. The channels belong to the `space` of the picker: `hue`, `saturation` and `brightness` in `hsv`, the default, `lightness` for brightness in `hsl`, `red`, `green` and `blue` in `srgb`, and `lightness`, `chroma` and `hue` in `oklch`. `alpha` is in each.

Name the picker: set `aria-label`, or put it in a `t0Field` with a `t0FieldLabel`. Set `aria-label` on each `t0ColorPickerInput` and on `t0ColorPickerSwatches` too. The thumbs, the number fields and the presets have names in English.

The value is a CSS color as a string. Set `defaultValue`, or bind `[(value)]`. It changes on every step of a drag, so save in `(valueCommit)`. `format="hex"` writes hex in any space. When `format` changes, the value stays as it is until the next edit, so set it too: `formatColor(parseColor(value), format)` from `@ui-sdk/angular/color`.

In `space="oklch"`, and with `x` or `y` on the area, put `<canvas t0ColorPickerAreaCanvas></canvas>` in the area before the thumb. Without it the area is empty.

For a popover, put `t0Popover` inside `t0ColorPicker`, and never the picker inside the popover when the trigger shows the color. Show the color in the trigger with `<span t0ColorPickerSwatch size="sm"></span>`.

`t0ColorPickerEyeDropper` hides itself where the browser has no EyeDropper API. Do not check for the API yourself. Put it beside a `t0InputGroup`, not inside one.

Give `t0ColorPicker` a width, such as `class="max-w-64"`, and the area a height with `h-*`. The thumb of the area is half outside it at an edge, so leave 16 pixels beside it where an element clips.

Use `[formField]` on `t0ColorPicker` with Signal Forms. `readonly()` of the form is not passed on: write `[readOnly]="team.color().readonly()"` beside it. Set `name` to submit the color with a native form.
