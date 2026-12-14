---
title: Reactions
description: Emoji with a count that a person adds their own reaction to.
---

::preview name="reactions"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/reactions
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
npx shadcn@4.24.1 add @t0/animated-counter
```

::step Copy and paste the following code into your project.

::source name="reactions" title="components/ui/reactions/reactions.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Reaction, ReactionCount, Reactions } from '@/components/ui/reactions/reactions';
```

```angular-html
<div t0Reactions multiple [(value)]="mine" aria-label="Reactions">
  <button t0Reaction value="heart">
    <span role="img" aria-label="Heart">❤️</span>
    <span t0ReactionCount [value]="likes()"></span>
  </button>
</div>
```

The value of the group is an array of the reactions this person gave. The count is yours: add one to it while the person's own reaction is in the value, as the demo does, or write the number your server returns.

Give the group an `aria-label`, and each emoji `role="img"` and an `aria-label`. A screen reader then reads a reaction as "Heart 5, pressed".

The group is one tab stop. The arrow keys move between the reactions, and Space or Enter gives one or takes it back.

For chips that filter a list, use [Chip Group](/docs/components/chip-group). For a score, use [Rating](/docs/components/rating). To show the reactions on a chat message that nobody presses, use the reactions of [Bubble](/docs/components/bubble).

## Composition

Use the following composition to build reactions:

```text
t0Reactions
├── t0Reaction
│   └── t0ReactionCount
└── t0Reaction
    └── t0ReactionCount
```

The count must be a direct child of the reaction. Leave it out for a reaction without a number.

## Motion

The emoji pops when its reaction is given, also when your code gives it. It does not pop when the reaction is taken back, when the page opens with it, or when a hidden reaction is shown again. The digits of the count roll, and the reaction makes room for a new digit.

With reduced motion, or with the motion level at `none`, nothing pops or rolls.

## Single

Without `multiple`, a person gives one reaction, and another one takes its place. `[deselectable]="false"` keeps one once any is given.

::preview name="reactions-single"

## Picker

A [Popover](/docs/components/popover) offers more reactions. One that nobody has any more leaves the row, with `presenceList` from `@/lib/presence`, which the command above installs.

::preview name="reactions-picker"

## Icons

An icon in place of an emoji takes the size of the reaction. Give it `role="img"` and an `aria-label`.

::preview name="reactions-icons"

## Disabled

`disabled` on the group stops every reaction from changing. The reactions stay in the arrow keys with `aria-disabled`.

::preview name="reactions-disabled"

## Color

A reaction that is given has the fill of a secondary badge. To change it, write the border, the background, the text color, and the background under the mouse:

```angular-html
<button
  t0Reaction
  value="heart"
  class="data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary"
>
  <span role="img" aria-label="Heart">❤️</span>
  <span t0ReactionCount [value]="likes()"></span>
</button>
```

## API Reference

### Reactions

The `t0Reactions` directive goes on any element and wraps the ui-sdk toggle group.

| Input          | Type                         | Default        |
| -------------- | ---------------------------- | -------------- |
| `value`        | `string[]`                   | -              |
| `defaultValue` | `string[]`                   | `[]`           |
| `multiple`     | `boolean`                    | `false`        |
| `deselectable` | `boolean`                    | `true`         |
| `disabled`     | `boolean`                    | `false`        |
| `orientation`  | `"horizontal" \| "vertical"` | `"horizontal"` |
| `loop`         | `boolean`                    | `true`         |
| `controller`   | `ToggleGroupController`      | -              |
| `debug`        | `boolean`                    | `false`        |
| `class`        | `string`                     | -              |

| Output                | Type                          |
| --------------------- | ----------------------------- |
| `(valueChange)`       | `string[]`                    |
| `(beforeValueChange)` | `{ value, reason, cancel() }` |

`(beforeValueChange)` runs before a press changes the value, with a `cancel()` that keeps it as it is.

### Reaction

The `t0Reaction` component goes on a `button` element and wraps the ui-sdk toggle.

| Input                   | Type                 | Default        |
| ----------------------- | -------------------- | -------------- |
| `value`                 | `string`             | a generated id |
| `disabled`              | `boolean`            | `false`        |
| `focusableWhenDisabled` | `boolean`            | `false`        |
| `pressed`               | `boolean \| "mixed"` | -              |
| `defaultPressed`        | `boolean \| "mixed"` | `false`        |
| `controller`            | `ToggleController`   | -              |
| `debug`                 | `boolean`            | `false`        |
| `class`                 | `string`             | -              |

`pressed`, `defaultPressed`, `focusableWhenDisabled`, `(pressedChange)` and `(beforePressedChange)` are for a reaction on its own, without a group, such as a like button. Inside a group its value decides whether it is pressed, and a disabled reaction always takes focus.

### ReactionCount

The `t0ReactionCount` component draws the number with [Animated Counter](/docs/components/animated-counter).

| Input    | Type                       | Default                   |
| -------- | -------------------------- | ------------------------- |
| `value`  | `number`                   | required                  |
| `format` | `Intl.NumberFormatOptions` | `{ notation: "compact" }` |
| `locale` | `string`                   | the `LOCALE_ID`           |
| `class`  | `string`                   | -                         |

A count from a thousand on is written short, such as 1.2K. Set `[format]="{}"` to write every digit.
