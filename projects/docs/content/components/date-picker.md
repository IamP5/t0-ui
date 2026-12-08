---
title: Date Picker
description: A date picker component with range and presets.
---

::preview name="date-picker-demo"

## Installation

The Date Picker is built using a composition of the `t0Popover` and the `t0Calendar` components.

See installation instructions for the [Popover](/docs/components/popover#installation) and the [Calendar](/docs/components/calendar#installation) components.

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

A date picker is built from `Popover` and `Calendar` (there is no `DatePicker` root component):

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
