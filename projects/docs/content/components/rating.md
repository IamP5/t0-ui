---
title: Rating
description: A row of stars that picks or shows a score, whole or half.
---

::preview name="rating"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/rating
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular@1.88.0 @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/form-touch
```

::step Copy and paste the following code into your project.

::source name="rating" title="components/ui/rating/rating.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Rating } from '@/components/ui/rating/rating';
```

```angular-html
<div t0Rating [defaultValue]="3" aria-label="Rating"></div>
```

The rating draws its own stars, five unless you set `max`. Set `defaultValue` to start with a score, or bind `[(value)]` to own it. Without either, the value is `null` and no star is filled.

The rating is a radio group with one radio per star. It is one tab stop. The arrow keys move to the next or previous score and pick it, and stop at the ends unless you set `loop`. Give the rating an `aria-label`, or put it in a [Field](/docs/components/field) whose label names it.

A mouse over the stars previews the score it would pick. While it rests there the stars keep showing that preview, also when an arrow key changes the score. Set `[previewOnHover]="false"` to turn the preview off. The stars fill one after the other, and the ones a new score fills pop. A press on a star the preview has already filled pops that star alone. With reduced motion, or with the motion level at `none`, the new score shows at once.

## Half Stars

Set `[step]="0.5"` to split each star in two. Each half is its own radio, with a name such as "2.5 stars".

::preview name="rating-half"

## Size

Use the `size` input to change the size of the stars.

::preview name="rating-sizes"

For a size of your own, put an icon with a `size-*` class in the rating, as [Icon and Color](#icon-and-color) shows.

```angular-html
<div t0Rating aria-label="Rating">
  <ng-template><svg lucideStar class="size-8" /></ng-template>
</div>
```

## Read-Only

Set `readOnly` to show a score that cannot change, such as an average. Any score shows, and 4.2 fills a fifth of the last star. A screen reader reads the rating as one image. Name it with `getValueLabel`, because an `aria-label` would replace the score. In a [Field](/docs/components/field) it reads the label first and then the score.

::preview name="rating-read-only"

## With a Word

Read `state()` from a template reference to show the score beside the stars. `highlighted` is the score under the pointer, and `value` the picked one. Set `deselectable` to let a press on the picked star clear the score. The stars keep the preview until the pointer leaves them.

::preview name="rating-label"

## Icon and Color

Put an `<ng-template>` with an icon in the rating to replace the star. It is drawn twice for each star, once empty and once full. `let-star` gives the number of the star, from 1, if each needs its own icon. A text color on the rating colors the full stars.

The full icon is filled with that color, so it has to be one closed shape, such as a heart. In Phosphor and Remix Icon take the filled form of the icon, because the outline form stays an outline.

::preview name="rating-icon"

## Form

Bind the rating to a field with `[formField]`. The field holds a number or `null`. A field that the form makes `readonly` does not lock the rating by itself, so bind `[readOnly]` too, as in `[readOnly]="review.stay().readonly()"`.

::preview name="rating-field"

## API Reference

### Rating

The `t0Rating` component goes on any element and wraps the ui-sdk rating.

| Input            | Type                                     | Default     |
| ---------------- | ---------------------------------------- | ----------- |
| `size`           | `"default" \| "sm" \| "lg"`              | `"default"` |
| `value`          | `number \| null`                         | -           |
| `defaultValue`   | `number \| null`                         | `null`      |
| `max`            | `number`                                 | `5`         |
| `step`           | `number`                                 | `1`         |
| `deselectable`   | `boolean`                                | `false`     |
| `disabled`       | `boolean`                                | `false`     |
| `readOnly`       | `boolean`                                | `false`     |
| `required`       | `boolean`                                | `false`     |
| `name`           | `string`                                 | -           |
| `form`           | `string`                                 | -           |
| `loop`           | `boolean`                                | `false`     |
| `previewOnHover` | `boolean`                                | `true`      |
| `getValueLabel`  | `(value: number, max: number) => string` | `"3 stars"` |
| `controller`     | `RatingController`                       | -           |
| `debug`          | `boolean`                                | `false`     |
| `class`          | `string`                                 | -           |

`step` is a fraction of a star. `name` submits the score with a native form, and `form` names a form the rating is not inside. `getValueLabel` names each radio, and the whole rating when it is read-only.

| Output                | Type                          |
| --------------------- | ----------------------------- |
| `(valueChange)`       | `number \| null`              |
| `(beforeValueChange)` | `{ value, reason, cancel() }` |
| `(touch)`             | `void`                        |

`(beforeValueChange)` runs before a press or a key changes the score, with the score it would set, the reason, and a `cancel()` that keeps the score as it is. `(touch)` emits when focus leaves the rating.

| Content         | What it does                                                       |
| --------------- | ------------------------------------------------------------------ |
| `<ng-template>` | The icon in place of the star. Its context is the number of the star |

`exportAs` is `t0Rating`. The reference has `state()`, with `value`, `highlighted`, `disabled`, `readOnly` and `required`, and `items()`, the numbers of the stars.
