---
title: Button
description: Displays a button or a component that looks like a button.
links:
  doc: https://example.com/button
---

::preview name="button"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@latest add @t0/button
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular
```

::step Copy and paste the following code into your project.

::source name="button" title="components/ui/button/button.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts title="save-button.ts" showLineNumbers
import { Button } from '@/components/ui/button/button';
```

## Examples

### Size

::preview name="button-size" align="start" previewClass="*:data-[slot=accordion]:max-w-sm h-[300px]" hideCode

### Outline

```html
:::callout
<button t0Button variant="outline">Outline</button>
```

## API Reference

### Button

| Prop | Type | Default |
| --- | :---: | ---: |
| `variant` | `"default" \| "outline"` | `"default"` |
| `size` | `"sm" \| "lg"` | — |
