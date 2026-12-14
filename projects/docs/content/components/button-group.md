---
title: Button Group
description: A container that groups related buttons together with consistent styling.
---

::preview name="button-group"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/button-group
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies.

```bash
npx shadcn@4.24.1 add @t0/highlight
```

::step Copy and paste the following code into your project.

::source name="button-group" title="components/ui/button-group/button-group.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  ButtonGroup,
  ButtonGroupIndicator,
  ButtonGroupSeparator,
  ButtonGroupText,
} from '@/components/ui/button-group/button-group';
```

```angular-html
<div t0ButtonGroup>
  <button t0Button>Button 1</button>
  <button t0Button>Button 2</button>
</div>
```

## Composition

Use the following composition to build a `t0ButtonGroup`:

```text
t0ButtonGroup
├── t0ButtonGroupIndicator
├── t0Button or t0Input
├── t0ButtonGroupSeparator
└── t0ButtonGroupText
```

The group joins the corners and borders of its direct children. An element between the group and a control breaks the join. The indicator is optional, for a group of ghost buttons. See [Indicator](#indicator).

## Accessibility

- The `t0ButtonGroup` directive sets the `role` attribute to `group`.
- Use <kbd>Tab</kbd> to navigate between the buttons in the group.
- Use `aria-label` or `aria-labelledby` to label the button group.

```angular-html showLineNumbers
<div t0ButtonGroup aria-label="Button group">
  <button t0Button>Button 1</button>
  <button t0Button>Button 2</button>
</div>
```

## ButtonGroup vs ToggleGroup

- Use the `t0ButtonGroup` directive when you want to group buttons that perform an action.
- Use the `t0ToggleGroup` directive when you want to group buttons that toggle a state.

## Orientation

Set the `orientation` input to change the button group layout.

::preview name="button-group-orientation"

## Size

Control the size of buttons using the `size` input on individual buttons.

::preview name="button-group-size"

## Nested

Nest `t0ButtonGroup` elements to create button groups with spacing.

::preview name="button-group-nested"

## Separator

The `t0ButtonGroupSeparator` directive visually divides buttons within a group. It keeps the ui-sdk separator's default orientation, `horizontal`, so a separator between the buttons of a row takes `orientation="vertical"`.

Buttons with variant `outline` do not need a separator since they have a border. For other variants, a separator is recommended to improve the visual hierarchy.

::preview name="button-group-separator"

## Split

Create a split button group by adding two buttons separated by a `t0ButtonGroupSeparator`.

::preview name="button-group-split"

## Input

Wrap a `t0Input` with buttons.

::preview name="button-group-input"

## Input Group

Wrap a `t0InputGroup` to create complex input layouts.

::preview name="button-group-input-group"

## Dropdown Menu

Create a split button group with a `t0Menu` from the dropdown menu.

::preview name="button-group-dropdown"

## Select

Pair with a `t0Select`.

::preview name="button-group-select"

## Popover

Use with a `t0Popover`.

::preview name="button-group-popover"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="button-group-rtl" direction="rtl"

## Split with a menu

Let a menu choose what the main button does. The first button presses the whole group, because the two halves are one control. The menu trigger does not move when you press it, and its chevron turns while the menu is open.

::preview name="button-group-split-menu"

The classes on the group do this. `motion-press` goes on the group, and `[--motion-press-scale:1]` keeps each half from shrinking by itself.

## Indicator

Add a `t0ButtonGroupIndicator` before the buttons of a toolbar. It draws the background of the button under the mouse or with the focus, and glides from button to button. With reduced motion, or with the motion level at `none`, it does not glide.

::preview name="button-group-indicator"

Use it for a group of `ghost` buttons. Do not use it for `outline`, `default` or `secondary` buttons: they have a border or a background of their own, so the indicator skips them.

## API Reference

### ButtonGroup

The `t0ButtonGroup` directive is a container that groups related buttons together with consistent styling.

| Input         | Type                         | Default        |
| ------------- | ---------------------------- | -------------- |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` |

```angular-html
<div t0ButtonGroup>
  <button t0Button>Button 1</button>
  <button t0Button>Button 2</button>
</div>
```

Nest multiple button groups to create complex layouts with spacing. See the [nested](#nested) example for more details.

```angular-html
<div t0ButtonGroup>
  <div t0ButtonGroup></div>
  <div t0ButtonGroup></div>
</div>
```

### ButtonGroupSeparator

The `t0ButtonGroupSeparator` directive visually divides buttons within a group. It is a ui-sdk separator and carries `data-slot="separator"`.

| Input         | Type                         | Default        |
| ------------- | ---------------------------- | -------------- |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` |
| `decorative`  | `boolean`                    | `false`        |

```angular-html
<div t0ButtonGroup>
  <button t0Button>Button 1</button>
  <div t0ButtonGroupSeparator orientation="vertical"></div>
  <button t0Button>Button 2</button>
</div>
```

### ButtonGroupIndicator

The `t0ButtonGroupIndicator` directive goes on an empty `span`, the first child of a `t0ButtonGroup`. It goes to the `ghost` buttons and menu triggers that are direct children of the group, and to none that is disabled. If a button becomes disabled under the mouse, the indicator leaves it when the mouse does. In a nested group, write it in the group that holds the buttons. It gives the ghost buttons after it their corners back, because they have no border to join. It is hidden from assistive technology. shadcn/ui has no such part.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

```angular-html
<div t0ButtonGroup aria-label="Mail actions">
  <span t0ButtonGroupIndicator></span>
  <button t0Button variant="ghost">Reply</button>
  <button t0Button variant="ghost">Archive</button>
</div>
```

### ButtonGroupText

Use this directive to display text within a button group.

```angular-html
<div t0ButtonGroup>
  <div t0ButtonGroupText>Text</div>
  <button t0Button>Button</button>
</div>
```

The directive goes on any element. Put it on a `label` to name the input beside it.

```angular-html showLineNumbers
<div t0ButtonGroup>
  <label t0ButtonGroupText for="name">Text</label>
  <input t0Input placeholder="Type something here..." id="name" />
</div>
```
