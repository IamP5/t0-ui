---
title: Copy Button
description: A button that copies a text and shows a check for two seconds.
---

::preview name="copy-button"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/copy-button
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
npx shadcn@4.24.1 add @t0/action-swap @t0/button
```

::step Copy and paste the following code into your project.

::source name="copy-button" title="components/ui/copy-button/copy-button.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { CopyButton } from '@/components/ui/copy-button/copy-button';
```

```angular-html
<button t0CopyButton [value]="link()">Copy link</button>
```

A press copies `value`. The button then shows a check and "Copied" for two seconds, and a screen reader hears the same. Another press in that time copies again.

## Icon

With one of the icon sizes the button draws the icon alone. Give it an `aria-label`, with a word the other buttons of the page do not have.

::preview name="copy-button-icon"

## Input Group

::preview name="copy-button-input"

The browser can refuse the clipboard. The button then stays as it was and emits `copyError`. Here the text in the field is selected, so a person can copy it with the keyboard.

## Stable Width

The width follows the label on show. Set `stable` to keep the width of the wider one, so that nothing beside the button moves.

::preview name="copy-button-stable"

## Sizes

::preview name="copy-button-sizes"

## Accessibility

- "Copied" goes to a polite live region. Focus stays on the button.
- A button with text takes its name from the label on show. A button with an icon alone is named Copy, then Copied, unless it has an `aria-label`.
- Set `copiedLabel` in the language of the page. It is drawn and announced.
- A key that is held down copies once.
- A browser gives the clipboard only to a page served over https, such as `https://example.com`, and to one on your own machine while you develop. A page in an iframe needs `allow="clipboard-write"` on it.

## API Reference

### CopyButton

The `t0CopyButton` component goes on a `<button>`. Its content is the label, and Copy if there is none.

| Input                   | Type                                                                                             | Default     |
| ----------------------- | ------------------------------------------------------------------------------------------------ | ----------- |
| `value`                 | `string`                                                                                         | required    |
| `variant`               | `'default' \| 'secondary' \| 'outline' \| 'ghost' \| 'destructive' \| 'link'`                    | `'outline'` |
| `size`                  | `'default' \| 'xs' \| 'sm' \| 'lg' \| 'icon' \| 'icon-xs' \| 'icon-sm' \| 'icon-lg'`             | `'default'` |
| `copiedLabel`           | `string`                                                                                         | `'Copied'`  |
| `stable`                | `boolean`                                                                                        | `false`     |
| `aria-label`            | `string`                                                                                         | -           |
| `disabled`              | `boolean`                                                                                        | `false`     |
| `focusableWhenDisabled` | `boolean`                                                                                        | `false`     |
| `class`                 | `string`                                                                                         | -           |

| Output        | Emits          | When                                        |
| ------------- | -------------- | ------------------------------------------- |
| `copySuccess` | `string`       | The text is on the clipboard                |
| `copyError`   | `unknown`      | The browser refused it. It emits the error  |
| `action`      | `ButtonAction` | Every press, before the text is copied      |

`exportAs` is `t0CopyButton`, and `copied()` tells whether the check is on show. It goes when `value` changes, because the new text is not on the clipboard. The element has `data-copied` then: `class="data-copied:text-primary"` gives the check and its label another color.
