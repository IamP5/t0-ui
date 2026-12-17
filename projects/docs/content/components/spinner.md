---
title: Spinner
description: An indicator that can be used to show a loading state.
---

::preview name="spinner"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/spinner
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="spinner" title="components/ui/spinner/spinner.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Spinner } from '@/components/ui/spinner/spinner';
```

```angular-html
<svg t0Spinner />
```

Put `t0Spinner` on an empty `<svg>`. The part draws the icon into it, so add no lucide attribute next to it. It has `role="status"` and the name "Loading", so a screen reader announces it. When the text beside it already says what is loading, as in a button or a badge, add `aria-hidden="true"` so the label is not read twice.

## Customization

You can replace the default spinner icon with any other icon by editing the `Spinner` component.

::preview name="spinner-custom"

```ts showLineNumbers title="components/ui/spinner/spinner.ts"
import { Component, computed, input } from '@angular/core';
import { LucideLoader, lucideIconTemplate } from '@lucide/angular';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

@Component({
  selector: 'svg[t0Spinner]',
  template: lucideIconTemplate,
  host: {
    'data-slot': 'spinner',
    role: 'status',
    'aria-label': 'Loading',
    '[class]': 'classes()',
  },
})
export class Spinner extends LucideLoader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  protected readonly classes = computed(() => override('size-4 motion-spin', this.userClass()));
}
```

## Size

Use the `size-*` utility class to change the size of the spinner.

::preview name="spinner-size"

## Button

Add a spinner to a button to indicate a loading state. Place the spinner before the label with `data-icon="inline-start"` for a start position, or after the label with `data-icon="inline-end"` for an end position.

::preview name="spinner-button"

## Badge

Add a spinner to a badge to indicate a loading state. Place the spinner before the label with `data-icon="inline-start"` for a start position, or after the label with `data-icon="inline-end"` for an end position.

::preview name="spinner-badge"

## Input Group

::preview name="spinner-input-group"

## Empty

::preview name="spinner-empty" previewClass="h-[430px]"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="spinner-rtl" direction="rtl"

## API Reference

### Spinner

The `t0Spinner` component goes on an empty `<svg>` and draws lucide's `loader-circle` icon, turning. It turns once a second and follows `--motion-speed`. It stands still with the motion level at `none`, and still turns with reduced motion, because it says that work is in progress. It sets `data-slot="spinner"`, `role="status"` and `aria-label="Loading"`; write your own `aria-label` to give it another name. A class you pass wins over the class it replaces, so `size-8` replaces `size-4`, and a `text-*` class sets its color.

| Input         | Type      | Default |
| ------------- | --------- | ------- |
| `class`       | `string`  | -       |
| `aria-hidden` | `boolean` | `false` |

The part extends lucide's icon component, so it also takes lucide's `strokeWidth`, `absoluteStrokeWidth` and `color` inputs.
