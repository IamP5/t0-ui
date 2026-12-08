---
title: Aspect Ratio
description: Displays content within a desired ratio.
---

::preview name="aspect-ratio"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/aspect-ratio
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="aspect-ratio" title="components/ui/aspect-ratio/aspect-ratio.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { AspectRatio } from '@/components/ui/aspect-ratio/aspect-ratio';
```

```angular-html
<div t0AspectRatio [ratio]="16 / 9">
  <img src="..." alt="Image" class="absolute inset-0 size-full rounded-md object-cover" />
</div>
```

The box takes its width from where it sits or from `class`, and its height from the ratio. Give the image `absolute inset-0 size-full` so it fills the box, as a Next.js `Image` with `fill` does. The box adds no role and no name, so give the image its `alt`.

## Square

A square aspect ratio using `[ratio]="1 / 1"`. This is useful for displaying images in a square format.

::preview name="aspect-ratio-square"

## Portrait

A portrait aspect ratio using `[ratio]="9 / 16"`. This is useful for displaying images in a portrait format.

::preview name="aspect-ratio-portrait" previewClass="h-96"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="aspect-ratio-rtl" direction="rtl" previewClass="h-96"

## API Reference

### AspectRatio

The `t0AspectRatio` directive goes on any element, usually a `div`, and displays its content within a desired ratio. It sets `data-slot="aspect-ratio"`, writes the ratio to the `--ratio` custom property and sizes the element with `relative aspect-(--ratio)`.

| Input   | Type     | Default | Required |
| ------- | -------- | ------- | -------- |
| `ratio` | `number` | -       | Yes      |
| `class` | `string` | -       | No       |
