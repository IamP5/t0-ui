---
title: Countdown
description: The days, hours, minutes and seconds to a date, with digits that roll.
---

::preview name="countdown" previewClass="h-auto sm:h-72"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/countdown
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/animated-counter
```

::step Copy and paste the following code into your project.

::source name="countdown" title="components/ui/countdown/countdown.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Countdown, CountdownSegment } from '@/components/ui/countdown/countdown';
```

```angular-html
<div t0Countdown to="2027-01-01T00:00:00Z" aria-label="Time until the new year">
  <div t0CountdownSegment unit="days"></div>
  <div t0CountdownSegment unit="hours"></div>
  <div t0CountdownSegment unit="minutes"></div>
  <div t0CountdownSegment unit="seconds"></div>
</div>
```

`to` takes a `Date`, a number of milliseconds or a string. End a string with `Z` or an offset such as `+02:00`. Without one, each visitor counts to the hour in their own time zone.

The clock starts in the browser. A page from a server shows dashes until then. Bind `now` to the time on the server, and that page shows numbers.

## Composition

Use the following composition to build a countdown:

```text
t0Countdown
├── t0CountdownSegment
└── t0CountdownSegment
```

Write a segment for each unit you want, from the largest to the smallest. The first one holds what the units you left out would have: without `days`, 2 days and 5 hours are 53 hours.

The label of a segment comes from the language of the page, and is "day" for one and "days" for two. Text inside the segment replaces it.

## One line

`variant="inline"` writes the time as text, such as `2d 04h 24m`. It takes the size of the text around it. A screen reader hears the long names of the units.

::preview name="countdown-inline" previewClass="h-auto sm:h-72"

## Separators

Put a separator between the segments and hide it from screen readers with `aria-hidden="true"`. `digits` sets the fewest digits of a segment. The size of the numbers is the text size of `t0Countdown`.

A time with colons runs from left to right in Arabic and Hebrew too. Set `dir="ltr"` on `t0Countdown` there, or 04:12:00 reads as 00:12:04 on a page from right to left. Without colons the segments follow the page.

::preview name="countdown-separator" previewClass="h-auto sm:h-72"

## At the end

`(complete)` runs once, when the time comes while the page is open. It does not run for a date that had passed before the countdown started. Then the segments show 0 and `t0Countdown` has the attribute `data-complete`.

::preview name="countdown-complete" previewClass="h-auto sm:h-80"

A countdown in the browser is for people to read. Check the time on your server too before you open a sale or close a form.

## Accessibility

Set `aria-label` on `t0Countdown` to say what the time runs to. It has the `timer` role, so a screen reader reads the time when it gets there and does not speak each second.

Set `announce` to have the time that is left said each time a minute ends, and at the end: "Time until the stream: 2 minutes". Use it only for a short time that people act on, such as the last minutes to pay.

With reduced motion, or with the motion level at `none`, the digits change with no roll.

## API Reference

### Countdown

The `t0Countdown` directive goes on the element around the segments. It has the `timer` role.

| Input      | Type                       | Default                    |
| ---------- | -------------------------- | -------------------------- |
| `to`       | `Date \| number \| string` | required                   |
| `now`      | `Date \| number \| string` | -                          |
| `variant`  | `"default" \| "inline"`    | `"default"`                |
| `announce` | `boolean`                  | `false`                    |
| `locale`   | `string`                   | the `LOCALE_ID` of the app |
| `class`    | `ClassValue`               | -                          |

A `to` that is not a date shows dashes. A new `to` starts the countdown again.

| Output     | Type   | When                                           |
| ---------- | ------ | ---------------------------------------------- |
| `complete` | `void` | The time comes while the countdown runs. Once. |

`#countdown="t0Countdown"` gives `countdown.remaining()`, the milliseconds that are left. It is `undefined` while the time is not known.

### CountdownSegment

The `t0CountdownSegment` component goes on an element inside `t0Countdown`. It draws the number with an [Animated Counter](/docs/components/animated-counter).

| Input    | Type                                          | Default                                      |
| -------- | --------------------------------------------- | -------------------------------------------- |
| `unit`   | `"days" \| "hours" \| "minutes" \| "seconds"` | required                                     |
| `digits` | `number`                                      | `1` for the largest unit, `2` for the others |
| `class`  | `ClassValue`                                  | -                                            |
