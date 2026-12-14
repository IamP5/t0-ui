---
title: Image Compare
description: Two images in one frame, split by a handle that moves between them.
---

::preview name="image-compare"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/image-compare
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
npx shadcn@4.24.1 add @t0/form-touch @t0/spring
```

::step Copy and paste the following code into your project.

::source name="image-compare" title="components/ui/image-compare/image-compare.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  ImageCompare,
  ImageCompareAfter,
  ImageCompareBefore,
  ImageCompareHandle,
} from '@/components/ui/image-compare/image-compare';
```

```angular-html
<div t0ImageCompare [defaultValue]="50" class="aspect-video w-full">
  <img t0ImageCompareBefore src="/before.jpg" alt="The kitchen before the repair" />
  <img t0ImageCompareAfter src="/after.jpg" alt="The kitchen after the repair" />
  <div t0ImageCompareHandle aria-label="Compare the kitchen before and after"></div>
</div>
```

The value is the place of the handle, from 0 to 100, counted from the start edge. At 50 the frame shows half of each image. At 100 it shows the before image alone. The value starts at 0, so set `defaultValue` or bind `[(value)]`.

The handle is a slider. Press or drag anywhere on the frame to move it. The arrow keys move it one step, Page Up and Page Down ten, and Home and End to the edges. Give the handle an `aria-label`, or put the frame in a [Field](/docs/components/field) whose label names it. Give each image its own `alt` text.

The frame takes the height of the after image. Give it a shape with a class such as `aspect-video`, and both images fill it.

The handle follows a drag with no delay, and glides to a press, a key or a value your app sets. With reduced motion, or with the motion level at `none`, it moves at once. A finger that moves across the direction of the handle scrolls the page.

In a right-to-left page the before image is on the right, and the value counts from there.

## Composition

Use the following composition to build an image compare:

```text
t0ImageCompare
├── t0ImageCompareBefore
├── t0ImageCompareAfter
└── t0ImageCompareHandle
```

## Labels

Put `t0ImageCompareBefore` and `t0ImageCompareAfter` on a `div` to add a label to the image. The label is cut off with its image. Give the `img` inside `size-full object-cover`.

::preview name="image-compare-labels"

## Vertical

Use `orientation="vertical"` to move the handle up and down. The before image is at the top. The value counts from the bottom, so the arrow up key raises both the value and the handle, and at 0 the frame shows the before image alone.

::preview name="image-compare-vertical"

## Handle

Put an icon of your own in the handle, and color the line with a class such as `before:bg-amber-400`.

::preview name="image-compare-handle"

## Controlled

Bind `[(value)]` to read the value and to set it.

::preview name="image-compare-controlled"

```ts
readonly position = signal<number | number[]>(50);
```

## Disabled

Set `disabled` to keep the handle where it is. With `readOnly` the handle takes focus and does not move.

::preview name="image-compare-disabled"

## API Reference

### ImageCompare

The `t0ImageCompare` directive goes on any element and wraps the ui-sdk slider.

| Input          | Type                         | Default        |
| -------------- | ---------------------------- | -------------- |
| `value`        | `number \| number[]`         | -              |
| `defaultValue` | `number \| number[]`         | `min`          |
| `min`          | `number`                     | `0`            |
| `max`          | `number`                     | `100`          |
| `step`         | `number`                     | `1`            |
| `largeStep`    | `number`                     | `10`           |
| `orientation`  | `"horizontal" \| "vertical"` | `"horizontal"` |
| `disabled`     | `boolean`                    | `false`        |
| `readOnly`     | `boolean`                    | `false`        |
| `required`     | `boolean`                    | `false`        |
| `name`         | `string`                     | -              |
| `form`         | `string`                     | -              |
| `class`        | `string`                     | -              |

Pass one number. Of an array, only the first number places the handle. `name` submits the value with a native form, and `form` names a form the frame is not inside.

| Output                | Type                 |
| --------------------- | -------------------- |
| `(valueChange)`       | `number \| number[]` |
| `(beforeValueChange)` | `SliderValueChange`  |
| `(valueCommit)`       | `SliderValueCommit`  |
| `(touch)`             | `void`               |

`(beforeValueChange)` runs before each change, and `$event.cancel()` keeps the current value. `(valueCommit)` runs once, when a drag, a press or a key ends. `(touch)` emits when focus leaves the handle. Bind `[formField]` or `[formControl]` to use the frame in a form.

See the [ui-sdk Slider](https://ui-sdk.dev/docs/components/slider#api-reference) documentation for the rest.

### ImageCompareBefore

The `t0ImageCompareBefore` directive goes on an `img`, or on an element around one. It is drawn over the after image, and shows the part before the handle.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### ImageCompareAfter

The `t0ImageCompareAfter` directive goes on an `img`, or on an element around one. It gives the frame its height.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### ImageCompareHandle

The `t0ImageCompareHandle` directive goes on an empty `div` after the images. It draws the line and the thumb. Content you put in it replaces the icon.

| Input              | Type     | Default |
| ------------------ | -------- | ------- |
| `aria-label`       | `string` | -       |
| `aria-labelledby`  | `string` | -       |
| `aria-describedby` | `string` | -       |
| `class`            | `string` | -       |
