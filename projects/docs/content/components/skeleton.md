---
title: Skeleton
description: Use to show a placeholder while content is loading.
---

::preview name="skeleton"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/skeleton
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="skeleton" title="components/ui/skeleton/skeleton.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Skeleton } from '@/components/ui/skeleton/skeleton';
```

```angular-html
<div t0Skeleton class="h-[20px] w-[100px] rounded-full"></div>
```

A skeleton has no size of its own. Give it one with `class`, and add `rounded-full` for a circle. It adds no role and no name, so a screen reader skips it. Say that content is loading on the region around the skeletons, with `aria-busy="true"` or a `role="status"` element that has a label, and remove the skeletons when the content arrives.

## Avatar

::preview name="skeleton-avatar"

## Card

::preview name="skeleton-card" previewClass="h-80"

## Text

::preview name="skeleton-text"

## Form

::preview name="skeleton-form"

## Table

::preview name="skeleton-table"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="skeleton-rtl" direction="rtl"

## Shimmer

Set `variant="shimmer"` to move a band over the block in place of the pulse. With reduced motion, or with the motion level at `none`, both variants stand still.

::preview name="skeleton-shimmer"

To change the color of the band, set `--shimmer-color`, such as `[--shimmer-color:var(--border)]`, and the same with `dark:` in front for dark mode. `--shimmer-duration` is the time of one pass, 2 seconds unless you set it.

## API Reference

### Skeleton

The `t0Skeleton` directive goes on any element, usually an empty `div`, and draws a muted block that pulses. It sets `data-slot="skeleton"`. A class you pass wins over the class it replaces, so `rounded-full` replaces `rounded-md` and a `bg-*` class replaces `bg-muted`.

| Input     | Type                   | Default   |
| --------- | ---------------------- | --------- |
| `variant` | `"pulse" \| "shimmer"` | `"pulse"` |
| `class`   | `string`               | -         |

The shimmer draws the band as a background image and hides the text of the block, so give it no `bg-linear-*` class of its own. shadcn/ui has no `variant`.
