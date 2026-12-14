---
title: JSON Viewer
description: A JSON value as a tree that opens and closes, with a copy button on each row.
---

::preview name="json-viewer" previewClass="h-150"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/json-viewer
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/copy-button @t0/press @t0/tree-view
```

::step Copy and paste the following code into your project.

::source name="json-viewer" title="components/ui/json-viewer/json-viewer.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { JsonViewer } from '@/components/ui/json-viewer/json-viewer';
```

```angular-html
<div t0JsonViewer aria-label="Order" name="order" [value]="order()"></div>
```

Bind the value itself, not its text: call `JSON.parse` first. The viewer shows what `JSON.stringify` would write, so a date shows as its text.

An object shows its first three keys and a list shows how many items it has. `name` stands for the whole value, in the first row and at the start of each path.

## Open Rows

`defaultExpandedDepth` is the number of levels that are open at first. It is 1 unless you set it, and 0 shows one closed row.

When `value` changes, the rows a person opened stay open and the ones they closed stay closed.

To open and close rows from elsewhere, pass a controller of ui-sdk. `expand('package.scripts')` opens one row.

::preview name="json-viewer-controller" previewClass="h-120"

## Long Lists

A list or an object shows `pageSize` children, 100 unless you set it. A row at the end shows the next ones. The viewer does not read the items it does not show, so a list of 10,000 items opens as fast as a short one.

::preview name="json-viewer-long" previewClass="h-120"

A text of more than 300 characters is cut, and a press on its row shows all of it.

The viewer is as tall as its rows. To keep it at one height, put it in a [Scroll Area](/docs/components/scroll-area).

## Copy

The row under the mouse and the row with focus have a copy button. It copies a text without its quotes, and an object or a list as indented JSON. It copies the whole value, also the part that does not show.

An object that holds itself has no copy button, because it is not JSON. An empty text has none either.

## Colors

The colors come from the theme: `--chart-4` and `--chart-1` for a text, and `--primary` for a number, `true` and `false`. A theme in grays gives grays. Each value has `data-type`, so a class on the viewer can set other ones.

::preview name="json-viewer-colors"

The type is `string`, `number`, `boolean`, `null`, `undefined`, `object` or `array`.

## Keyboard

| Key                    | What it does                                                                 |
| ---------------------- | ---------------------------------------------------------------------------- |
| `ArrowDown`, `ArrowUp` | Goes to the next or the previous row                                         |
| `ArrowRight`           | Opens a closed row, and goes to the first child of an open one               |
| `ArrowLeft`            | Closes an open row, and goes to the parent of a closed one                   |
| `Enter`                | Opens or closes a row, shows more rows, or shows all of a text that was cut  |
| `Tab`                  | Goes from a row to its copy button, and then out of the viewer               |
| `Ctrl+C`, `Command+C`  | Copies the value of the row with focus, when no text is selected             |
| `Home`, `End`          | Goes to the first or the last row                                            |

The other keys are those of the [Tree View](/docs/components/tree-view#keyboard).

## Accessibility

- The viewer is a tree. `aria-label` names it, and it is "JSON" without one.
- The name of a row is its key and its value. The copy button is named by the path, such as "Copy order.items[0].sku".
- "Show more" gives its focus to the first new row.
- The quotes, the brackets and the words tell the types apart, so nobody needs to see the colors.
- JSON is written from left to right, so the viewer is too in a page from right to left.

## API Reference

### JsonViewer

| Input                  | Type             | Default  |
| ---------------------- | ---------------- | -------- |
| `value`                | `unknown`        | required |
| `name`                 | `string`         | `'root'` |
| `defaultExpandedDepth` | `number`         | `1`      |
| `pageSize`             | `number`         | `100`    |
| `controller`           | `TreeController` | -        |
| `aria-label`           | `string`         | `'JSON'` |
| `class`                | `string`         | -        |

`createTreeController()` comes from `@ui-sdk/angular/tree`. Each row has its path in `data-path`.

### JsonViewerRows

`t0JsonViewerRows` draws the rows of one object or list. The viewer uses it inside, and it does nothing on its own.
