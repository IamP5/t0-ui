---
title: Calendar
description: A calendar component that allows users to select a date or a range of dates.
links:
  doc: https://ui-sdk.dev/docs/components/calendar
  api: https://ui-sdk.dev/docs/components/calendar#api-reference
---

::preview name="calendar" previewClass="h-96"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/calendar
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Add the `Button` component to your project.

The `Calendar` component uses the `Button` component and the `motion-policy` file. Make sure you have both installed in your project.

```bash
npx shadcn@4.24.1 add @t0/button @t0/motion-policy
```

::step Copy and paste the following code into your project.

::source name="calendar" title="components/ui/calendar/calendar.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Calendar } from '@/components/ui/calendar/calendar';
```

```angular-ts showLineNumbers
@Component({
  imports: [Calendar],
  template: `
    <div t0Calendar aria-label="Date" mode="single" [(value)]="date" class="rounded-lg border"></div>
  `,
})
export class Example {
  protected readonly date = signal<CalendarValue>(toISODate(new Date()) ?? null);
}
```

Dates are ISO strings such as `"2026-12-06"`, with no time or time zone attached, so no date library is needed. `toISODate` and the other date helpers come from `@ui-sdk/core/date`. See the [ui-sdk Calendar](https://ui-sdk.dev/docs/components/calendar) documentation for more information.

## About

The `Calendar` component is built on top of [@ui-sdk/angular/calendar](https://ui-sdk.dev/docs/components/calendar) by [ui-sdk](https://ui-sdk.dev).

## Date Picker

You can use the `t0Calendar` component to build a date picker. See the [Date Picker](/docs/components/date-picker) page for more information.

## Persian / Hijri / Jalali Calendar

The t0 calendar is Gregorian only: ui-sdk's Calendar builds its months from Gregorian dates and has no Persian, Hijri or Jalali grid. A locale can write the names and digits in Persian or Arabic. Add `-u-ca-gregory` to keep the month names in step with the grid, since a locale whose own calendar is not Gregorian would name the heading's month in that calendar:

```angular-html showLineNumbers
<div t0Calendar aria-label="Date" mode="single" [(value)]="date" locale="fa-IR-u-ca-gregory" dir="rtl"></div>
```

## Selected Date (With TimeZone)

A value is a date string, not an instant, so the selected date never shifts by a day between time zones: choosing the 20th always selects `"2026-12-20"`.

The `timeZone` input decides which day is today, the day with `aria-current="date"` that the calendar opens on when nothing is selected. It defaults to the browser's time zone. Set it when today should follow another place, such as the time zone of a booking's venue:

```angular-html showLineNumbers
<div t0Calendar aria-label="Date" mode="single" [(value)]="date" timeZone="America/New_York"></div>
```

**Note:** `timeZone` does not convert the selected value. To turn a `Date` into a value, `toISODate` takes its year, month and day in the runtime's local time zone.

**Why client-side?** The calendar reads today in the browser after it renders, so a page rendered on a server and hydrated in a browser in another time zone shows the same markup on both. Set `today` to pin the date yourself.

## Basic

A basic calendar component. We used `class="rounded-lg border"` to style the calendar.

::preview name="calendar-basic" previewClass="h-96"

## Range Calendar

Use `mode="range"` to enable range selection. The value is `[start, end]`, and `[months]="2"` shows two months side by side.

::preview name="calendar-range" previewClass="h-[42rem] md:h-96"

## Month and Year Selector

Use `captionLayout="dropdown"` to show month and year dropdowns. The year dropdown lists the years from `min` to `max`, or ten either side of the year shown when they are not set.

::preview name="calendar-caption" previewClass="h-96"

## Presets

::preview name="calendar-presets" previewClass="h-[650px]"

## Date and Time Picker

::preview name="calendar-time" previewClass="h-[600px]"

## Booked dates

Pass the booked dates to `unavailable`. They cannot be selected, and stay focusable so keyboard and screen reader users can find them.

::preview name="calendar-booked-dates" previewClass="h-96"

## Custom Cell Size

::preview name="calendar-custom-days" previewClass="h-[560px]"

You can customize the size of calendar cells using the `--cell-size` CSS variable. You can also make it responsive by using breakpoint-specific values:

```angular-html showLineNumbers
<div
  t0Calendar
  aria-label="Date"
  mode="single"
  [(value)]="date"
  class="rounded-lg border [--cell-size:--spacing(11)] md:[--cell-size:--spacing(12)]"
></div>
```

Or use fixed values:

```angular-html showLineNumbers
<div
  t0Calendar
  aria-label="Date"
  mode="single"
  [(value)]="date"
  class="rounded-lg border [--cell-size:2.75rem] md:[--cell-size:3rem]"
></div>
```

The example above draws each day itself, with an `<ng-template let-cell>` inside the calendar and `t0CalendarDay` on a `<td>`:

```angular-html showLineNumbers
<div t0Calendar aria-label="Date range" mode="range" [(value)]="range">
  <ng-template let-cell>
    <td t0CalendarDay #day="t0CalendarDay" [value]="cell.date">
      {{ day.state().label }}
      @if (!day.state().outside) {
        <span>{{ price(cell.date) }}</span>
      }
    </td>
  </ng-template>
