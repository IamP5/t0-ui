Calendar draws the whole month itself: Previous and Next, the heading, the weekday headers and the days. Write one element, `<div t0Calendar aria-label="Date"></div>`, and bind `[(value)]`. Dates are ISO strings such as `"2026-10-16"`. `mode="multiple"` takes a sorted array of them and `mode="range"` takes `[start, end]`.

Name every calendar with `aria-label`. The name and a `class` you pass land on the calendar one element below the `t0Calendar` element, which stays out of the layout, so style the calendar through `class` and not through a selector on the host.

`captionLayout="dropdown"` shows month and year selects in place of the heading. Give `min` and `max` with it: the year select lists the years between them, and ten either side of the year shown without them. `buttonVariant` takes a button variant for Previous and Next. `[months]="2"` shows two months side by side.

To draw a day yourself, put an `<ng-template let-cell>` inside the calendar with `t0CalendarDay` on a `<td>`, and import `CalendarDay`:

```html
<div t0Calendar aria-label="Fares" class="[--cell-size:--spacing(11)]">
  <ng-template let-cell>
    <td t0CalendarDay #day="t0CalendarDay" [value]="cell.date">
      {{ day.state().label }}
      <span>{{ fare(cell.date) }}</span>
    </td>
  </ng-template>
</div>
```

`--cell-size` sets the size of a day, and `--cell-radius` its corner.

The weeks fade and slide in when the month changes, and while a key is held down the months change at once. Put `data-motion="none"` on the `t0Calendar` element to change the month at once. Do not add an enter animation of your own to the calendar's weeks.
