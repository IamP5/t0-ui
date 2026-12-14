---
title: Date Picker
description: A date picker component with range and presets.
---

::preview name="date-picker-demo"

## Installation

The Date Picker is built using a composition of the `t0Popover` and the `t0Calendar` components.

See installation instructions for the [Popover](/docs/components/popover#installation) and the [Calendar](/docs/components/calendar#installation) components.

For a field that reads a typed date and opens a calendar, with nothing to put together, add [the date-picker component](#the-date-picker-component) with `npx shadcn@4.24.1 add @t0/date-picker`.

## Usage

```angular-ts showLineNumbers title="components/example-date-picker.ts"
import { Component, computed, signal } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { formatDate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar } from '@/components/ui/calendar/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'app-example-date-picker',
  imports: [Calendar, LucideChevronDown, Popover, PopoverContent, PopoverTrigger, PopupLazy],
  template: `
    <ng-container t0Popover>
      <button
        t0PopoverTrigger
        variant="outline"
        [attr.data-empty]="!date()"
        class="justify-start text-left font-normal data-[empty=true]:text-muted-foreground"
      >
        {{ label() || 'Pick a date' }}
        <svg lucideChevronDown data-icon="inline-end" />
      </button>
      <div t0PopoverContent class="w-auto p-0">
        <ng-container *t0PopupLazy>
          <div t0Calendar aria-label="Date" mode="single" [(value)]="date"></div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ExampleDatePicker {
  protected readonly date = signal<CalendarValue>(null);
  protected readonly label = computed(() => {
    const date = this.date();
    return typeof date === 'string' ? formatDate(date, 'en-US', { dateStyle: 'long' }) : '';
  });
}
```

The value is an ISO date string such as `"2026-12-08"`, so no date library is needed: `formatDate`, `parseDate`, `addDays` and the other helpers come from `@ui-sdk/core/date`, and format with `Intl`. `*t0PopupLazy` draws the calendar the first time the popover opens. See the [Calendar](/docs/components/calendar) page for its inputs.

## Composition

A date picker is built from `Popover` and `Calendar` (there is no `DatePicker` root component in it, as there is in [the date-picker component](#the-date-picker-component)):

```text
t0Popover
├── t0PopoverTrigger
└── t0PopoverContent
    └── t0Calendar
```

## Basic

A basic date picker component.

::preview name="date-picker-basic"

## Range Picker

A date picker component for selecting a range of dates. Use `mode="range"` on the calendar: the value is `[start, end]`.

::preview name="date-picker-range"

## Date of Birth

A date picker component for selecting a date of birth. This component includes a dropdown caption layout for date and month selection, and closes the popover with `[(open)]` once a date is chosen. `min` and `max` set the years the dropdown lists, here the last hundred years up to today.

::preview name="date-picker-dob"

## Input

A date picker component with an input field for selecting a date. `parseDate` reads what is typed, and the Down arrow in the field opens the calendar.

::preview name="date-picker-input"

## Time Picker

A date picker component with a time input field for selecting a time.

::preview name="date-picker-time"

## Natural Language Picker

Upstream's example uses the `chrono-node` library to parse natural language dates. t0-ui adds no dependency for it: this example reads "today", "tomorrow", "yesterday", "in 2 days", "in a week" and "next month" with a few lines of its own, then any date `parseDate` reads.

::preview name="date-picker-natural-language"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="date-picker-rtl" direction="rtl"

Set `dir` on the trigger, the popover content and the calendar, and pass the language to the calendar's `locale` and to `formatDate`. Dates stay Gregorian whatever the locale.

## The date-picker component

The sections above build a date picker by hand. The `date-picker` item is one component for the usual case: a field that reads a typed date, a calendar that opens from it, and presets.

::preview name="date-picker"

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/date-picker
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/calendar @t0/input @t0/input-group @t0/form-touch @t0/popup
```

::step Copy and paste the following code into your project.

::source name="date-picker" title="components/ui/date-picker/date-picker.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

```ts
import {
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
} from '@/components/ui/date-picker/date-picker';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group/input-group';
```

```angular-html
<div t0DatePicker [(value)]="date">
  <ng-template>
    <div t0InputGroup>
      <input t0DatePickerInput aria-label="Due date" />
      <div t0InputGroupAddon align="inline-end">
        <button t0DatePickerClear></button>
        <button t0DatePickerTrigger></button>
      </div>
    </div>
    <span t0DatePickerHint></span>
    <div t0DatePickerContent>
      <button t0DatePickerPreset value="2026-10-16">Launch day</button>
    </div>
  </ng-template>
</div>
```

The parts go in an `<ng-template>` inside `t0DatePicker`. The value is an ISO date such as `"2026-10-16"`, `null` when there is none, and `[start, end]` in range mode.

```text
t0DatePicker
└── ng-template
    ├── t0InputGroup
    │   ├── t0DatePickerInput
    │   └── t0InputGroupAddon
    │       ├── t0DatePickerClear
    │       └── t0DatePickerTrigger
    ├── t0DatePickerHint
    └── t0DatePickerContent
        └── t0DatePickerPreset
```

The field reads a date in the format of `locale` on Enter and when focus leaves it. Text that is not a date makes the field invalid, and the value stays as it was. Clear takes such a text away too. Alt and the Down arrow open the calendar. The content draws the calendar itself the first time it opens.

### Presets

A preset sets its `value` and closes the calendar. The one that matches the value is marked as pressed. A preset outside `min`, `max` and `unavailable` is disabled.

::preview name="date-picker-presets"

### Range field

Set `mode="range"`, and `end` on the second input. Give each input an `aria-label`, and name the two together with a `t0FieldLegend` in a `t0FieldSet`. Give `t0DatePickerContent` the box as its `anchor`, so the calendar lines up with it. `minDays` and `maxDays` limit the length.

::preview name="date-picker-range-field"

### Limits

`min`, `max` and `unavailable` hold for a typed date and for the calendar. `captionLayout="dropdown"` on the content draws a month and a year to choose from.

::preview name="date-picker-limits"

### Button

Leave the input out to pick from the calendar alone. `variant="outline"` makes the trigger a button that shows the date you write in it. Its name for a screen reader is "Choose date" with the chosen date, so begin the text of an empty one with those words. The text of an empty one is muted.

With no input, a [Field](/docs/components/field) has no control to name. Write `t0FieldControl` on the trigger, and the label of the field names it.

::preview name="date-picker-button"

### Form

`[formField]` binds the picker to a Signal Forms field. Text that is not a date leaves the value as it was, so the form alone does not know of it. Read `state().invalid` of the picker in a `validate` rule, as here, and the form does not submit the old date. `reset()` of the field takes the text away.

In a plain form, set `name`, or `startName` and `endName` for a range: the form submits ISO dates, and the browser stops a submit while a text is not a date.

::preview name="date-picker-form"

## API Reference

These are the parts of [the date-picker component](#the-date-picker-component).

### DatePicker

The `t0DatePicker` component wraps the ui-sdk date picker and takes its inputs.

| Input               | Type                                            | Default          |
| ------------------- | ----------------------------------------------- | ---------------- |
| `mode`              | `"single" \| "range"`                           | `"single"`       |
| `value`             | `DatePickerValue`                               | -                |
| `defaultValue`      | `DatePickerValue`                               | `null`           |
| `open`              | `boolean`                                       | -                |
| `defaultOpen`       | `boolean`                                       | `false`          |
| `closeOnSelect`     | `boolean`                                       | `true`           |
| `dismissible`       | `boolean`                                       | `true`           |
| `presentation`      | `"popover" \| "sheet" \| "auto"`                | `"popover"`      |
| `container`         | `Element \| DocumentFragment \| null`           | -                |
| `min`, `max`        | `string`                                        | -                |
| `unavailable`       | `DateMatchers`                                  | -                |
| `disabled`          | `boolean`                                       | `false`          |
| `readOnly`          | `boolean`                                       | `false`          |
| `required`          | `boolean`                                       | `false`          |
| `name`              | `string`                                        | -                |
| `startName`         | `string`                                        | -                |
| `endName`           | `string`                                        | -                |
| `form`              | `string`                                        | -                |
| `minDays`, `maxDays`| `number`                                        | -                |
| `allowUnavailable`  | `boolean`                                       | `false`          |
| `months`            | `number`                                        | `1`              |
| `controller`        | `DatePickerController`                          | -                |
| `debug`             | `boolean`                                       | `false`          |
| `class`             | `string`                                        | -                |

`month`, `defaultMonth`, `pageBy`, `locale`, `weekStartsOn`, `weekdayFormat`, `monthFormat`, `fixedWeeks`, `showOutsideDays`, `today` and `timeZone` work as on the [Calendar](/docs/components/calendar).

| Output                 | Type                          |
| ---------------------- | ----------------------------- |
| `(valueChange)`        | `DatePickerValue`             |
| `(beforeValueChange)`  | `{ value, reason, cancel() }` |
| `(openChange)`         | `boolean`                     |
| `(beforeOpenChange)`   | `{ value, reason, cancel() }` |
| `(openChangeComplete)` | `boolean`                     |
| `(monthChange)`        | `string`                      |
| `(beforeMonthChange)`  | `{ value, reason, cancel() }` |
| `(dismissAttempt)`     | `{ reason, event }`           |
| `(touch)`              | `void`                        |

`controller` takes a `createDatePickerController()`, which this file exports.

### DatePickerInput

The `t0DatePickerInput` directive goes on an `input` element. It takes `end`, for the second date of a range, and `class`.

### DatePickerTrigger

The `t0DatePickerTrigger` component goes on a `button` element, and draws a calendar icon unless it has content.

| Input     | Type                   | Default   |
| --------- | ---------------------- | --------- |
| `variant` | `"ghost" \| "outline"` | `"ghost"` |
| `class`   | `string`               | -         |

### DatePickerContent

| Input              | Type                                     | Default    |
| ------------------ | ---------------------------------------- | ---------- |
| `captionLayout`    | `"label" \| "dropdown"`                  | `"label"`  |
| `side`             | `"top" \| "right" \| "bottom" \| "left"` | `"bottom"` |
| `align`            | `"start" \| "center" \| "end"`           | `"start"`  |
| `sideOffset`       | `number`                                 | `4`        |
| `alignOffset`      | `number`                                 | `0`        |
| `collisionPadding` | `number`                                 | `8`        |
| `arrowPadding`     | `number`                                 | -          |
| `anchor`           | `Element \| string \| null`              | the input  |
| `container`        | `Element \| DocumentFragment \| null`    | -          |
| `finalFocus`       | `PopupFocusTarget`                       | -          |
| `keepMounted`      | `boolean`                                | `false`    |
| `class`            | `string`                                 | -          |

Write an `<ng-template #day let-cell>` in the content with a `t0CalendarDay` to draw each day, as on the [Calendar](/docs/components/calendar) page. Presets go below the calendar, and any other content below them.

### DatePickerPreset

The `t0DatePickerPreset` directive goes on a `button` element. It takes `value`, which is required, and `class`.

### DatePickerClear

The `t0DatePickerClear` component goes on a `button` element. It empties the picker and puts focus in the input. It is not shown while there is nothing to clear. It is named "Clear date": set `aria-label` to change the name. Leave it out of a read-only picker. Some styles fade an input group that holds a disabled button.

### DatePickerHint

The `t0DatePickerHint` directive writes the format, such as "MM/DD/YYYY", and describes the input with it. Write your own text in it to replace that. `state()` holds `placeholder` and `example`. It takes `class`.
