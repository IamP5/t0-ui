Slider draws its control, track, indicator and thumbs itself, one thumb for each number in its value. Pass a number for one thumb, or an array such as `[defaultValue]="[20, 80]"` for a range. With no value it has one thumb at `min`, where shadcn's draws two.

Name every slider. `aria-label` on a slider with one thumb names that thumb. On a range it names the group, and `[thumbLabels]="['Minimum price', 'Maximum price']"` names each thumb in order. Inside a `t0Field`, the `t0FieldLabel` does the work of `aria-label`.

To show the value over a thumb, write `<span *t0SliderTooltip="let value">{{ value }}%</span>` inside the slider and import `SliderTooltip`. Do not place a `t0Tooltip` on it. Screen readers skip the bubble, so set `format` on the slider to give the thumb the same text.

To show how items are spread over the scale, put `<div t0SliderHistogram [values]="prices" [bins]="30"></div>` inside a horizontal slider and import `SliderHistogram`. Pass the raw numbers, not counts. The bars are hidden from screen readers.

The thumb glides to a value that a key or your code sets, and to a press on the track. It stretches past an end during a drag and springs back, and a finger that goes up or down on it scrolls the page. Add no motion or `touch-action` of your own. Write `class="[--slider-glide:0s]"` on a slider that your code moves many times per second.
