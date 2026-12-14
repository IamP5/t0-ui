Use it for a count per day over months, such as commits, runs or logins, where people look for the busy and the quiet times. For the trend of a value use a chart or Sparkline, and to pick a date use Calendar.

Put `t0ActivityHeatmap` on an empty `div` and bind `data`, an object from the date to the count: `{ '2026-05-04': 3 }`. The dates are strings of year, month and day, and not `Date` objects. Leave out the days with no activity. `label` is required and names the grid for a screen reader. The component draws the months, the weekdays, the legend and the tooltip, so add none of them.

Set `from` and `to` to draw a fixed time such as a year. Set them also while the data loads and bind `{}`, and the grid keeps its place.

The levels are quarters of the highest count among the days on show. When one day can be far above the others, or when two heatmaps stand side by side, set `[thresholds]="[1, 5, 10, 20]"`, the counts where levels 1 to 4 start.

The default text of a day is "3 on May 4, 2026", in English. For a unit or another language, set `[getDayLabel]` to a function that takes `{ date, count, level }` and returns a string, and set `[legend]` to two words. `[legend]="false"` takes the legend away.

A year is about 830 pixels wide. In a narrower place the weeks scroll and the last ones show first, so put no scroll container around it.

Change the color with `class="[--heatmap-color:var(--color-emerald-600)] dark:[--heatmap-color:var(--color-emerald-400)]"` and the size of a day with `class="[--cell-size:--spacing(4)]"`. Take a color with enough contrast on the background in light and in dark, which the chart colors of many themes lack. A press on a day does nothing but show its text on a touch screen. To show the details of a day, list them beside the heatmap.
