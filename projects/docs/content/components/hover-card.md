---
title: Hover Card
description: For sighted users to preview content available behind a link.
links:
  doc: https://ui-sdk.dev/docs/components/hover-card
  api: https://ui-sdk.dev/docs/components/hover-card#api-reference
---

::preview name="hover-card" previewClass="h-80"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/hover-card
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.24 @ui-sdk/core@0.1.0-beta.24 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/popup
```

::step Copy and paste the following code into your project.

::source name="hover-card" title="components/ui/hover-card/hover-card.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card/hover-card';
```

```angular-html
<ng-container t0HoverCard>
  <a t0HoverCardTrigger href="https://nextjs.org">Hover</a>
  <div t0HoverCardContent>The React Framework – created and maintained by &#64;vercel.</div>
</ng-container>
```

## Composition

Use the following composition to build a `HoverCard`:

```text
t0HoverCard
├── t0HoverCardTrigger
└── t0HoverCardContent
```

## Trigger Delays

Use `delay` and `closeDelay` on `t0HoverCard`, the root, to control when the card opens and closes. Upstream sets them on the trigger.

```angular-html
<ng-container t0HoverCard [delay]="100" [closeDelay]="200">
  <a t0HoverCardTrigger href="https://nextjs.org">Hover</a>
  <div t0HoverCardContent>Content</div>
</ng-container>
```

## Positioning

Use the `side` and `align` inputs on `t0HoverCardContent` to control placement.

```angular-html
<ng-container t0HoverCard>
  <a t0HoverCardTrigger href="https://nextjs.org">Hover</a>
  <div t0HoverCardContent side="top" align="start">Content</div>
</ng-container>
```

## Basic

::preview name="hover-card" previewClass="h-80"

## Sides

::preview name="hover-card-sides" previewClass="h-[22rem]"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="hover-card-rtl" direction="rtl" previewClass="h-80"

## API Reference

Each part is a directive that puts a ui-sdk hover card part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/hover-card#api-reference) documentation for more information.

### HoverCard

The `t0HoverCard` directive goes on the element that holds the trigger and the content, often an `ng-container`. It adds no classes of its own. The card opens 600 milliseconds after the pointer rests on the link or keyboard focus reaches it, and closes 300 milliseconds after the pointer leaves the link and the card. Escape closes it.

| Input or output         | Type                                  | Default |
| ----------------------- | ------------------------------------- | ------- |
| `open`                  | `boolean`                             | -       |
| `defaultOpen`           | `boolean`                             | `false` |
| `delay`                 | `number`                              | `600`   |
| `closeDelay`            | `number`                              | `300`   |
| `disabled`              | `boolean`                             | `false` |
| `controller`            | `PopupController`                     | -       |
| `container`             | `Element \| DocumentFragment \| null` | -       |
| `(openChange)`          | `boolean`                             | -       |
| `(beforeOpenChange)`    | `{ value, reason, cancel() }`         | -       |
| `(openChangeComplete)`  | `boolean`                             | -       |
| `(payloadChange)`       | `unknown`                             | -       |
| `(beforePayloadChange)` | `{ value, reason, cancel() }`         | -       |

### HoverCardTrigger

The `t0HoverCardTrigger` directive goes on an `a` element with an `href`. A press follows the link and never opens the card, so keep everything in the card reachable from the page the link goes to. With no `variant`, it keeps the look of the link. Set `variant` to style it as a [Button](/docs/components/button), in place of upstream's `render={<Button />}`.

| Input        | Type                                                                                 | Default     |
| ------------ | ------------------------------------------------------------------------------------ | ----------- |
| `variant`    | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`        | -           |
| `size`       | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` |
| `payload`    | `unknown`                                                                            | -           |
| `controller` | `PopupController`                                                                    | -           |
| `class`      | `ClassValue`                                                                         | -           |

### HoverCardContent

The `t0HoverCardContent` directive goes on the element that holds the card's content. It opens in the browser's top layer, below its link and 4 pixels away, and flips or shifts when it does not fit. It is `w-64` with `p-2.5`: pass a `class` such as `w-80` to change them. `alignOffset` is 0, where upstream sets 4: bind `[alignOffset]="4"` for upstream's shift.

| Input              | Type                                                                       | Default    |
| ------------------ | -------------------------------------------------------------------------- | ---------- |
| `side`             | `"top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"` | `"bottom"` |
| `align`            | `"start" \| "center" \| "end"`                                             | `"center"` |
| `sideOffset`       | `number`                                                                   | `4`        |
| `alignOffset`      | `number`                                                                   | `0`        |
| `collisionPadding` | `number`                                                                   | `8`        |
| `arrowPadding`     | `number`                                                                   | `6`        |
| `anchor`           | `Element \| string \| { x, y }`                                            | -          |
| `keepMounted`      | `boolean`                                                                  | `false`    |
| `container`        | `Element \| DocumentFragment \| null`                                      | -          |
| `class`            | `ClassValue`                                                               | -          |
