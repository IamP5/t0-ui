---
title: Alert Dialog
description: A modal dialog that interrupts the user with important content and expects a response.
links:
  doc: https://ui-sdk.dev/docs/components/alert-dialog
  api: https://ui-sdk.dev/docs/components/alert-dialog#api-reference
---

::preview name="alert-dialog" previewClass="h-56"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/alert-dialog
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
npx shadcn@4.24.1 add @t0/button @t0/popup
```

::step Copy and paste the following code into your project.

::source name="alert-dialog" title="components/ui/alert-dialog/alert-dialog.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog/alert-dialog';
```

```angular-html
<ng-container t0AlertDialog>
  <button t0AlertDialogTrigger variant="outline">Show Dialog</button>
  <div t0AlertDialogBackdrop></div>
  <div t0AlertDialogContent>
    <div t0AlertDialogHeader>
      <h2 t0AlertDialogTitle>Are you absolutely sure?</h2>
      <p t0AlertDialogDescription>
        This action cannot be undone. This will permanently delete your account from our servers.
      </p>
    </div>
    <div t0AlertDialogFooter>
      <button t0AlertDialogClose>Cancel</button>
      <button t0AlertDialogClose value="confirm" variant="default">Continue</button>
    </div>
  </div>
</ng-container>
```

## Composition

Use the following composition to build an `AlertDialog`:

```text
t0AlertDialog
├── t0AlertDialogTrigger
├── t0AlertDialogBackdrop
└── t0AlertDialogContent
    ├── t0AlertDialogHeader
    │   ├── t0AlertDialogMedia
    │   ├── t0AlertDialogTitle
    │   └── t0AlertDialogDescription
    └── t0AlertDialogFooter
        ├── t0AlertDialogClose
        └── t0AlertDialogClose value="confirm"
```

## Basic

A basic alert dialog with a title, description, and cancel and continue buttons.

::preview name="alert-dialog-basic" previewClass="h-56"

## Small

Use `size="sm"` on `t0AlertDialogContent` to make the alert dialog smaller.

::preview name="alert-dialog-small" previewClass="h-56"

## Media

Use `t0AlertDialogMedia` to add a media element such as an icon or image to the alert dialog.

::preview name="alert-dialog-media" previewClass="h-56"

## Small with Media

Use `size="sm"` to make the alert dialog smaller and `t0AlertDialogMedia` to add a media element such as an icon or image to the alert dialog.

::preview name="alert-dialog-small-media" previewClass="h-56"

## Destructive

Use `variant="destructive"` on the answer that agrees to draw it as a destructive button.

::preview name="alert-dialog-destructive" previewClass="h-56"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="alert-dialog-rtl" direction="rtl" previewClass="h-56"

## Hold to Confirm

For an answer that deletes a lot, put a [Hold to Confirm](/docs/components/hold-to-confirm) button where the answer that agrees would be. It does not close the dialog, so close it in `(confirm)`.

::preview name="alert-dialog-hold" previewClass="h-56"

A click or one press of Enter is too short for a hold. It shows two buttons in place of the one that is held, and Escape goes back to it before it closes the dialog. One of the two goes back to the hold, and the button beside them closes the dialog. So name each by what it does, such as "Hold" in `cancelLabel` and "Keep it", and not "Back" and "Cancel".

Add it with `npx shadcn@4.24.1 add @t0/hold-to-confirm`.

```ts
protected readonly open = signal(false);

protected remove(): void {
  // Delete it here.
  this.open.set(false);
}
```

```angular-html
<ng-container t0AlertDialog [(open)]="open">
  <button t0AlertDialogTrigger variant="outline">Delete Workspace</button>
  <div t0AlertDialogBackdrop></div>
  <div t0AlertDialogContent>
    <div t0AlertDialogHeader>
      <h2 t0AlertDialogTitle>Delete this workspace?</h2>
    </div>
    <div t0AlertDialogFooter>
      <button t0AlertDialogClose>Keep it</button>
      <div
        t0HoldToConfirm
        cancelLabel="Hold"
        confirmLabel="Delete now"
        question="Delete the workspace for good?"
        (confirm)="remove()"
      >
        <span t0HoldToConfirmProgress></span>
        Hold to delete
      </div>
    </div>
  </div>
</ng-container>
```

## API Reference

Each part is a directive that puts a ui-sdk alert dialog part, or a class list, on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/alert-dialog#api-reference) documentation for more information.

### size

Use the `size` input on `t0AlertDialogContent` to control the size of the alert dialog. `sm` is narrower and puts the two answers side by side. It accepts the following values:

| Input  | Type                | Default     |
| ------ | ------------------- | ----------- |
| `size` | `"default" \| "sm"` | `"default"` |

### AlertDialog

The `t0AlertDialog` directive goes on the element that holds the trigger, the backdrop and the content, often an `ng-container`. It adds no classes of its own. The dialog is always modal: it traps focus and makes the rest of the page inert. Escape closes it, and a press outside never does.

| Input or output        | Type                                       | Default |
| ---------------------- | ------------------------------------------ | ------- |
| `open`                 | `boolean`                                  | -       |
| `defaultOpen`          | `boolean`                                  | `false` |
| `dismissible`          | `boolean`                                  | `true`  |
| `persistentElements`   | `(string \| Element)[]`                    | -       |
| `pendingAnnouncement`  | `string`                                   | -       |
| `controller`           | `PopupController`                          | -       |
| `container`            | `Element \| DocumentFragment \| null`      | -       |
| `(openChange)`         | `boolean`                                  | -       |
| `(beforeOpenChange)`   | `{ value, reason, returnValue, cancel() }` | -       |
| `(openChangeComplete)` | `boolean`                                  | -       |
| `(dismissAttempt)`     | `{ reason, event }`                        | -       |

### AlertDialogTrigger

The `t0AlertDialogTrigger` directive goes on a `button` element that opens the dialog. With no `variant`, it stays unstyled. Set `variant` to style it as a [Button](/docs/components/button), in place of upstream's `render={<Button />}`.

| Input                   | Type                                                                                 | Default     |
| ----------------------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant`               | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`        | -           |
| `size`                  | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` |
| `disabled`              | `boolean`                                                                            | `false`     |
| `focusableWhenDisabled` | `boolean`                                                                            | `false`     |
| `shortcut`              | `string`                                                                             | -           |
| `class`                 | `ClassValue`                                                                         | -           |

### AlertDialogBackdrop

The `t0AlertDialogBackdrop` directive goes on a `div` next to the content and dims the page behind the dialog. Upstream's `AlertDialogContent` draws its overlay for you; here you write it. In an alert dialog that opens from inside a dialog or a sheet it draws nothing, because the page is dimmed already. It takes a `class`.

### AlertDialogContent

The `t0AlertDialogContent` directive goes on the element that holds the dialog. It opens in the browser's top layer, centred in the viewport, and while closed it stays in the page, hidden. Opening it with the keyboard or a pointer puts focus on its first `t0AlertDialogClose`, so write Cancel first. Closing it gives focus back to the trigger.

While a dialog opened from inside it is open, the alert dialog steps back. It has `data-nested-open` then, and `--dialog-stack` holds the number of dialogs open above it. To keep it at its full size, add `data-nested-open:scale-100`.

| Input          | Type                                                     | Default     |
| -------------- | -------------------------------------------------------- | ----------- |
| `size`         | `"default" \| "sm"`                                      | `"default"` |
| `initialFocus` | `"auto" \| "content" \| "none" \| string \| HTMLElement` | `"auto"`    |
| `finalFocus`   | `"trigger" \| "none" \| string \| HTMLElement`           | -           |
| `inline`       | `boolean`                                                | `false`     |
| `class`        | `ClassValue`                                             | -           |

### AlertDialogHeader, AlertDialogMedia, AlertDialogTitle and AlertDialogDescription

`t0AlertDialogHeader` lays out the media, the title and the description. `t0AlertDialogMedia` holds an icon or image. `t0AlertDialogTitle` holds the question and names the dialog for screen readers and agents, so give every alert dialog one. `t0AlertDialogDescription` says what happens if you agree. Each takes a `class`.

### AlertDialogFooter

`t0AlertDialogFooter` holds the answers. It stacks them on small screens and puts them in a row from `sm` up. It takes a `class`.

### AlertDialogClose

The `t0AlertDialogClose` directive goes on a `button` and closes the dialog. It stands for upstream's `AlertDialogCancel` and, with `value="confirm"`, for its `AlertDialogAction`. It is an outline button unless it names a `variant`, so write `variant="default"` or `variant="destructive"` on the answer that agrees. Read the answer from `returnValue` in `(beforeOpenChange)`.

| Input or output | Type                                                                          | Default     |
| --------------- | ----------------------------------------------------------------------------- | ----------- |
| `value`         | `string`                                                                      | -           |
| `variant`       | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"` | `"outline"` |
| `size`          | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` |
| `class`         | `ClassValue`                                                                  | -           |
| `(action)`      | `{ event, source, waitUntil() }`                                              | -           |

### AlertDialogAction

The `t0AlertDialogAction` directive goes on a `button` or `a` and draws a default button that leaves the dialog open, as upstream's `AlertDialogAction` does. Use it only when your code closes the dialog. It takes `variant`, `size`, `disabled` and `class`.
