---
title: Resizable
description: Accessible resizable panel groups and layouts with keyboard support.
links:
  doc: https://ui-sdk.dev/docs/components/resizable
  api: https://ui-sdk.dev/docs/components/resizable#api-reference
---

::preview name="resizable" previewClass="h-80"

## About

The `Resizable` component is built on top of [@ui-sdk/angular/resizable](https://ui-sdk.dev/docs/components/resizable) by [ui-sdk](https://ui-sdk.dev).

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/resizable
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="resizable" title="components/ui/resizable/resizable.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Resizable, ResizableHandle, ResizablePanel } from '@/components/ui/resizable/resizable';
```

```angular-html
<div t0Resizable orientation="horizontal">
  <div t0ResizablePanel>One</div>
  <div t0ResizableHandle aria-label="Resize One"></div>
  <div t0ResizablePanel>Two</div>
</div>
```

## Composition

Use the following composition to build a `Resizable`:

```text
t0Resizable
├── t0ResizablePanel
├── t0ResizableHandle
└── t0ResizablePanel
```

## Vertical

Use `orientation="vertical"` for vertical resizing.

::preview name="resizable-vertical"

## Handle

Use the `withHandle` input on `t0ResizableHandle` to show a visible handle. The grip grows and takes the ring color while the pointer can grab it and during a drag, and takes the color on keyboard focus.

::preview name="resizable-handle"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="resizable-rtl" direction="rtl"

## API Reference

Each part is a directive that puts a ui-sdk resizable part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/resizable#api-reference) documentation for more information.

### Resizable

The `t0Resizable` directive goes on the element that holds the panels and handles. It is shadcn's `ResizablePanelGroup`. Give it a height, because a panel has no height of its own. It sets `data-orientation`, and `data-dragging` while a handle is dragged.

| Input or output        | Type                          | Default        |
| ---------------------- | ----------------------------- | -------------- |
| `orientation`          | `"horizontal" \| "vertical"`  | `"horizontal"` |
| `layout`               | `number[]`                    | -              |
| `defaultLayout`        | `number[]`                    | -              |
| `disabled`             | `boolean`                     | `false`        |
| `step`                 | `number`                      | `1`            |
| `largeStep`            | `number`                      | `10`           |
| `autoSaveId`           | `string`                      | -              |
| `storage`              | `ResizableStorage`            | -              |
| `controller`           | `ResizableController`         | -              |
| `class`                | `ClassValue`                  | -              |
| `(layoutChange)`       | `number[]`                    | -              |
| `(beforeLayoutChange)` | `{ value, reason, cancel() }` | -              |
| `(layoutCommit)`       | `{ value, reason, cancel() }` | -              |

Bind `layout` with `[(layout)]` to control the sizes, one percentage per panel. `(layoutCommit)` runs once when a drag or a key ends, so read it to save a layout, or set `autoSaveId` to save it for you.

### ResizablePanel

The `t0ResizablePanel` directive goes on each panel. It adds no classes and clips its content. A size is a percentage as a number, such as `25`, or a string with `%`, `px` or `rem`, such as `"25%"` or `"240px"`.

| Input           | Type            | Default |
| --------------- | --------------- | ------- |
| `defaultSize`   | `ResizableSize` | -       |
| `minSize`       | `ResizableSize` | -       |
| `maxSize`       | `ResizableSize` | -       |
| `collapsible`   | `boolean`       | `false` |
| `collapsedSize` | `ResizableSize` | -       |
| `id`            | `string`        | -       |

### ResizableHandle

The `t0ResizableHandle` component goes on the element between two panels. It is a focusable `separator`: drag it, or focus it and press the arrow keys along the group's axis. Name each handle with `aria-label`.

| Input        | Type         | Default |
| ------------ | ------------ | ------- |
| `withHandle` | `boolean`    | `false` |
| `disabled`   | `boolean`    | `false` |
| `class`      | `ClassValue` | -       |

## Changelog

### react-resizable-panels v4

Upstream moved to `react-resizable-panels` v4 on 2025-02-02. The t0-ui parts never used it, so there is nothing to upgrade. The names of v4 map to these:

| react-resizable-panels v4 | t0-ui                       |
| ------------------------- | --------------------------- |
| `Group`                   | `t0Resizable`               |
| `Separator`               | `t0ResizableHandle`         |
| `orientation` prop        | `orientation` input         |
| `defaultSize="50%"`       | `defaultSize="50%"`         |
| `onLayoutChange`          | `(layoutChange)`            |
| `panelRef` prop           | `controller` input          |
| `aria-orientation`        | `data-orientation`          |
