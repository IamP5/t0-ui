---
title: Separator
description: Visually or semantically separates content.
---

::preview name="separator"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/separator
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.24 @ui-sdk/core@0.1.0-beta.24 clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="separator" title="components/ui/separator/separator.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Separator } from '@/components/ui/separator/separator';
```

```angular-html
<div t0Separator></div>
```

## Vertical

Use `orientation="vertical"` for a vertical separator. It takes its height from the row around it, so put it in a flex or grid row.

::preview name="separator-vertical"

## Menu

Vertical separators between menu items with descriptions.

::preview name="separator-menu"

## List

Horizontal separators between list items.

::preview name="separator-list"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="separator-rtl" direction="rtl"

## API Reference

### Separator

The `t0Separator` directive wraps ui-sdk's separator and draws a line between groups of content. It sets `data-slot="separator"`, `role="separator"` and `aria-orientation`, and `data-orientation` for styling.

| Input         | Type                         | Default        |
| ------------- | ---------------------------- | -------------- |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` |
| `decorative`  | `boolean`                    | `false`        |
| `class`       | `string`                     | -              |
| `debug`       | `boolean`                    | -              |

`decorative` sets `role="none"`, so a screen reader skips the line. Use it when the content around the line already says the two sides are separate, such as the word "or" between two buttons. Leave it off when the line divides groups a screen reader should hear as separate, such as groups of menu items.

`debug` logs every state change of the separator to the console in development builds.

On an `hr` element, add `class="border-0"`, because the browser's own border would double the line.

```angular-html
<div class="flex h-5 items-center gap-4">
  <span>Blog</span>
  <div t0Separator orientation="vertical"></div>
  <span>Docs</span>
</div>
```
