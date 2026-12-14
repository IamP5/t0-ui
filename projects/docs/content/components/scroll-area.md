---
title: Scroll Area
description: Augments native scroll functionality for custom, cross-browser styling.
links:
  doc: https://ui-sdk.dev/docs/components/scroll-area
  api: https://ui-sdk.dev/docs/components/scroll-area#api-reference
---

::preview name="scroll-area" previewClass="h-96"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/scroll-area
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="scroll-area" title="components/ui/scroll-area/scroll-area.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { ScrollArea, ScrollAreaScrollbar } from '@/components/ui/scroll-area/scroll-area';
```

```angular-html
<div t0ScrollArea label="Notes" class="h-[200px] w-[350px] rounded-md border p-4">
  Your scrollable content here.
</div>
```

Give the scroll area a height, or its content never overflows and nothing scrolls. Set `label` to name the scrolling region: a screen reader user and an agent find it by that name.

## Composition

Use the following composition to build a `ScrollArea`:

```text
t0ScrollArea
└── t0ScrollAreaScrollbar
```

The vertical scrollbar is built in. Add a `t0ScrollAreaScrollbar` only for the horizontal axis.

## Horizontal

Use `t0ScrollAreaScrollbar` with `orientation="horizontal"` for horizontal scrolling.

::preview name="scroll-area-horizontal" previewClass="h-[34rem]"

## Fade

`fade` fades the ends of the area that have content beyond them. An end gets sharp as you reach it, and content that fits has no fade. The fade is at the top and the bottom. When only the width overflows, it is at the start and the end of the line.

::preview name="scroll-area-fade"

The fade works on the content and not on the element you write, so the border and the background of the `t0ScrollArea` stay whole. To change its depth, set `--scroll-fade-size`, such as `class="[--scroll-fade-size:--spacing(6)]"`. While the scrolling region has keyboard focus the fade is off, because it would hide the focus ring.

In a browser without scroll-driven animations, both ends of an area that overflows stay faded. The [scroll-fade](/docs/utils/scroll-fade) page lists the utilities behind this.

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="scroll-area-rtl" direction="rtl" previewClass="h-auto"

## API Reference

Each part puts a ui-sdk scroll area part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/scroll-area#api-reference) documentation for more information.

### ScrollArea

The `t0ScrollArea` component goes on the element that sets the size of the scrolling region. It draws the viewport, the content wrapper, a vertical scrollbar and the corner inside that element, and projects your content into the viewport. The browser does the scrolling, so the wheel, touch, the keyboard and find in page work as usual.

| Input             | Type                                         | Default   |
| ----------------- | -------------------------------------------- | --------- |
| `label`           | `string`                                     | -         |
| `type`            | `"auto" \| "always" \| "scroll" \| "hover"` | `"hover"` |
| `scrollHideDelay` | `number`                                     | `600`     |
| `stickToEnd`      | `boolean`                                    | `false`   |
| `fade`            | `boolean`                                    | `false`   |
| `controller`      | `ScrollAreaController`                       | -         |
| `class`           | `ClassValue`                                 | -         |
| `debug`           | `boolean`                                    | -         |

`type` sets when a scrollbar shows. With the default `"hover"`, it shows while the pointer is over the area or while it scrolls. `"auto"` keeps it in view whenever the content overflows, `"always"` keeps it even when it does not, and `"scroll"` shows it only while scrolling. `scrollHideDelay` keeps a scrollbar for that many milliseconds after it stops being needed, with `"hover"` and `"scroll"`.

`stickToEnd` starts the view at the bottom and keeps new content in view, as a chat or a log does, until the user scrolls up. A controller from `createScrollAreaController()` scrolls to either end from anywhere.

### ScrollAreaScrollbar

The `t0ScrollAreaScrollbar` component goes on a `div` inside `t0ScrollArea`, after the content. It is shadcn's `ScrollBar`, and draws its own thumb.

| Input         | Type                         | Default      |
| ------------- | ---------------------------- | ------------ |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` |
| `class`       | `ClassValue`                 | -            |
