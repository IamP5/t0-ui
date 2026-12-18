Use it beside a number, in a card, a table or a line of text, to show how the number got there. It has no axis and no tooltip. Use Chart when a reader has to read a value off it, and Progress for a share of a whole.

Write it on an empty element, `<span t0Sparkline [data]="values"></span>`, with the values from the oldest to the newest. Always write the number itself as text beside it.

It is hidden from screen readers unless you set `label`. Set one where the sparkline says something the text does not, and say the trend and not the shape: "Revenue in the last 12 weeks, going up". Do not write `aria-label` or `role` on it.

`variant` is `line`, `area` or `bars`. Use bars for counts per day and a line for a level, such as a price. The color is the color of the text, so set `text-chart-1`, `text-muted-foreground` or another text color. Size it with classes, such as `h-10 w-32`. `w-full` stretches it to its container.

Each sparkline uses its whole height for its own values. In a list where rows are compared, set the same `min` and `max` on every one.

It draws itself once when it scrolls into view. Add no motion of your own.

Set `interactive` where a reader should read past values, as in a stock app: a cursor follows the pointer and the arrow keys, and `activeIndex` says which point is under it, or `null`. Bind `[(activeIndex)]`, or read `activeValue()` through `#spark="t0Sparkline"`, to show that value in a headline, such as with `t0AnimatedCounter`. Give it a `label`, `labels` for the points, such as dates, and `format` for the values, because a screen reader says them. Leave it off for a sparkline in a table row or a line of text.
