---
title: Collapsible
description: An interactive component which expands/collapses a panel.
links:
  doc: https://ui-sdk.dev/docs/components/collapsible
  api: https://ui-sdk.dev/docs/components/collapsible#api-reference
---

::preview name="collapsible" align="start"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/collapsible
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button
```

::step Copy and paste the following code into your project.

::source name="collapsible" title="components/ui/collapsible/collapsible.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
```

```angular-html
<div t0Collapsible>
  <button t0CollapsibleTrigger>Can I use this in my project?</button>
  <div t0CollapsiblePanel>
    Yes. Free to use for personal and commercial projects. No attribution required.
  </div>
</div>
```

## Composition

Use the following composition to build a `Collapsible`:

```text
t0Collapsible
├── t0CollapsibleTrigger
└── t0CollapsiblePanel
```

## Controlled State

Bind the `open` input with `[(open)]` to control the state, or listen to `(openChange)`.

```angular-ts showLineNumbers
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-example',
  imports: [Collapsible, CollapsiblePanel, CollapsibleTrigger],
  template: `
    <div t0Collapsible [(open)]="open">
      <button t0CollapsibleTrigger>Toggle</button>
      <div t0CollapsiblePanel>Content</div>
    </div>
  `,
})
export class Example {
  protected readonly open = signal(false);
}
```

## Basic

::preview name="collapsible-basic" align="start"

## Settings Panel

Use a trigger button to reveal additional settings.

::preview name="collapsible-settings"

## File Tree

Use nested collapsibles to build a file tree.

::preview name="collapsible-file-tree" previewClass="h-[36rem]"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="collapsible-rtl" direction="rtl" align="start"

## Animation

The panel opens and closes at once, as in shadcn/ui. Add `class="motion-collapse"` to it to move its height and fade its content. Put any padding on an element inside the panel, because padding on the panel itself stops it from closing to nothing.

```angular-html
<div t0CollapsiblePanel class="motion-collapse">
  <div class="pt-3">…</div>
</div>
```

With reduced motion the content of an opening panel only fades in, and a closing one is gone at once. With the motion level at `none` the panel opens at once.

::preview name="collapsible-animated" align="start" previewClass="h-72"

## API Reference

Each part is a directive that puts a ui-sdk collapsible part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/collapsible#api-reference) documentation for more information.

### Collapsible

The `t0Collapsible` directive goes on the element that holds the trigger and the panel. It adds no classes of its own and sets `data-open` or `data-closed` with the state.

| Input or output        | Type                          | Default |
| ---------------------- | ----------------------------- | ------- |
| `open`                 | `boolean`                     | -       |
| `defaultOpen`          | `boolean`                     | `false` |
| `disabled`             | `boolean`                     | `false` |
| `controller`           | `CollapsibleController`       | -       |
| `(openChange)`         | `boolean`                     | -       |
| `(beforeOpenChange)`   | `{ value, reason, cancel() }` | -       |
| `(openChangeComplete)` | `boolean`                     | -       |

### CollapsibleTrigger

The `t0CollapsibleTrigger` directive goes on a `button` element that opens and closes the panel. It sets `aria-expanded`, and `data-open` or `data-closed`. With no `variant`, it stays unstyled. Set `variant` to style it as a [Button](/docs/components/button), in place of upstream's `render={<Button />}`.

| Input     | Type                                                                                 | Default     |
| --------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant` | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`        | -           |
| `size`    | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` |
| `class`   | `ClassValue`                                                                         | -           |

### CollapsiblePanel

The `t0CollapsiblePanel` directive goes on the element that holds the content. It is shadcn's `CollapsibleContent`. A closed panel stays in the page, hidden. Set `hiddenUntilFound` to let the browser's find in page match its text and open it. To animate it, see [Animation](#animation).

| Input              | Type         | Default |
| ------------------ | ------------ | ------- |
| `keepMounted`      | `boolean`    | `false` |
| `hiddenUntilFound` | `boolean`    | `false` |
| `class`            | `ClassValue` | -       |
