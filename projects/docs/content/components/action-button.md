---
title: Action Button
description: A button that shows its own work, with a spinner while the action runs and a drawn check when it is done.
---

::preview name="action-button"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/action-button
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/action-swap @t0/button @t0/spinner
```

::step Copy and paste the following code into your project.

::source name="action-button" title="components/ui/action-button/action-button.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { ActionButton } from '@/components/ui/action-button/action-button';
```

```angular-html
<button t0ActionButton (action)="$event.waitUntil(save())">Save</button>
```

Pass the promise of the action to `$event.waitUntil()`. While it runs, the button shows a spinner and "Saving", and a press does nothing. When it resolves, the check draws itself beside "Saved", and after 2.4 seconds the label comes back. The width follows each face.

It is a [Button](/docs/components/button) with ui-sdk's pending state: it keeps focus and stays in the tab order while it works, and takes every `variant` and `size` of a button. The faces are an [Action Swap](/docs/components/action-swap), and the spinner is the [Spinner](/docs/components/spinner).

## Arrow

`arrow` draws an arrow after the label, as in the demo at the top. It leaves forward as the work starts, and comes back from behind with the label. In right-to-left text it points and leaves to the left.

## Error

When the promise rejects, the button shows its label again at once and emits `actionError` with the reason. Say what went wrong beside it: the button itself says nothing.

::preview name="action-button-error"

## Keep the Success

`resetAfter` is the time the success stays, in milliseconds. `0` keeps it until the next press, for an action that is done for good.

::preview name="action-button-keep"

## Icon

With one of the icon sizes the button draws the icons alone: your icon or the arrow, then the spinner, then the check. Give it an `aria-label`. Screen readers still hear the `successLabel`.

::preview name="action-button-icon"

## Sizes

::preview name="action-button-sizes"

## Motion

- The faces cross-fade with a blur, and the width follows on the timing of the fade. A press that comes back halfway turns each part back from where it is.
- The check draws its stroke. The spinner turns only while the action runs.
- With reduced motion nothing moves or scales: the faces fade, the width and the arrow are in place at once, and the check is drawn whole.

## Accessibility

- The name is the face on show: "Save", "Saving", "Saved". Set `pendingLabel` and `successLabel` in the language of the page.
- While the action runs the button has `aria-busy` and `aria-disabled`, keeps focus, and ignores Enter, Space and clicks. After a second ui-sdk announces `pendingAnnouncement`, "Loading" unless you set it.
- The `successLabel` goes to a polite live region when the action resolves.

## API Reference

### ActionButton

The `t0ActionButton` component goes on a `<button>`. Its content is the label.

| Input                   | Type                                                                                 | Default     |
| ----------------------- | ------------------------------------------------------------------------------------ | ----------- |
| `pendingLabel`          | `string`                                                                             | `'Saving'`  |
| `successLabel`          | `string`                                                                             | `'Saved'`   |
| `resetAfter`            | `number`                                                                             | `2400`      |
| `arrow`                 | `boolean`                                                                            | `false`     |
| `stable`                | `boolean`                                                                            | `false`     |
| `variant`               | `'default' \| 'secondary' \| 'outline' \| 'ghost' \| 'destructive' \| 'link'`        | `'default'` |
| `size`                  | `'default' \| 'xs' \| 'sm' \| 'lg' \| 'icon' \| 'icon-xs' \| 'icon-sm' \| 'icon-lg'` | `'default'` |
| `aria-label`            | `string`                                                                             | -           |
| `pendingAnnouncement`   | `string`                                                                             | `'Loading'` |
| `disabled`              | `boolean`                                                                            | `false`     |
| `focusableWhenDisabled` | `boolean`                                                                            | `false`     |
| `class`                 | `string`                                                                             | -           |

| Output        | Emits          | When                                                          |
| ------------- | -------------- | ------------------------------------------------------------- |
| `action`      | `ButtonAction` | Every press. Pass the promise of the work to `waitUntil()`    |
| `actionError` | `unknown`      | The promise rejected or the press threw. It emits the reason  |

`exportAs` is `t0ActionButton`. `status()` is `'idle'`, `'pending'` or `'success'`, and the element has it as `data-status`: `class="data-[status=success]:bg-green-600"` colors the success.
