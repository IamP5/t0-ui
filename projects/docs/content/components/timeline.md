---
title: Timeline
description: Dated events in order, such as an activity feed, a changelog or the progress of an order.
---

::preview name="timeline" previewClass="h-auto"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/timeline
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="timeline" title="components/ui/timeline/timeline.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from '@/components/ui/timeline/timeline';
```

```angular-html
<div t0Timeline aria-label="Activity">
  <div t0TimelineItem>
    <div t0TimelineMarker></div>
    <div t0TimelineConnector></div>
    <div t0TimelineTitle>Deployed to production</div>
    <time t0TimelineTime datetime="2026-11-10T14:32">2:32 PM</time>
    <div t0TimelineDescription>Version 2.4.1 is live.</div>
  </div>
</div>
```

A screen reader reads a list. The title names its event, and the time and the description describe it. Write the date as `datetime`, so a program can read it.

The list is one tab stop. The arrow keys move between the events, and Home and End go to the first and the last one. Tab goes from an event to the links and buttons inside it.

## Composition

Use the following composition to build a timeline:

```text
t0Timeline
├── t0TimelineItem
│   ├── t0TimelineMarker
│   ├── t0TimelineConnector
│   ├── t0TimelineTitle
│   ├── t0TimelineTime
│   └── t0TimelineDescription
└── t0TimelineItem
```

Write a connector in every event. The last one hides its own. Anything else you put in an event, such as a button, follows in the same column.

## Status

Give each event a `status` to show how far a process is. The line of a complete event draws in the primary color when the status changes. `variant="icon"` makes the markers large enough for an icon or a number.

::preview name="timeline-status" previewClass="h-auto"

The marker shows the status to the eye alone. Say it in the title or the description too. The event with the status `current` is also where Tab enters the list.

## Horizontal

Set `orientation="horizontal"` for a row. The events share the width, and the left and right arrow keys move between them.

::preview name="timeline-horizontal"

A title wraps in its share of the width, and a long word breaks. On a narrow screen, use the vertical timeline or fewer events.

## Details

Put a [Collapsible](/docs/components/collapsible) in an event for details that open. The arrow keys of its button do not move between events.

::preview name="timeline-details"

## Reveal on Scroll

Put `t0InView` and `motion-reveal` on each event. An event that starts below the screen fades in when you scroll to it, and the line of a complete event draws then. `--timeline-index` is the place of the event in the list, so events that come into view together follow one another. The delay stops growing at `--motion-stagger-max`, so from the eleventh event on they all enter at once. For a longer list, write `[--motion-index:mod(var(--timeline-index),5)]` to count again after every five events, or leave `--motion-index` out so each event enters as you reach it.

::preview name="timeline-reveal" previewClass="h-auto"

Add it with `npx shadcn@4.24.1 add @t0/in-view`. An event that is on the screen when the page loads is never hidden.

## Feed

Set `feed` for a list that grows, such as a social feed. Each event becomes an article with its place and the count, and Page Down and Page Up move between articles from anywhere inside one. Set `busy` while you load more.

::preview name="timeline-feed"

## Size and Space

Two variables on the timeline place every part. `--timeline-marker` is the size of a marker, and `--timeline-gap` is the space between two events. Change them in place of a `size-*` or a `gap-*` class, so the line still meets the markers.

```angular-html
<div t0Timeline class="[--timeline-gap:--spacing(10)] [--timeline-marker:--spacing(8)]">…</div>
```

## API Reference

Every part takes `class` and has a `state()` signal. Through `data-complete`, `data-current` and `data-upcoming`, every part of an event shows its status.

### Timeline

The `t0Timeline` directive wraps the ui-sdk timeline.

| Input         | Type                         | Default      |
| ------------- | ---------------------------- | ------------ |
| `variant`     | `"default" \| "icon"`        | `"default"`  |
| `orientation` | `"horizontal" \| "vertical"` | `"vertical"` |
| `loop`        | `boolean`                    | `true`       |
| `feed`        | `boolean`                    | `false`      |
| `busy`        | `boolean`                    | `false`      |
| `controller`  | `TimelineController`         | -            |
| `debug`       | `boolean`                    | `false`      |
| `class`       | `string`                     | -            |

`[loop]="false"` stops the arrow keys at the ends. To move focus to an event from your code, pass `createTimelineController()` of `@ui-sdk/angular/timeline` as `controller` and call its `focus()` with the `value` of the event.

### TimelineItem

| Input    | Type                                    | Default   |
| -------- | --------------------------------------- | --------- |
| `value`  | `string`                                | generated |
| `status` | `"complete" \| "current" \| "upcoming"` | -         |
| `class`  | `string`                                | -         |

### TimelineMarker

The `t0TimelineMarker` directive draws the dot, or holds an icon with `variant="icon"`. It is hidden from screen readers.

### TimelineConnector

The `t0TimelineConnector` directive draws the line to the next event. It is hidden from screen readers.

### TimelineTitle

The `t0TimelineTitle` directive names the event. Put it on a heading to let people move between events by heading.

### TimelineTime

The `t0TimelineTime` directive goes on a `time` element.

### TimelineDescription

The `t0TimelineDescription` directive holds the text of the event.
