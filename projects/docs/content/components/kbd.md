---
title: Kbd
description: Used to display textual user input from keyboard.
---

::preview name="kbd"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/kbd
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="kbd" title="components/ui/kbd/kbd.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Kbd } from '@/components/ui/kbd/kbd';
```

```angular-html
<kbd t0Kbd>Ctrl</kbd>
```

## Composition

Use the following composition to build `Kbd` and `KbdGroup`:

```text
t0Kbd
t0KbdGroup
├── t0Kbd
└── t0Kbd
```

## Group

Use the `t0KbdGroup` directive to group keyboard keys together. Write a separator such as `+` in a `<span>` between the keys.

::preview name="kbd-group"

## Button

Put a `t0Kbd` key inside a `t0Button` to display a keyboard key inside a button. The key takes no pointer events, so a click on it still reaches the button.

::preview name="kbd-button"

## Tooltip

You can put a `t0Kbd` key inside `t0TooltipContent` to display a tooltip with a keyboard key. Inside a tooltip the key takes the tooltip's colors by itself.

::preview name="kbd-tooltip"

## Input Group

You can put a `t0Kbd` key inside a `t0InputGroupAddon` to display a keyboard key inside an input group.

::preview name="kbd-input-group"

## Pressed

`pressed` draws a key held down: the key sinks by one pixel and gets a ring in its text color. It is a look only. Your app listens for the key and sets it. With reduced motion the key gets its ring and does not move.

::preview name="kbd-pressed"

macOS sends no `keyup` for another key while Command is down, so a key held with Command stays pressed until you clear it. Clear every key when the window loses focus, as the example does, and when Command goes up.

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="kbd-rtl" direction="rtl"

## API Reference

### Kbd

The `t0Kbd` directive goes on a `kbd` element and displays a keyboard key. On any other element it does nothing.

| Input     | Type      | Default |
| --------- | --------- | ------- |
| `pressed` | `boolean` | `false` |
| `class`   | `string`  | -       |

A pressed key has the attribute `data-pressed`.

```angular-html
<kbd t0Kbd>Ctrl</kbd>
```

### KbdGroup

The `t0KbdGroup` directive goes on a `kbd` element and groups `t0Kbd` keys together.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

```angular-html
<kbd t0KbdGroup>
  <kbd t0Kbd>Ctrl</kbd>
  <kbd t0Kbd>B</kbd>
</kbd>
```
