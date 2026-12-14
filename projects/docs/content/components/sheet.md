---
title: Sheet
description: Extends the Dialog component to display content that complements the main content of the screen.
links:
  doc: https://ui-sdk.dev/docs/components/dialog
  api: https://ui-sdk.dev/docs/components/dialog#api-reference
---

::preview name="sheet"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/sheet
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 @lucide/angular class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/popup
```

::step Copy and paste the following code into your project.

::source name="sheet" title="components/ui/sheet/sheet.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Sheet,
  SheetBackdrop,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet/sheet';
```

```angular-html
<ng-container t0Sheet>
  <button t0SheetTrigger variant="outline">Open</button>
  <div t0SheetBackdrop></div>
  <div t0SheetContent>
    <div t0SheetHeader>
      <h2 t0SheetTitle>Are you absolutely sure?</h2>
      <p t0SheetDescription>This action cannot be undone.</p>
    </div>
  </div>
</ng-container>
```

## Composition

Use the following composition to build a `Sheet`:

```text
t0Sheet
├── t0SheetTrigger
├── t0SheetBackdrop
└── t0SheetContent
    ├── t0SheetHeader
    │   ├── t0SheetTitle
    │   └── t0SheetDescription
    └── t0SheetFooter
```

## Side

Use the `side` input on `t0SheetContent` to set the edge of the screen where the sheet appears. Values are `top`, `right`, `bottom`, or `left`.

::preview name="sheet-side"

## No Close Button

Set `[showCloseButton]="false"` on `t0SheetContent` to hide the close button.

::preview name="sheet-no-close-button"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="sheet-rtl" direction="rtl"

## API Reference

Each part is a directive that puts a ui-sdk dialog part on an element you write. See the [ui-sdk Dialog](https://ui-sdk.dev/docs/components/dialog#api-reference) documentation for more information.

### Sheet

The `t0Sheet` directive goes on the element that holds the trigger, the backdrop and the content, often an `ng-container`. It adds no classes of its own. With `modal` unset, the page behind the sheet is inert and does not scroll, and focus stays inside the sheet.

| Input or output        | Type                                       | Default    |
| ---------------------- | ------------------------------------------ | ---------- |
| `open`                 | `boolean`                                  | -          |
| `defaultOpen`          | `boolean`                                  | `false`    |
| `modal`                | `boolean \| "trap-focus"`                  | `true`     |
| `closeOnOutsidePress`  | `boolean`                                  | `true`     |
| `dismissible`          | `boolean`                                  | `true`     |
| `presentation`         | `"dialog" \| "sheet" \| "auto"`            | `"dialog"` |
| `persistentElements`   | `(string \| Element)[] \| () => Element[]` | -          |
| `controller`           | `DialogController`                         | -          |
| `container`            | `Element \| DocumentFragment \| null`      | -          |
| `(openChange)`         | `boolean`                                  | -          |
| `(beforeOpenChange)`   | `{ value, reason, returnValue, cancel() }` | -          |
| `(openChangeComplete)` | `boolean`                                  | -          |
| `(dismissAttempt)`     | `{ reason, event }`                        | -          |

### SheetTrigger

The `t0SheetTrigger` directive goes on a `button` element that opens the sheet. With no `variant`, it stays unstyled. Set `variant` to style it as a [Button](/docs/components/button), in place of upstream's `render={<Button />}`.

| Input                   | Type                                                                                 | Default     |
| ----------------------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant`               | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`        | -           |
| `size`                  | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` |
| `disabled`              | `boolean`                                                                            | `false`     |
| `focusableWhenDisabled` | `boolean`                                                                            | `false`     |
| `shortcut`              | `string`                                                                             | -           |
| `class`                 | `ClassValue`                                                                         | -           |

### SheetBackdrop

shadcn's `SheetContent` draws its overlay itself. Here the backdrop is its own part: write `t0SheetBackdrop` on a `div` next to `t0SheetContent`. It dims and blurs the page while the sheet is open. In a sheet that opens from inside another sheet or a dialog it draws nothing, because the page is dimmed already. The sheet it opened from gets the same shade in its place. It takes a `class`.

### SheetContent

The `t0SheetContent` component goes on the element that holds the sheet's content. It opens in the browser's top layer, against the edge that `side` names, and slides in from it, and out over it when it closes. The slide has the morph timing of the theme, which does not bounce, so no gap shows at the edge. While a dialog or another sheet is open from inside it, it is as dark as the page. `data-nested-open:brightness-100` in `class` turns that off, with `dark:` before it for the dark theme. A left or right sheet is `w-3/4`, and at most `max-w-sm` from the `sm` breakpoint; a top or bottom sheet is as tall as its content. Pass a `class` to change either. Closed, it stays in the page, hidden.

| Input             | Type                                                     | Default   |
| ----------------- | -------------------------------------------------------- | --------- |
| `side`            | `"top" \| "right" \| "bottom" \| "left"`                 | `"right"` |
| `showCloseButton` | `boolean`                                                | `true`    |
| `closeLabel`      | `string`                                                 | `"Close"` |
| `initialFocus`    | `"auto" \| "content" \| "none" \| string \| HTMLElement` | `"auto"`  |
| `finalFocus`      | `"trigger" \| "none" \| string \| HTMLElement`           | -         |
| `class`           | `ClassValue`                                             | -         |

The close button sits in the top-right corner and is named "Close", or the text of `closeLabel`. Give your own `t0SheetClose` other text, such as "Cancel", or give the corner button another name, such as "Close sheet", so that a screen reader or an agent can tell the two apart.

### SheetHeader and SheetFooter

`t0SheetHeader` stacks the title and the description at the top of the sheet. `t0SheetFooter` stacks its buttons at the bottom of the sheet. Each takes a `class`.

### SheetTitle and SheetDescription

`t0SheetTitle` names the sheet for screen readers and agents, so give every sheet one, with the `sr-only` class when it must not show. `t0SheetDescription` describes it. Each takes a `class`.

### SheetClose

The `t0SheetClose` directive goes on a `button` inside the content and closes the sheet. It takes `variant`, `size` and `class` as the trigger does, and `value`, which `(beforeOpenChange)` reports as `returnValue`.
