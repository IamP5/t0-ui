---
title: Marquee
description: A row or a column of content that moves past without end, with a button that pauses it.
---

::preview name="marquee"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/marquee
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 @lucide/angular clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/motion-policy
```

::step Copy and paste the following code into your project.

::source name="marquee" title="components/ui/marquee/marquee.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Marquee, MarqueeContent } from '@/components/ui/marquee/marquee';
```

```angular-html
<div t0Marquee aria-label="Customers">
  <ng-template t0MarqueeContent>
    <img src="/lumen.svg" alt="Lumen" />
    <img src="/quill.svg" alt="Quill" />
    <img src="/nimbus.svg" alt="Nimbus" />
  </ng-template>
</div>
```

Write the items one after the other in the `ng-template`. The marquee lays them out with a space between them and draws them twice, so that the round has no seam. If there are too few items to fill the width, it spreads them out.

The content is in the page twice, so do not put an `id` or a form field in it.

## Composition

Use the following composition to build a marquee:

```text
t0Marquee
├── ng-template t0MarqueeContent
└── t0MarqueeToggle (optional)
```

The marquee draws a pause button itself. Write a `t0MarqueeToggle` to change its name or its look, and yours takes its place.

## Direction

Set `direction` to `start`, `end`, `up` or `down`. `start` is the left, and the right in a right-to-left page.

With more than one marquee on a page, give each button a name of its own.

::preview name="marquee-direction"

## Vertical

With `up` and `down` the marquee is 16rem high. Change it with a class such as `h-72`.

::preview name="marquee-vertical"

## Links

Links and buttons in the content work wherever they are. The content stops while the pointer is over it or focus is in it, and a link that takes focus comes into view.

::preview name="marquee-links"

## Your Own Control

Bind `paused` to pause the marquee from your own code. `hideToggle` takes the pause button away.

::preview name="marquee-controlled"

:::callout class="mt-4"

With `hideToggle`, the page must offer a control of its own that pauses the marquee. Content that moves for more than five seconds needs one, under [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html). Stopping under the pointer is not enough, because a keyboard and a touch screen have none.

:::

With reduced motion there is nothing to pause. Read `state().moving` from `#marquee="t0Marquee"` to hide your control then, as the demo does.

## Reduced Motion

When a person prefers reduced motion, or the motion level is `none`, the content does not move. The copy and the pause button go away, and the content becomes a strip that a person scrolls. The strip takes focus, so the arrow keys scroll it too.

The server does not know this setting. It always sends the moving form, and the browser changes it after the first render.

## Accessibility

- Give the marquee an `aria-label` or an `aria-labelledby`. It names the group around the content.
- A screen reader and the Tab key find the content once. The copy is hidden from both.
- The name of the pause button stays the same when it is pressed, because a screen reader says that it is pressed.
- Do not put a message a person must read in a marquee. Use an [Alert](/docs/components/alert).

## API Reference

### Marquee

The `t0Marquee` component goes on a block element. It takes the width of the element around it.

| Input             | Type                                 | Default   |
| ----------------- | ------------------------------------ | --------- |
| `direction`       | `'start' \| 'end' \| 'up' \| 'down'` | `'start'` |
| `duration`        | `string`                             | `30s`     |
| `gap`             | `string`                             | `2rem`    |
| `fade`            | `boolean`                            | `true`    |
| `paused`          | `boolean`                            | -         |
| `defaultPaused`   | `boolean`                            | `false`   |
| `hideToggle`      | `boolean`                            | `false`   |
| `aria-label`      | `string`                             | -         |
| `aria-labelledby` | `string`                             | -         |
| `class`           | `string`                             | -         |

| Output               | Type                  |
| -------------------- | --------------------- |
| `pausedChange`       | `boolean`             |
| `beforePausedChange` | `MarqueePausedChange` |

`duration` is how long one round takes, as a CSS time such as `45s`. More content in the same time moves faster, so give a longer list a longer time. `gap` is the space between two items, as a CSS length.

`beforePausedChange` comes before `pausedChange`. Call `cancel()` on it to keep the marquee as it is.

`state()` holds `moving`, `paused` and `orientation`.

### MarqueeContent

The `t0MarqueeContent` directive goes on an `ng-template` in a `t0Marquee`. It has no inputs.

### MarqueeToggle

The `t0MarqueeToggle` component goes on a `button` in a `t0Marquee`, outside the `ng-template`. It draws its own icons.

| Input        | Type            | Default             |
| ------------ | --------------- | ------------------- |
| `variant`    | `ButtonVariant` | `'ghost'`           |
| `size`       | `ButtonSize`    | `'icon-sm'`         |
| `aria-label` | `string`        | `'Pause animation'` |
| `class`      | `string`        | -                   |
