---
title: Carousel
description: A carousel with motion and swipe built using ui-sdk.
links:
  doc: https://ui-sdk.dev/docs/components/carousel
  api: https://ui-sdk.dev/docs/components/carousel#api-reference
---

::preview name="carousel" previewClass="h-80 sm:h-[32rem]"

## About

The carousel component is built using the [ui-sdk Carousel](https://ui-sdk.dev/docs/components/carousel).

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/carousel
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 @lucide/angular class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button
```

::step Copy and paste the following code into your project.

::source name="carousel" title="components/ui/carousel/carousel.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Carousel,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
} from '@/components/ui/carousel/carousel';
```

```angular-html
<div t0Carousel aria-label="Featured">
  <div t0CarouselViewport>
    <div t0CarouselItem>...</div>
    <div t0CarouselItem>...</div>
    <div t0CarouselItem>...</div>
  </div>
  <button t0CarouselPrevious></button>
  <button t0CarouselNext></button>
</div>
```

## Composition

Use the following composition to build a `Carousel`:

```text
t0Carousel
├── t0CarouselViewport
│   ├── t0CarouselItem
│   └── t0CarouselItem
├── t0CarouselPrevious
└── t0CarouselNext
```

`t0CarouselViewport` is shadcn's `CarouselContent`. The element you write is the scrolling window, and the part draws the row of slides inside it.

## Sizes

To set the size of the items, you can use the `basis` utility class on the `t0CarouselItem`.

::preview name="carousel-size"

```angular-html showLineNumbers {4-6}
<!-- 33% of the carousel width. -->
<div t0Carousel aria-label="Featured">
  <div t0CarouselViewport>
    <div t0CarouselItem class="basis-1/3">...</div>
    <div t0CarouselItem class="basis-1/3">...</div>
    <div t0CarouselItem class="basis-1/3">...</div>
  </div>
</div>
```

```angular-html showLineNumbers {4-6}
<!-- 50% on small screens and 33% on larger screens. -->
<div t0Carousel aria-label="Featured">
  <div t0CarouselViewport>
    <div t0CarouselItem class="md:basis-1/2 lg:basis-1/3">...</div>
    <div t0CarouselItem class="md:basis-1/2 lg:basis-1/3">...</div>
    <div t0CarouselItem class="md:basis-1/2 lg:basis-1/3">...</div>
  </div>
</div>
```

## Spacing

The gap between the items is padding on each `t0CarouselItem` and a negative margin on the row of slides, on the side away from the edge a slide snaps to: `pe-4` and `-me-4` for `align="start"`, the default. To change the gap, set `contentClass` on `t0CarouselViewport`, which styles the row, and `class` on each item.

::preview name="carousel-spacing"

```angular-html showLineNumbers {2-5}
<div t0Carousel aria-label="Featured">
  <div t0CarouselViewport contentClass="-me-1">
    <div t0CarouselItem class="pe-1">...</div>
    <div t0CarouselItem class="pe-1">...</div>
    <div t0CarouselItem class="pe-1">...</div>
  </div>
</div>
```

```angular-html showLineNumbers {2-5}
<div t0Carousel aria-label="Featured">
  <div t0CarouselViewport contentClass="-me-2 md:-me-4">
    <div t0CarouselItem class="pe-2 md:pe-4">...</div>
    <div t0CarouselItem class="pe-2 md:pe-4">...</div>
    <div t0CarouselItem class="pe-2 md:pe-4">...</div>
  </div>
</div>
```

The side follows `align`: `-mx-*` and `px-*` for `center`, and `-ms-*` and `ps-*` for `end`. A vertical carousel takes `-mb-*` and `pb-*`, `-my-*` and `py-*`, or `-mt-*` and `pt-*`.

## Orientation

Use the `orientation` input to set the orientation of the carousel. A vertical carousel needs a height on its row of slides, such as `contentClass="h-[270px]"`, and pages with the up and down arrow keys. Its gap is below each slide for `align="start"`.

::preview name="carousel-orientation" previewClass="h-[32rem]"

```angular-html showLineNumbers {1}
<div t0Carousel orientation="vertical | horizontal" aria-label="Featured">
  <div t0CarouselViewport contentClass="h-[270px]">
    <div t0CarouselItem>...</div>
    <div t0CarouselItem>...</div>
    <div t0CarouselItem>...</div>
  </div>
</div>
```

## Options

Options are inputs on `t0Carousel`, not an `opts` object. See the [ui-sdk Carousel](https://ui-sdk.dev/docs/components/carousel#api-reference) documentation for each one.

```angular-html showLineNumbers {3-4}
<div
  t0Carousel
  align="start"
  loop
  aria-label="Featured"
>
  <div t0CarouselViewport>
    <div t0CarouselItem>...</div>
    <div t0CarouselItem>...</div>
    <div t0CarouselItem>...</div>
  </div>
</div>
```

## API

The carousel has no `setApi`. Read its state from a template reference to `t0Carousel`: `state()` holds the current `page`, from 1, and the `pageCount`, which is `null` until the slides are measured.

::preview name="carousel-api" previewClass="sm:h-[32rem]"

```angular-html showLineNumbers {1,10}
<div t0Carousel #carousel="t0Carousel" aria-label="Featured">
  <div t0CarouselViewport>
    <div t0CarouselItem>...</div>
    <div t0CarouselItem>...</div>
    <div t0CarouselItem>...</div>
  </div>
  <button t0CarouselPrevious></button>
  <button t0CarouselNext></button>
</div>
<p>Slide {{ carousel.state().page }} of {{ carousel.state().pageCount ?? 0 }}</p>
```

To page the carousel from your own code, or from buttons outside it, create a controller with `createCarouselController()` and pass it as `[controller]`. It has `next()`, `previous()`, `setPage(page)`, `getPage()` and `getPageCount()`.

```ts showLineNumbers {1,6}
import { createCarouselController } from '@/components/ui/carousel/carousel';

@Component({
  template: `<div t0Carousel [controller]="carousel" aria-label="Featured">...</div>`,
})
export class Example {
  readonly carousel = createCarouselController();
}
```

## Events

Listen to the outputs of `t0Carousel`. `(pageChange)` gives the new page. `(beforePageChange)` comes first, with the page as `value`, the `reason` for the change, and `cancel()` to stay where it is. `(pageChangeComplete)` runs once the slides come to rest.

```angular-html showLineNumbers {3}
<div
  t0Carousel
  (pageChange)="onSelect($event)"
  aria-label="Featured"
>
  <div t0CarouselViewport>
    <div t0CarouselItem>...</div>
    <div t0CarouselItem>...</div>
    <div t0CarouselItem>...</div>
  </div>
</div>
```

Bind `[(page)]` to control the page. See the [ui-sdk Carousel](https://ui-sdk.dev/docs/components/carousel#events) documentation for every output and reason.

## Plugins

The carousel takes no plugins. Autoplay is built in: `defaultPlaying` starts it, and `interval` sets the time each page shows, in milliseconds. It pauses while the pointer is over the carousel, and stops when keyboard focus moves in or the user pages. It does not start on its own when the user prefers reduced motion.

```angular-html showLineNumbers {3-4}
<div
  t0Carousel
  defaultPlaying
  [interval]="2000"
  aria-label="Featured"
>
  ...
</div>
```

::preview name="carousel-plugin" previewClass="sm:h-[32rem]"

## Motion

The slides move with a spring that ui-sdk sets. It reads the reduced motion setting of the visitor's system, and then each page shows at once. It does not read the [motion level](/motion) of the page, so the slides still move under `data-motion="none"` and `data-motion="reduced"`, and `defaultPlaying` still starts them. If your app lets people turn motion off, leave out `defaultPlaying` while it is off.

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="carousel-rtl" direction="rtl" previewClass="h-80 sm:h-[32rem]"

The carousel reads the direction from the page, so it needs no `direction` option. Set `dir` on the carousel or on an element around it, and the slides scroll and the arrow keys page right to left. The buttons follow the direction: right to left, Previous sits on the right and Next on the left, and each chevron turns to point the way its button pages.

```angular-html showLineNumbers {3}
<div
  t0Carousel
  dir="rtl"
  aria-label="Featured"
>
  <div t0CarouselViewport>
    <div t0CarouselItem>...</div>
    <div t0CarouselItem>...</div>
    <div t0CarouselItem>...</div>
  </div>
  <button t0CarouselPrevious></button>
  <button t0CarouselNext></button>
</div>
```

## API Reference

Each part is a directive that puts a ui-sdk carousel part on an element you write. See the [ui-sdk Carousel](https://ui-sdk.dev/docs/components/carousel#api-reference) documentation for more information.

### Carousel

The `t0Carousel` directive goes on the root. Name it with `aria-label`: it is a region described as a carousel. It sets `data-orientation`, and `data-playing` while it rotates.

| Input or output         | Type                             | Default        |
| ----------------------- | -------------------------------- | -------------- |
| `orientation`           | `"horizontal" \| "vertical"`     | `"horizontal"` |
| `align`                 | `"start" \| "center" \| "end"`   | `"start"`      |
| `slidesPerPage`         | `number \| "auto"`               | `1`            |
| `loop`                  | `boolean`                        | `false`        |
| `page`                  | `number`                         | -              |
| `defaultPage`           | `number`                         | `1`            |
| `playing`               | `boolean`                        | -              |
| `defaultPlaying`        | `boolean`                        | `false`        |
| `interval`              | `number`                         | `5000`         |
| `skipSnaps`             | `boolean`                        | `false`        |
| `dragFree`              | `boolean`                        | `false`        |
| `drag`                  | `boolean`                        | `true`         |
| `disabled`              | `boolean`                        | `false`        |
| `controller`            | `CarouselController`             | -              |
| `class`                 | `ClassValue`                     | -              |
| `(pageChange)`          | `number`                         | -              |
| `(beforePageChange)`    | `{ value, reason, cancel() }`    | -              |
| `(pageChangeComplete)`  | `number`                         | -              |
| `(playingChange)`       | `boolean`                        | -              |
| `(beforePlayingChange)` | `{ value, reason, cancel() }`    | -              |

### CarouselViewport

The `t0CarouselViewport` component goes on the scrolling window, and draws the row of slides inside it. It takes focus for the arrow keys, and the root draws a ring while it has keyboard focus.

| Input          | Type         | Default |
| -------------- | ------------ | ------- |
| `class`        | `ClassValue` | -       |
| `contentClass` | `ClassValue` | -       |

### CarouselItem

The `t0CarouselItem` directive goes on each slide. A slide fills the view until you set a `basis-*` class. It is a group named by its position, such as "2 of 5", and slides less than half in view are inert.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### CarouselPrevious and CarouselNext

The `t0CarouselPrevious` and `t0CarouselNext` components go on a `button`. Leave it empty: each draws its chevron and is named "Previous slide" or "Next slide". At the first or last page it stays focusable, with `aria-disabled` and `data-disabled`.

| Input        | Type                 | Default     |
| ------------ | -------------------- | ----------- |
| `variant`    | `ButtonVariant`      | `"outline"` |
| `size`       | `ButtonSize`         | `"icon-sm"` |
| `controller` | `CarouselController` | -           |
| `class`      | `ClassValue`         | -           |
