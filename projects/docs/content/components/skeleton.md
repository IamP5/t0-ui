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

## API Reference

### Skeleton

The `t0Skeleton` directive goes on any element, usually an empty `div`, and draws a pulsing muted block. It sets `data-slot="skeleton"`. A class you pass wins over the class it replaces, so `rounded-full` replaces `rounded-md` and a `bg-*` class replaces `bg-muted`.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |
