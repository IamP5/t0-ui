---
title: Toast
description: A succinct message that is displayed temporarily.
links:
  doc: https://ui-sdk.dev/docs/components/toast
  api: https://ui-sdk.dev/docs/components/toast#api-reference
---

::preview name="toast"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

:::steps

::step Run the following command:

```bash
npx shadcn@4.24.1 add @t0/toast
```

::step Add the Toaster component.

```angular-ts title="app.ts" {3,7,10} showLineNumbers
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toaster],
  template: `
    <main><router-outlet /></main>
    <div t0Toaster></div>`,
})
export class App {}
```

:::

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 @lucide/angular class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button
```

::step Copy and paste the following code into your project.

::source name="toast" title="components/ui/toast/toast.ts"

::step Update the import paths to match your project setup.

::step Add the Toaster component.

```angular-ts title="app.ts" {3,7,10} showLineNumbers
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toaster],
  template: `
    <router-outlet />
    <div t0Toaster></div>`,
})
export class App {}
```

:::

:::

:::

## Usage

```ts
import { toast } from '@/components/ui/toast/toast';
```

```ts
toast({
  title: 'Event created',
  description: 'Sunday, December 3 at 9:00 AM',
});
```

`toast()` works from anywhere, not only from a component, and returns the toast's id. `toast('Event created', { description })` is the same call with the title first.

## Types

Call `toast.success`, `toast.info`, `toast.warning`, `toast.error` or `toast.loading`, or set the `type` option, to render a status icon. The toaster draws an icon for `success`, `info`, `warning`, `error` and `loading`, and none for `default`. An error is announced to screen readers right away, and a loading toast stays until it is updated or dismissed.

::preview name="toast-types"

## Action

Pass an `action` with a `label` and an `onAction` callback to render an action button. Pressing it dismisses the toast unless the action sets `dismiss: false`.

```ts
toast('Event created', {
  action: {
    label: 'Undo',
    onAction: () => this.restoreEvent(),
  },
});
```

## Promise

Use `toast.promise` to update one toast as an asynchronous task moves through loading, success, and error states. Each message can be a string, toast options, or a function of the result.

::preview name="toast-promise"

The loader fades out under the icon of the result.

## Motion

A toast slides in and follows the pointer in a swipe, and the stack closes up when one leaves. With reduced motion a toast fades in and out in its place. With the motion level at `none` it is there at once. Set the level with `data-motion` on an ancestor of the toaster, such as `<html>`.

## API Reference

### Toaster

The `t0Toaster` component goes on a `div` near the root of the app and renders every toast of its queue with an icon for its type, the title and description, the action and a close button.

| Input        | Type                             | Default           |
| ------------ | -------------------------------- | ----------------- |
| `toaster`    | `Toaster`                        | the app's `toast` |
| `side`       | `"top" \| "bottom"`              | `"bottom"`        |
| `align`      | `"start" \| "center" \| "end"`   | `"end"`           |
| `maxVisible` | `number`                         | `3`               |
| `expanded`   | `boolean`                        | `false`           |
| `shortcut`   | `string \| null`                 | `"F6"`            |
| `aria-label` | `string`                         | `"Notifications"` |

`side` and `align` set the directions a toast can be swiped away in and the region's `data-side` and `data-align`. The toaster's classes place it at the bottom right of the viewport whatever their values, so pass classes with `class` to move it. A second toaster on a page takes its own queue from `createToaster()` and its own `aria-label`.

### toast

| Option        | Type                             | Default  |
| ------------- | -------------------------------- | -------- |
| `title`       | `string`                         | -        |
| `description` | `string`                         | -        |
| `type`        | `"default" \| "success" \| "info" \| "warning" \| "error" \| "loading"` | `"default"` |
| `duration`    | `number`                         | `5000`   |
| `action`      | `{ label, onAction?, dismiss? }` | -        |
| `id`          | `string`                         | -        |
| `priority`    | `"polite" \| "assertive"`        | -        |
| `dismissible` | `boolean`                        | `true`   |

`toast.update(id, options)` changes a toast that is still showing, `toast.dismiss(id)` closes one, and `toast.dismiss()` closes every one. See the [ui-sdk Toast documentation](https://ui-sdk.dev/docs/components/toast) for the queue options, stacking, swipe dismissal, and the parts `t0ToastRegion`, `t0Toast`, `t0ToastTitle`, `t0ToastDescription`, `t0ToastAction` and `t0ToastClose` for drawing a toast yourself.
