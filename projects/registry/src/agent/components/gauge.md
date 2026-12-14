Use it for one reading in a known range that stands alone, such as a score or a load. To compare several readings use Usage Meter, and for a task on its way to the end use Progress.

`t0Gauge` draws the dial itself. Write a `t0GaugeValue` and a `t0GaugeLabel` inside it, and they sit in the middle. Name the gauge with `t0GaugeLabel`, or with `aria-label` on the root when it has no visible label. `value` is required. An empty `t0GaugeValue` shows the formatted value, and content you put in it replaces that. Keep it short: a long text runs over the line.

`shape` is `arc`, `half` or `ring`. `size` is `sm`, `default` or `lg`, and sets the width and the text of the value. A `sm` gauge has room for the value alone, so give it an `aria-label` in place of a `t0GaugeLabel`.

`low`, `high` and `optimum` color the line, as in Usage Meter: for a reading where less is better write `[low]="75" [high]="90" [optimum]="0"`. Say the level in words as well, with `gauge.level()` of `#gauge="t0Gauge"`.

A gauge below the screen sweeps up from zero when it scrolls into view, with no code of yours. To count along with the line, put `<span t0CountUp [value]="score()" [start]="gauge.entered()"></span>` inside `t0GaugeValue`. `t0CountUp` is in `@/lib/text`.

Change the color of one gauge with `class="[&_[data-slot=gauge-indicator]]:stroke-chart-2"` on `t0Gauge`.
