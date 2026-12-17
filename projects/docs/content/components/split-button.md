---
title: Split Button
description: One pill with an action and a chevron that opens a menu of alternatives.
---

::preview name="split-button"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/split-button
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
npx shadcn@4.24.1 add @t0/action-swap @t0/button @t0/button-group @t0/dropdown-menu
```

::step Copy and paste the following code into your project.

::source name="split-button" title="components/ui/split-button/split-button.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Menu, MenuContent, MenuItem } from '@/components/ui/dropdown-menu/dropdown-menu';
import { SplitButton, SplitButtonAction, SplitButtonTrigger } from '@/components/ui/split-button/split-button';
```

```angular-html
<div t0SplitButton aria-label="Merge">
  <button t0SplitButtonAction (action)="merge()">Merge</button>
  <ng-container t0Menu presentation="auto" (action)="merge($event.value)">
    <button t0SplitButtonTrigger aria-label="Merge options"></button>
    <div t0MenuContent align="end">
      <div t0MenuItem value="squash">Squash and merge</div>
      <div t0MenuItem value="rebase">Rebase and merge</div>
    </div>
  </ng-container>
</div>
```

The split button is a [Button Group](/docs/components/button-group) of a button and the trigger of a [Dropdown Menu](/docs/components/dropdown-menu), and draws the line between them. The menu is yours: every part and input of the dropdown menu works in it.

- `t0SplitButton` takes the `variant` and the `size` of a [Button](/docs/components/button), and gives them to both halves. The chevron is the square of the same height.
- A press of the action presses the whole pill. A press of the chevron moves nothing, because the menu opens from it.
- The chevron turns while the menu is open.

## Choose the Action

Give the action a `label`. When it changes, the new label fades in while the old one fades out, and the width follows. In the demo at the top the menu chooses the action: `presentation="auto"` shows it as a sheet on a phone, and a `t0MenuHighlight` glides behind the row with the focus.

## Change the Label

The label can also say what the action did.

::preview name="split-button-actions"

## Variants

::preview name="split-button-variants"

## Sizes

::preview name="split-button-sizes"

## Motion

- The pill shrinks while its action is pressed, and springs back. The chevron turns on the morph timing.
- A new label cross-fades with a blur, and the width follows on the timing of the fade.
- With reduced motion nothing moves or scales: the pill keeps its size, the chevron is turned at once, and the labels only fade.

## Accessibility

- The split button is a `group`. Name it with `aria-label`.
- The action is a button named by its label. The chevron is a menu button, named "More actions" unless it has an `aria-label`. Give it one with a word of the action, so that a page with two split buttons names each chevron its own way.
- Enter, Space and ArrowDown on the chevron open the menu on its first row, ArrowUp on its last. Escape closes it and gives focus back to the chevron.

## API Reference

### SplitButton

The `t0SplitButton` component goes on a `<div>`. Write the action first, then the `t0Menu` with the chevron and its content.

| Input     | Type                                                                                 | Default     |
| --------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant` | `'default' \| 'secondary' \| 'outline' \| 'ghost' \| 'destructive' \| 'link'`        | `'default'` |
| `size`    | `'default' \| 'xs' \| 'sm' \| 'lg' \| 'icon' \| 'icon-xs' \| 'icon-sm' \| 'icon-lg'` | `'default'` |
| `class`   | `string`                                                                             | -           |

### SplitButtonAction

The `t0SplitButtonAction` component goes on a `<button>`. Its content comes before the label, such as an icon.

| Input                   | Type      | Default |
| ----------------------- | --------- | ------- |
| `label`                 | `string`  | -       |
| `disabled`              | `boolean` | `false` |
| `focusableWhenDisabled` | `boolean` | `false` |
| `pendingAnnouncement`   | `string`  | -       |
| `class`                 | `string`  | -       |

| Output   | Emits          | When        |
| -------- | -------------- | ----------- |
| `action` | `ButtonAction` | Every press |

### SplitButtonTrigger

The `t0SplitButtonTrigger` component goes on a `<button>` inside the `t0Menu`. It draws the chevron.

| Input                   | Type      | Default          |
| ----------------------- | --------- | ---------------- |
| `aria-label`            | `string`  | `'More actions'` |
| `disabled`              | `boolean` | `false`          |
| `focusableWhenDisabled` | `boolean` | `false`          |
| `class`                 | `string`  | -                |