</div>
```

## Week Numbers

The t0 calendar has no week number column: ui-sdk's grid renders seven days a week and no cell before them. To show a week number elsewhere, such as in a label beside the calendar, compute it from the value with the date helpers of `@ui-sdk/core/date`.

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="calendar-rtl" direction="rtl" previewClass="h-96"

When using RTL, pass the language to `locale` and set `dir` on the calendar. Month names, weekday headers and day labels follow the locale, and the arrow keys follow the direction:

```angular-html showLineNumbers
<div
  t0Calendar
  aria-label="Date"
  mode="single"
  [(value)]="date"
  captionLayout="dropdown"
  monthFormat="short"
  weekdayFormat="narrow"
  locale="ar-SA-u-ca-gregory-nu-latn"
  dir="rtl"
></div>
```

Dates stay Gregorian whatever the locale. The `-u-ca-gregory-nu-latn` extension keeps the month names Gregorian and the digits Latin, as in the example, and `weekdayFormat="narrow"` writes each weekday header in one letter, since the short Arabic and Hebrew names do not fit a cell.

## Month Change

When the month changes, the new weeks fade in and slide a short way from the side the month is on. A later month comes from the end of the line and an earlier one from the start, whether you use the buttons, the keys, the dropdowns or `[(month)]`. Focus is on the new day at once, so you can go on with the keys. While a key is held down, the months change at once.

With reduced motion the weeks only fade. To change the month at once, set the motion level of the calendar, or of any element around it, to `none`:

```angular-html
<div t0Calendar aria-label="Appointment" data-motion="none"></div>
```

## API Reference

The `t0Calendar` component goes on a `div` and draws the whole calendar: Previous and Next, the heading or the month and year dropdowns, the weekday headers and the days. Name it with `aria-label`. The name and the classes you pass land on the calendar one element below the `t0Calendar` element, which stays out of the layout.

| Input              | Type                                                          | Default    |
| ------------------ | ------------------------------------------------------------- | ---------- |
| `mode`             | `"single" \| "multiple" \| "range"`                           | `"single"` |
| `value`            | `CalendarValue`                                               | -          |
| `defaultValue`     | `CalendarValue`                                               | -          |
| `month`            | `string`                                                      | -          |
| `defaultMonth`     | `string`                                                      | -          |
| `captionLayout`    | `"label" \| "dropdown"`                                       | `"label"`  |
| `buttonVariant`    | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"` | `"ghost"`  |
| `months`           | `number`                                                      | `1`        |
| `pageBy`           | `"month" \| "page"`                                           | `"month"`  |
| `min`              | `string`                                                      | -          |
| `max`              | `string`                                                      | -          |
| `unavailable`      | `DateMatchers`                                                | -          |
| `allowUnavailable` | `boolean`                                                     | `false`    |
| `minDays`          | `number`                                                      | -          |
| `maxDays`          | `number`                                                      | -          |
| `disabled`         | `boolean`                                                     | `false`    |
| `readOnly`         | `boolean`                                                     | `false`    |
| `deselectable`     | `boolean`                                                     | `false`    |
| `locale`           | `string`                                                      | -          |
| `weekStartsOn`     | `number`                                                      | -          |
| `weekdayFormat`    | `"narrow" \| "short" \| "long" \| "two-letter"`               | -          |
| `monthFormat`      | `"narrow" \| "short" \| "long"`                               | `"long"`   |
| `fixedWeeks`       | `boolean`                                                     | `false`    |
| `showOutsideDays`  | `boolean`                                                     | `true`     |
| `today`            | `string`                                                      | -          |
| `timeZone`         | `string`                                                      | -          |
| `controller`       | `CalendarController`                                          | -          |
| `class`            | `ClassValue`                                                  | -          |

| Output                  | Type                     |
| ----------------------- | ------------------------ |
| `(valueChange)`         | `CalendarValue`          |
| `(beforeValueChange)`   | `CalendarValueChange`    |
| `(monthChange)`         | `string`                 |
| `(beforeMonthChange)`   | `CalendarMonthChange`    |
| `(focusedChange)`       | `string`                 |
| `(beforeFocusedChange)` | `CalendarFocusedChange`  |
| `(anchorChange)`        | `string \| null`         |
| `(beforeAnchorChange)`  | `CalendarAnchorChange`   |

A value is a date string such as `"2026-12-06"` or `null` in `"single"` mode, a sorted array of them in `"multiple"` mode, and `[start, end]` or `null` in `"range"` mode. Bind `[(value)]` to control it, or `[(month)]` to control the first month shown, written like `"2026-12"`. Without `month` or `defaultMonth`, the calendar opens on the selected date's month, else today's.

`unavailable` takes dates, `{ from, to }`, `{ weekday: [0, 6] }` for weekends, `{ before }`, `{ after }`, a function, or an array of these. Without `weekdayFormat`, the weekday headers show two letters, like Su and Mo. `locale` defaults to the page's `lang`, then the browser's, and `weekStartsOn` to the locale's first day. A `before` output runs before the change, and `$event.cancel()` keeps the current state.

Set `--cell-size` to size a day and `--cell-radius` to round its corners, in the `class` of the calendar.

The `t0CalendarDay` component goes on a `<td>` inside an `<ng-template let-cell>` in the calendar, and draws one day in place of the default cell. Export it with `#day="t0CalendarDay"` and read `day.state()` for the day's `label`, `selected`, `today`, `outside`, `disabled`, `unavailable`, `rangeStart`, `rangeEnd` and `inRange`. Its content replaces the day's number.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `value` | `string`     | -       |
| `class` | `ClassValue` | -       |

`value` is required: pass `cell.date`.

See the [ui-sdk Calendar](https://ui-sdk.dev/docs/components/calendar#api-reference) documentation for more information.
