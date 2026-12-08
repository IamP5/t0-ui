---
title: Card
description: Displays a card with header, content, and footer.
---

::preview name="card" previewClass="h-[30rem]"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/card
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="card" title="components/ui/card/card.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
```

```angular-html
<div t0Card>
  <div t0CardHeader>
    <div t0CardTitle>Card Title</div>
    <div t0CardDescription>Card Description</div>
    <div t0CardAction>Card Action</div>
  </div>
  <div t0CardContent>
    <p>Card Content</p>
  </div>
  <div t0CardFooter>
    <p>Card Footer</p>
  </div>
</div>
```

## Composition

Use the following composition to build a card:

```text
t0Card
├── t0CardHeader
│   ├── t0CardTitle
│   ├── t0CardDescription
│   └── t0CardAction
├── t0CardContent
└── t0CardFooter
```

## Size

Use `size="sm"` on `t0Card` to set the size of the card to small. The small size variant uses smaller spacing.

::preview name="card-small" previewClass="h-96"

## Spacing

In addition to the `size` input, you can use the `--card-spacing` CSS variable to control the spacing between sections and the inset of card parts.

::preview name="card-spacing" previewClass="h-[34rem]"

Use negative margins with `-mx-(--card-spacing)` to make content go edge to edge while keeping it aligned with the card inset. When the edge-to-edge content sits above a footer, use `-mb-(--card-spacing)` on `t0CardContent` to remove the section gap.

::preview name="card-edge-to-edge" previewClass="h-[24rem]"

## Image

Add an `<img>` before `t0CardHeader` to create a card with an image. The card drops its top padding and rounds the image's top corners.

::preview name="card-image" previewClass="h-[32rem]"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="card-rtl" direction="rtl" previewClass="h-[30rem]"

## API Reference

Every part is a directive that adds classes and a `data-slot`. Put it on any element, and pass `class` to merge your own classes over the part's.

### Card

The `t0Card` directive is the root container for card content.

| Input   | Type                | Default     |
| ------- | ------------------- | ----------- |
| `size`  | `"default" \| "sm"` | `"default"` |
| `class` | `ClassValue`        | -           |

### CardHeader

The `t0CardHeader` directive is used for a title, description, and optional action.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### CardTitle

The `t0CardTitle` directive is used for the card title. It adds no heading role: put it on an `<h2>` or another heading when the title starts a section.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### CardDescription

The `t0CardDescription` directive is used for helper text under the title.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### CardAction

The `t0CardAction` directive places content in the top-right of the header (for example, a button or a badge).

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### CardContent

The `t0CardContent` directive is used for the main card body.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### CardFooter

The `t0CardFooter` directive is used for actions and secondary content at the bottom of the card.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

## Changelog

### Spacing Variable

The t0-ui card has used the `--card-spacing` variable since its first version, so there is nothing to upgrade. The root sets it to `--spacing(4)`, and to `--spacing(3)` with `size="sm"`. The header, content and footer take their inset from it.

To customize card spacing, set `--card-spacing` on `t0Card` with an arbitrary property class:

```angular-html
<div t0Card class="[--card-spacing:--spacing(6)]">...</div>
```
