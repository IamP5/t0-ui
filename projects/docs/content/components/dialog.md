---
title: Dialog
description: A window overlaid on either the primary window or another dialog window, rendering the content underneath inert.
links:
  doc: https://ui-sdk.dev/docs/components/dialog
  api: https://ui-sdk.dev/docs/components/dialog#api-reference
---

::preview name="dialog-lead"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/dialog
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/popup
```

::step Copy and paste the following code into your project.

::source name="dialog" title="components/ui/dialog/dialog.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
```

```angular-html
<ng-container t0Dialog>
  <button t0DialogTrigger>Open</button>
  <div t0DialogBackdrop></div>
  <div t0DialogContent>
    <div t0DialogHeader>
      <h2 t0DialogTitle>Are you absolutely sure?</h2>
      <p t0DialogDescription>
        This action cannot be undone. This will permanently delete your account
        and remove your data from our servers.
      </p>
    </div>
  </div>
</ng-container>
```

## Composition

Use the following composition to build a `Dialog`:

```text
t0Dialog
├── t0DialogTrigger
├── t0DialogBackdrop
└── t0DialogContent
    ├── t0DialogHeader
    │   ├── t0DialogTitle
    │   └── t0DialogDescription
    └── t0DialogFooter
```

## Custom Close Button

Add your own close button: put a `t0DialogClose` button in the footer. The corner button stays, so give it another name with `closeLabel`, such as "Close dialog", and the two buttons keep names of their own.

::preview name="dialog-close-button"

## No Close Button

Use `[showCloseButton]="false"` to hide the close button.

::preview name="dialog-no-close-button"

## Sticky Footer

Keep actions visible while the content scrolls.

::preview name="dialog-sticky-footer"

## Scrollable Content

Long content can scroll while the header stays in view.

::preview name="dialog-scrollable-content"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="dialog-rtl" direction="rtl"

## Nested Dialogs

Write a second `t0Dialog` inside the content of the first. The first dialog steps back while the second one is open, and its backdrop stays the only one that is drawn. Escape closes the top one and returns focus to its trigger. The first dialog has `data-nested-open` then, and `--dialog-stack` holds the number of dialogs open above it. To keep it at its full size, add `data-nested-open:scale-100` to its content.

::preview name="dialog-nested"

## Steps in One Dialog

Put the part that changes in an element with `t0AutoSize`, which moves the dialog to the height of the new content. The header stays at the top edge of the dialog and the footer at its bottom edge, and the dialog grows from its middle. Add it with `npx shadcn@4.24.1 add @t0/auto-size`.

```ts
import { AutoSize } from '@/lib/auto-size';
```

```angular-html
<div t0AutoSize class="motion-morph -m-1 flow-root overflow-clip">
  <div class="relative">
    @switch (step()) {
      @case (0) {
        <div animate.enter="motion-enter" animate.leave="motion-leave absolute inset-x-0 top-0" class="motion-fade p-1">…</div>
      }
      @case (1) {
        <div animate.enter="motion-enter" animate.leave="motion-leave absolute inset-x-0 top-0" class="motion-fade p-1">…</div>
      }
    }
  </div>
</div>
```

`t0AutoSize` follows one child, so write one element around the steps. The old step fades out while the new one fades in, and `absolute` takes it out of the height. The wrapper cuts what is outside of it, and `-m-1` with `p-1` leaves room for a focus ring. A step that is replaced takes the focus with it: move focus into the new step, as `go()` does in the demo.

::preview name="dialog-morph"

## API Reference

Each part is a directive that puts a ui-sdk dialog part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/dialog#api-reference) documentation for more information.

### Dialog

The `t0Dialog` directive goes on the element that holds the trigger, the backdrop and the content, often an `ng-container`. It adds no classes of its own. With `modal` at its default, the page under the dialog is inert and does not scroll, and Tab stays inside the dialog.

