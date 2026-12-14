Use it for a reading in a known range, such as storage, seats or a battery. For a task on its way to the end use Progress, and for one reading drawn as a dial use Gauge.

The parts are named after ui-sdk: `t0Meter`, `t0MeterLabel` and `t0MeterValue`. `t0Meter` draws its own track and indicator after the content you give it, so write only the label and the value inside it. Name the meter with `t0MeterLabel`, or with `aria-label` on the root when it has no visible label. `value` is required. An empty `t0MeterValue` shows the formatted value, and content you put in it replaces that.

Set `low`, `high` and `optimum` to color the bar, in the unit of `value`. They work as in the HTML `<meter>` element. For usage, where less is better, write `[low]="75" [high]="90" [optimum]="0"`: the bar warns above 75 and is critical above 90. For a battery, where more is better, set `optimum` to `max`: the bar warns below `high` and is critical below `low`. Without `optimum` the best value is halfway between `min` and `max`, and the part that holds it is the good one. So always write `optimum` when you set `low` and `high`.

Say the level in words as well, since a screen reader does not read the color. `#meter="t0Meter"` gives `meter.level()`, which is `good`, `warning` or `critical`.

`format` takes `Intl.NumberFormat` options or a function. The default is the percentage between `min` and `max`. For `120 GB` write `[format]="{ style: 'unit', unit: 'gigabyte' }"`.

Use `t0MeterTrack` and `t0MeterIndicator` only under a ui-sdk `uiMeter` root, when you need classes on them. They have no levels there.
