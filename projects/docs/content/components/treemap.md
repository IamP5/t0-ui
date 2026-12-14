---
title: Treemap
description: Tiles that share one area by their values, from the largest to the smallest.
---

::preview name="treemap" previewClass="h-auto"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/treemap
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
npx shadcn@4.24.1 add @t0/flip @t0/in-view @t0/press @t0/spring
```

::step Copy and paste the following code into your project.

::source name="treemap" title="components/ui/treemap/treemap.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Treemap, TreemapItem, TreemapLabel, TreemapValue } from '@/components/ui/treemap/treemap';
```

```angular-html
<ul t0Treemap aria-label="Storage by kind of file">
  @for (kind of kinds(); track kind.name) {
    <li [t0TreemapItem]="kind.name" [value]="kind.size">
      <span t0TreemapLabel>{{ kind.name }}</span>
      <span t0TreemapValue>{{ kind.size }} GB</span>
    </li>
  }
</ul>
```

`t0TreemapItem` takes a key, and `value` is the number the tile stands for. The tile gets the same share of the area as its value has of the sum. A tile with the value 0 has no place.

The largest tile is drawn first, where the text starts. A screen reader and the Tab key follow the order of your data, so sort the data from the largest to the smallest.

The area has the shape `aspect-video`. Give the list another one with a class, such as `class="aspect-square"` or `class="aspect-auto h-80"`. When its size changes, the tiles stretch with it, and they are laid out again when it rests.

A label that does not fit gets an ellipsis. In a very small tile the text is not drawn, and a screen reader still reads it. Use a treemap for up to about 30 tiles, and put the rest into one tile named "Other".

## Composition

```text
Treemap
└── TreemapItem
    ├── TreemapLabel
    ├── TreemapValue
    └── TreemapButton
        ├── TreemapLabel
        └── TreemapValue
```

A tile holds its label and value itself, or a `TreemapButton` that holds them.

## Changing data

When the data changes, the tiles glide and grow to their new places, also when they come in a new order. On the way a small tile passes in front of a large one, so the tile that grows most stays in sight, and a button keeps the focus. Keep the key of a tile the same, and it is the same tile for the animation. `track` in the `@for` needs the same key.

::preview name="treemap-period" previewClass="h-auto"

With reduced motion, or with the motion level at `none`, the tiles are in their new places at once. A treemap further down the page is empty until it scrolls into view, and then its tiles appear from the largest to the smallest.

## Levels of folders

Put a `TreemapButton` into a tile that leads to more. It fills the tile, and its text is its name. A mark such as a folder beside the label tells these tiles from the others. Change the data when it is pressed. The new tiles grow out of the pressed one, and the focus goes to the first of them.

::preview name="treemap-folders" previewClass="h-auto"

For the way back, change the data and call `focusItem` with the key of the tile you came from:

```ts
private readonly treemap = viewChild.required(Treemap);

protected back(): void {
  const from = this.folder().name;
  this.path.update((path) => path.slice(0, -1));
  this.treemap().focusItem(from);
}
```

`animate.leave="motion-leave"` on the `li` lets the old tiles fade out. Without it they are gone at once.

## Details of a tile

Some tiles are too small for their text. When a reader needs it, give each tile a button and show the details of the pressed one in a place of their own. That works on a touch screen too, where there is no mouse to show a tooltip. With `aria-pressed`, the button of the chosen tile has a line inside it. The line of the keyboard focus is outside the tile and has the ring color.

::preview name="treemap-details" previewClass="h-auto"

`level` sets how strong the color of a tile is, from 1 to 4. Here it stands for a second number, the part of the requests that failed. Say that number in the text too, because not everyone can tell the shades apart.

## Groups

A tile can hold a treemap of its own. Give the inner one a name, and the classes `aspect-auto min-h-0 flex-1` to fill the rest of the tile. `color` takes one of the five chart colors of your theme.

The groups look different only when those chart colors do. The default theme has five grays, and many themes have five shades of one color. Then set the colors you use on the treemap, as this example does with `[--chart-2:var(--color-emerald-500)]`. A color of middle strength works on a light and on a dark page. One as dark as the page does not show in dark mode at level 1 and 2.

::preview name="treemap-groups" previewClass="h-auto"

## Accessibility

The treemap is a list, and each tile is an item of it. Name the list with `aria-label` or `aria-labelledby`.

The buttons of one treemap are one tab stop. An inner treemap with buttons is a tab stop of its own.

| Key                                              | Description                                                |
| ------------------------------------------------ | ---------------------------------------------------------- |
| `ArrowLeft` `ArrowRight` `ArrowUp` `ArrowDown`   | Goes to the tile beside in that direction.                 |
| `Home` `End`                                     | Goes to the first or the last tile, in the order of the data. |
| `Enter` `Space`                                  | Presses the button.                                        |

When the tile with the focus goes away, the focus goes to the next one. When all tiles do and no button comes, it goes to the list.

From right to left, the largest tile is on the right.

## API Reference

### Treemap

The `t0Treemap` directive goes on a `ul`.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

`--treemap-gap` is the space between the tiles: `class="[--treemap-gap:--spacing(0.5)]"`.

`#map="t0Treemap"` gives `map.focusItem(key)`, which moves the focus to the button of a tile, also of one that the same change adds.

### TreemapItem

The `t0TreemapItem` directive goes on an `li` in the list.

| Input           | Type                    | Default             |
| --------------- | ----------------------- | ------------------- |
| `t0TreemapItem` | `string \| number`      | required            |
| `value`         | `number`                | required            |
| `color`         | `1 \| 2 \| 3 \| 4 \| 5` | the primary color   |
| `level`         | `1 \| 2 \| 3 \| 4`      | `2`                 |
| `class`         | `ClassValue`            | -                   |

### TreemapButton

The `t0TreemapButton` directive goes on a `button` in a tile. Listen to its `click`. It takes `class`.

### TreemapLabel

The `t0TreemapLabel` directive goes on a `span`. It takes `class`.

### TreemapValue

The `t0TreemapValue` component goes on a `span`. It takes `class`.
