---
title: Marker
description: Displays an inline status, system note, bordered row, or labeled separator in a conversation.
---

::preview name="marker" style="rhea" previewClass="h-auto theme-blue"

The `Marker` directive displays inline conversation markers such as status updates, system notes, bordered rows, and labeled separators. Compose it with [`Message`](/docs/components/message) in a conversation thread.

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/marker
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install class-variance-authority clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="marker" title="components/ui/marker/marker.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker/marker';
```

```angular-html
<div t0Marker>
  <span t0MarkerIcon><svg lucideCheck /></span>
  <span t0MarkerContent>Explored 4 files</span>
</div>
```

## Composition

Use the following composition to build a marker:

```text
t0Marker
├── t0MarkerIcon
└── t0MarkerContent
```

## Features

- Inline marker, bordered row, and labeled separator variants
- Decorative icon slot that is hidden from assistive tech
- The directives go on the element you write, so an `<a>` or a `<button>` with `uiButton` makes a link or button marker
- Pairs with the [`shimmer`](/docs/utils/shimmer) utility for streaming status text
- Customizable styling through the `class` input on every part

## Variants

Use the `variant` input to switch between an inline marker, bordered row, and labeled separator.

::preview name="marker-variants" style="rhea" previewClass="h-auto theme-blue"

| Variant     | Description                                          |
| ----------- | ---------------------------------------------------- |
| `default`   | An inline marker for status, notes, and actions.     |
| `border`    | A default marker with a bottom border under the row. |
| `separator` | A centered label with divider lines on each side.    |

## Status

Write `role="status"` on the `t0Marker` element and put an `<svg t0Spinner />` in it for streaming or in-progress markers, so updates are announced.

::preview name="marker-status" style="rhea" previewClass="h-auto theme-blue"

## Shimmer

Add the [`shimmer`](/docs/utils/shimmer) utility class to the `t0MarkerContent` element for an animated streaming-text effect. The utility ships in t0-ui's `motion.css`. See the shimmer docs for installation.

::preview name="marker-shimmer" style="rhea" previewClass="h-auto theme-blue"

## Separator

Use the `separator` variant for labeled dividers, such as dates or section breaks, in a conversation. A checkpoint is a separator with a button that restores the thread to that point. t0-ui has no Checkpoint component yet.

::preview name="marker-separator" style="rhea" previewClass="h-auto theme-blue"

## Border

Use the `border` variant for status rows that should keep the default marker alignment while separating the next row.

::preview name="marker-border" style="rhea" previewClass="h-auto theme-blue"

## With Icon

Use `t0MarkerIcon` to render an icon alongside the content. Add `class="flex-col"` to the `t0Marker` element to stack the icon above the content.

::preview name="marker-icon" style="rhea" previewClass="h-auto theme-blue"

## Links and Buttons

Put `t0Marker` on an `<a>` or a `<button>` element to turn a marker into a link or button. Add `uiButton` from `@ui-sdk/angular/button` so an agent can press it. The element then carries `data-slot="button"`, where shadcn's carries `data-slot="marker"`.

::preview name="marker-link-button" style="rhea" previewClass="h-auto theme-blue"

```ts showLineNumbers
import { Component } from '@angular/core';
import { Button } from '@ui-sdk/angular/button';
import { Marker, MarkerContent } from '@/components/ui/marker/marker';

@Component({
  selector: 'app-marker-link-demo',
  imports: [Button, Marker, MarkerContent],
  template: `
    <a t0Marker uiButton href="#">
      <span t0MarkerContent>View the pull request</span>
    </a>
  `,
})
export class MarkerLinkDemo {}
```

## Accessibility

The marker is presentational by default. The correct semantics depend on how you use it, so choose the role based on intent rather than relying on a single default.

### Status and Progress

For streaming or progress markers such as "Thinking..." or a running tool, write `role="status"` on the `t0Marker` element so assistive tech announces the update as it appears. The part sets no role of its own.

```angular-html showLineNumbers
<div t0Marker role="status">
  <span t0MarkerIcon><svg t0Spinner /></span>
  <span t0MarkerContent>Compacting conversation</span>
</div>
```

### Labeled Separators

A separator that carries text, such as a date or a section label, needs no role. The divider lines are decorative CSS pseudo-elements, and the text is announced as ordinary content.

```angular-html showLineNumbers
<div t0Marker variant="separator">
  <span t0MarkerContent>Today</span>
</div>
```

:::callout
**Note:** Do not add `role="separator"` to a labeled divider. A separator takes its accessible name from `aria-label`, not from its text, and its contents are treated as presentational, so the visible label would not be announced. Reserve `role="separator"` for a divider with no meaningful text.
:::

### Bordered Markers

A bordered marker keeps the same semantics as the default marker. The bottom border is decorative, so choose `role="status"`, a link or button element, or no role based on the marker's purpose.

```angular-html showLineNumbers
<div t0Marker variant="border">
  <span t0MarkerIcon><svg lucideFileText /></span>
  <span t0MarkerContent>Opened implementation notes</span>
</div>
```

### Decorative Icons

`t0MarkerIcon` is decorative and hidden from assistive tech with `aria-hidden`, so the adjacent `t0MarkerContent` carries the meaning. For an icon-only marker, provide an `aria-label` or visible text so it is not announced as empty.

```angular-html showLineNumbers
<div t0Marker aria-label="Synced">
  <span t0MarkerIcon><svg lucideCheck /></span>
</div>
```

### Interactive Markers

When a marker links or triggers an action, put `t0Marker` on a real `<a>` or `<button>` element with `uiButton`, so it is focusable and exposes the correct role. The accessible name comes from the marker text.

```angular-html showLineNumbers
<a t0Marker uiButton href="/files">
  <span t0MarkerIcon><svg lucideFileText /></span>
  <span t0MarkerContent>Explored 4 files</span>
</a>
```

## API Reference

### Marker

The `t0Marker` directive goes on the root element of the marker, a `div` in most cases, or an `a` or `button` for a link or button marker. The file also exports `markerVariants` for composing the marker styles into custom components.

| Input     | Type                                   | Default     |
| --------- | -------------------------------------- | ----------- |
| `variant` | `"default" \| "border" \| "separator"` | `"default"` |
| `class`   | `string`                               | -           |

### MarkerIcon

The `t0MarkerIcon` directive marks a decorative icon slot. It is hidden from assistive tech with `aria-hidden`.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### MarkerContent

The `t0MarkerContent` directive marks the marker text content.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |
