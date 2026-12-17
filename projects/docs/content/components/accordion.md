---
title: Accordion
description: A vertically stacked set of interactive headings that each reveal a section of content.
---

::preview name="accordion" align="start" previewClass="*:*:data-[slot=accordion]:max-w-sm h-[400px]"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/accordion
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="accordion" title="components/ui/accordion/accordion.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts showLineNumbers
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion/accordion';
```

```angular-html showLineNumbers
<div t0Accordion [defaultValue]="['item-1']">
  <div t0AccordionItem value="item-1">
    <h3 t0AccordionHeader>
      <button t0AccordionTrigger>Is it accessible?</button>
    </h3>
    <div t0AccordionPanel>Yes. It adheres to the WAI-ARIA design pattern.</div>
  </div>
</div>
```

## Composition

Use the following composition to build an accordion:

```text
t0Accordion
├── t0AccordionItem
│   ├── t0AccordionHeader
│   │   └── t0AccordionTrigger
│   └── t0AccordionPanel
└── t0AccordionItem
    ├── t0AccordionHeader
    │   └── t0AccordionTrigger
    └── t0AccordionPanel
```

Each part is a directive on an element you write. Put the trigger button inside a heading that has `t0AccordionHeader`, and use the heading level that fits the page around it.

## Basic

A basic accordion that shows one item at a time. The first item is open by default.

::preview name="accordion-basic" align="start" previewClass="*:*:data-[slot=accordion]:max-w-sm h-[440px]"

## Multiple

Use the `multiple` input to allow multiple items to be open at the same time.

::preview name="accordion-multiple" align="start" previewClass="*:*:data-[slot=accordion]:max-w-sm h-[450px]"

## Disabled

Use the `disabled` input on `t0AccordionItem` to disable individual items. The trigger of a disabled item stays focusable.

::preview name="accordion-disabled" align="start" previewClass="*:*:data-[slot=accordion]:max-w-sm h-[300px]"

## Borders

Add `border` to the `t0Accordion` and `border-b last:border-b-0` to the `t0AccordionItem` to add borders to the items.

::preview name="accordion-borders" align="start" previewClass="*:*:data-[slot=accordion]:max-w-sm h-auto min-h-[300px]"

## Card

Wrap the `t0Accordion` in a `t0Card`.

::preview name="accordion-card" align="start" previewClass="*:*:data-[slot=accordion]:max-w-sm h-auto min-h-[435px]"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="accordion-rtl" align="start" direction="rtl" previewClass="h-[440px]"

## API Reference

The parts are built on the accordion of ui-sdk. An accordion's value is always an array of item values, also when only one item can be open.

### Accordion

The `t0Accordion` directive goes on the element that holds the items.

| Input              | Type                  | Default     |
| ------------------ | --------------------- | ----------- |
| `value`            | `string[]`            | `undefined` |
| `defaultValue`     | `string[]`            | `undefined` |
| `multiple`         | `boolean`             | `false`     |
| `collapsible`      | `boolean`             | `true`      |
| `disabled`         | `boolean`             | `false`     |
| `keepMounted`      | `boolean`             | `false`     |
| `hiddenUntilFound` | `boolean`             | `false`     |
| `controller`       | `AccordionController` | `undefined` |

| Output              | Payload                |
| ------------------- | ---------------------- |
| `valueChange`       | `string[]`             |
| `beforeValueChange` | `AccordionValueChange` |

Bind `[(value)]` to control the open items. With `[collapsible]="false"`, the open item stays open until another item replaces it.

### AccordionItem

The `t0AccordionItem` directive goes on the element that holds one header and its panel.

| Input      | Type      | Default        |
| ---------- | --------- | -------------- |
| `value`    | `string`  | a generated id |
| `disabled` | `boolean` | `false`        |

| Output               | Payload                    |
| -------------------- | -------------------------- |
| `beforeOpenChange`   | `AccordionItemOpenChange`  |
| `openChangeComplete` | `boolean`                  |

### AccordionHeader

The `t0AccordionHeader` directive goes on the heading around the trigger. It has no inputs.

### AccordionTrigger

The `t0AccordionTrigger` component goes on the `button` that opens and closes its item. It draws a chevron after its content.

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `disabled` | `boolean` | `false` |

### AccordionPanel

The `t0AccordionPanel` component goes on the element that its trigger shows and hides, and stands for shadcn's `AccordionContent`. It puts your `class` on an element inside it, so padding does not stop the panel collapsing. The height moves and the content fades. With reduced motion an opening panel only fades in, and a closing one is gone at once. With the motion level at `none` the panel opens at once.

| Input              | Type      | Default |
| ------------------ | --------- | ------- |
| `keepMounted`      | `boolean` | `false` |
| `hiddenUntilFound` | `boolean` | `false` |