| Input or output         | Type                                  | Default    |
| ----------------------- | ------------------------------------- | ---------- |
| `open`                  | `boolean`                             | -          |
| `defaultOpen`           | `boolean`                             | `false`    |
| `modal`                 | `boolean \| "trap-focus"`             | `true`     |
| `closeOnOutsidePress`   | `boolean`                             | -          |
| `dismissible`           | `boolean`                             | `true`     |
| `persistentElements`    | `(string \| Element)[]`               | -          |
| `pendingAnnouncement`   | `string`                              | -          |
| `presentation`          | `"dialog" \| "sheet" \| "auto"`       | `"dialog"` |
| `controller`            | `PopupController`                     | -          |
| `container`             | `Element \| DocumentFragment \| null` | -          |
| `(openChange)`          | `boolean`                             | -          |
| `(beforeOpenChange)`    | `{ value, reason, cancel() }`         | -          |
| `(openChangeComplete)`  | `boolean`                             | -          |
| `(payloadChange)`       | `unknown`                             | -          |
| `(beforePayloadChange)` | `{ value, reason, cancel() }`         | -          |
| `(dismissAttempt)`      | `{ reason, event }`                   | -          |

Set `dismissible` to `false` to keep Escape and an outside press from closing the dialog, and ask in `(dismissAttempt)`. A `t0DialogClose` button always closes it.

### DialogTrigger

The `t0DialogTrigger` directive goes on a `button` element that opens the dialog. It sets `data-open` or `data-closed`. With no `variant`, it stays unstyled. Set `variant` to style it as a [Button](/docs/components/button), in place of upstream's `render={<Button />}`.

| Input                   | Type                                                                                 | Default     |
| ----------------------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant`               | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`        | -           |
| `size`                  | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` |
| `disabled`              | `boolean`                                                                            | `false`     |
| `focusableWhenDisabled` | `boolean`                                                                            | `false`     |
| `payload`               | `unknown`                                                                            | -           |
| `shortcut`              | `string`                                                                             | -           |
| `controller`            | `PopupController`                                                                    | -           |
| `class`                 | `ClassValue`                                                                         | -           |

### DialogBackdrop

The `t0DialogBackdrop` directive goes on an empty `div` beside the content and dims and blurs the page behind the dialog. Upstream's `DialogContent` renders its overlay for you; here you write it, and a dialog without one has no backdrop. It takes a `class`.

### DialogContent

The `t0DialogContent` component goes on the element that holds the dialog's content. It opens in the browser's top layer, centered in the viewport, and is `sm:max-w-sm` with `p-4`: pass a `class` such as `sm:max-w-md` to change them. It draws a ghost icon button in its top-right corner that closes the dialog, named "Close" or the text of `closeLabel`. Closed content stays in the page, hidden. Wrap what it holds in `*t0PopupLazy` to render it the first time the dialog opens.

| Input             | Type                                                       | Default   |
| ----------------- | ---------------------------------------------------------- | --------- |
| `showCloseButton` | `boolean`                                                  | `true`    |
| `closeLabel`      | `string`                                                   | `"Close"` |
| `initialFocus`    | `"auto" \| "content" \| "none" \| string \| HTMLElement`   | `"auto"`  |
| `finalFocus`      | `"trigger" \| "none" \| string \| HTMLElement`             | -         |
| `keepMounted`     | `boolean`                                                  | `false`   |
| `inline`          | `boolean`                                                  | `false`   |
| `container`       | `Element \| DocumentFragment \| null`                      | -         |
| `class`           | `ClassValue`                                               | -         |

Put a form inside the content, not around the dialog: ui-sdk warns about a dialog rendered inside a form.

### DialogHeader, DialogTitle and DialogDescription

`t0DialogHeader` stacks the title and the description. `t0DialogTitle` goes on an `h2` and names the dialog for screen readers and agents, so give every dialog one, with the `sr-only` class when it must not show. `t0DialogDescription` goes on a `p` and describes it. Each takes a `class`.

### DialogFooter

The `t0DialogFooter` component lays its buttons out in a row on wide screens and in a reversed column on narrow ones, on a muted strip along the bottom of the content.

| Input             | Type         | Default |
| ----------------- | ------------ | ------- |
| `showCloseButton` | `boolean`    | `false` |
| `class`           | `ClassValue` | -       |

`showCloseButton` draws an outline Close button after the footer's content. When the footer draws one, set `[showCloseButton]="false"` on the content or give its corner button another name with `closeLabel`, or two buttons answer to "Close".

### DialogClose

The `t0DialogClose` directive goes on a `button` inside the content and closes the dialog. It takes `variant`, `size` and `class` as the trigger does, and `value`, which `(beforeOpenChange)` reports as `returnValue`. Its `(action)` output runs before the dialog closes.
