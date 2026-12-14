Use it for one exact number from a long range, such as a weight, a height or a time of day. Use `t0Slider` where the place in the whole range matters more than the number, and for a range with two ends. Use `t0NumberInput` where people know the number and type it.

Write `t0RulerSliderTrack` in `t0RulerSlider`, and an empty `div` with `t0RulerSliderIndicator` in the track. The indicator is the slider: give it an `aria-label`, or put all of it in a `t0Field` with a `t0FieldLabel`. An agent finds it by that name and moves it with `setValue` and a number.

The ruler does not write its value. Put `<output uiSliderValue>` from `@ui-sdk/angular/slider` in `t0RulerSlider`, outside the track. Set `format` on `t0RulerSlider` for a unit or a currency. It does not change the numbers on the ruler, which `tickLabel` on the track writes.

One tick is one `step`. Set `majorEvery` so the numbers are round: 10 with a step of 1 or 0.1, 4 with a step of 25, 12 with a step of 5 minutes. Set `largeStep` to `step` times `majorEvery`, or Page Up goes ten steps. Each number is an element, so keep the range under some hundred of them.

Save in `(valueCommit)`. `(valueChange)` runs for each tick that passes.

The track scrolls by itself. Do not put it in an element with `t0Drag`, do not add a transition to it, and put nothing but the indicator in it. The ruler is horizontal with one mark: leave out `orientation`, `thumbAlignment` and `minStepsBetweenThumbs`.

`[(value)]` needs a `signal<number | number[]>`, as `t0Slider` does.
