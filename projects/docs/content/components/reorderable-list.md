---
title: Reorderable List
description: A list or a grid whose items are put in order by dragging a handle or with the arrow keys.
---

::preview name="reorderable-list" previewClass="h-auto"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/reorderable-list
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
npx shadcn@4.24.1 add @t0/button @t0/flip
```

::step Copy and paste the following code into your project.

::source name="reorderable-list" title="components/ui/reorderable-list/reorderable-list.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  ReorderableHandle,
  ReorderableItem,
  ReorderableList,
} from '@/components/ui/reorderable-list/reorderable-list';
```

```ts
readonly tasks = signal([
  { id: 'brief', name: 'Write the brief' },
  { id: 'room', name: 'Book a room' },
]);
```

```angular-html
<ul t0ReorderableList #list="t0ReorderableList" aria-label="Tasks" [(order)]="tasks">
  @for (task of list.items(); track task.id) {
    <li t0ReorderableItem [value]="task.id" [label]="task.name">
      <button t0ReorderableHandle [attr.aria-label]="'Reorder ' + task.name">
        <svg lucideGripVertical />
      </button>
      {{ task.name }}
    </li>
  }
</ul>
```

You own the array. `order` takes it and `(orderChange)` gives you a new one, once, when an item is dropped.

Loop over `list.items()` and not over your array. While an item is picked up, `items()` has the order a drop would give, so the other items make room. Track the items by their key, and never by `$index`.

The key of an item is the item itself when it is a string or a number, and its `id` when it is an object. For anything else, set `itemKey`:

```angular-html
<ul t0ReorderableList #list="t0ReorderableList" [(order)]="files" [itemKey]="pathOf">…</ul>
```

```ts
readonly pathOf = (file: File) => file.path;
```

`[value]` of `t0ReorderableItem` is the same key.

## Composition

Use the following composition to build a reorderable list:

```text
t0ReorderableList
└── t0ReorderableItem
    └── t0ReorderableHandle
```

An item has the look of an outlined [Item](/docs/components/item), so `t0ItemContent`, `t0ItemTitle` and `t0ItemDescription` work in it. It draws the page background. On another surface, such as a card, give it the color of that surface, for example `class="bg-card"`. While it is picked up it has the surface of a popover.

A drag moves a copy of the item above the page. The copy keeps the text the item had at the start, so hide a text that follows the order, such as a number, with `in-data-drag-preview:opacity-0`. The item itself stays in the list as an empty place. To show it faintly in that place, set `class="data-dragging:opacity-40"` on the item.

The copy is outside the list, so a class that needs a parent around the list does not reach it. Put the classes on the item and on what is inside it. The parts are made for lists and not for the rows of a table.

## Grid

Set `orientation="grid"` and the number of columns. The arrow keys then move an item in four directions. A handle can hold the whole item.

::preview name="reorderable-list-grid" previewClass="h-auto"

## Horizontal

Set `orientation="horizontal"` for items side by side.

::preview name="reorderable-list-horizontal"

## Scrolling

A drag near the edge of a scrolling element, or of the window, scrolls it. A move with the keys keeps the item in view, and clear of the edge by its `scroll-m-10`.

::preview name="reorderable-list-scroll" previewClass="h-96"

Add `overflow-x-hidden` to an element that scrolls up and down. An item that is dropped beside the list glides back into it, and would show a scrollbar at the bottom on its way.

## Move Buttons

Not everyone can drag, and some screen readers keep the arrow keys for reading. Offer the same moves as buttons or as menu items that call `move(value, index)` on the list.

::preview name="reorderable-list-menu" previewClass="h-auto"

## Disabled

Set `disabled` on an item that nobody may pick up. The other items still move past it. Set `disabled` on the list to lock all of them, for example while you save. An item that is picked up then goes back to its place.

::preview name="reorderable-list-disabled"

## Refusing an Order

`(beforeOrderChange)` runs before `(orderChange)`, with the new order. Call `cancel()` to refuse it, and the item glides back:

```ts
keepFirst(change: ReorderableListOrderChange<Task>) {
  if (change.order[0].id !== 'brief') change.cancel();
}
```

```angular-html
<ul t0ReorderableList #list="t0ReorderableList" [(order)]="tasks" (beforeOrderChange)="keepFirst($event)">…</ul>
```

Set the new order at once, also when you save it on a server, and set the old one again when that fails. A list that does not get the order shows it for a second and then goes back.

## Adding and Removing

The items also glide when your array changes, after a sort or when one is added or removed. A new item fades in.

## Accessibility

Give the list an `aria-label`, and each handle one that holds the name of its item, such as "Reorder Low Tide".

A screen reader hears each step, such as "Picked up Low Tide, position 3 of 4." The name is the text of the item, or its `label`. Set `label` where the text holds more than the name. To write the sentences in another language, pass `message`:

```ts
import { type ReorderableListMessage } from '@/components/ui/reorderable-list/reorderable-list';

readonly say = ({ type, label, position, total }: ReorderableListMessage) => {
  if (type === 'grab') return `${label} aufgenommen, Platz ${position} von ${total}.`;
  if (type === 'move') return `Platz ${position} von ${total}.`;
  if (type === 'drop') return `${label} abgelegt, Platz ${position} von ${total}.`;
  return `Abgebrochen. ${label} ist wieder auf Platz ${position}.`;
};
```

```angular-html
<ul t0ReorderableList #list="t0ReorderableList" [(order)]="tasks" [message]="say">…</ul>
```

Each handle also has an `aria-description` that says which keys to press. Write your own `aria-description` on the handle to replace it.

## Keyboard

| Key                    | Action                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| `Space`, `Enter`       | On a handle, picks up the item. Pressed again, drops it. A key that stays down does one of them.             |
| Arrow keys             | Move the item that is picked up: up and down in a list, left and right in a row, and all four in a grid.     |
| `Home`, `End`          | Move it to the start or the end.                                                                             |
| `Escape`               | Puts it back where it was. It also ends a drag. A press of the pointer anywhere does the same for an item that moves with the keys. |
| `Tab`                  | Moves to the next handle or control. While an item is picked up, puts it back first.                         |

With reduced motion, or with the motion level at `none`, an item still follows the pointer. All items go to their new places at once.

## API Reference

### ReorderableList

The `t0ReorderableList` directive goes on the element around the items. Its type `T` is that of your items.

| Input         | Type                                     | Default                          |
| ------------- | ---------------------------------------- | -------------------------------- |
| `order`       | `readonly T[]`                           | required                         |
| `itemKey`     | `(item: T) => string \| number`          | the item, or its `id`            |
| `orientation` | `"vertical" \| "horizontal" \| "grid"`   | `"vertical"`                     |
| `disabled`    | `boolean`                                | `false`                          |
| `message`     | `(message: ReorderableListMessage) => string` | English sentences           |
| `class`       | `string`                                 | -                                |

| Output                | Type                                  |
| --------------------- | ------------------------------------- |
| `(orderChange)`       | `T[]`                                 |
| `(beforeOrderChange)` | `{ order, reason, source, cancel() }` |

`reason` is `drag`, `move-key` for a move with the keyboard, or `imperative` for a call of `move()`.

The directive is exported as `t0ReorderableList`:

| Member               | What it gives                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------- |
| `items()`            | A signal with the items in the order to show.                                             |
| `move(value, index)` | Moves an item to a place, counted from 0. Returns whether the order changed. It also moves a disabled item, and nothing while the list is disabled. |

### ReorderableItem

The `t0ReorderableItem` directive goes on the element of one item.

| Input      | Type                        | Default             |
| ---------- | --------------------------- | ------------------- |
| `value`    | `string \| number`          | required            |
| `label`    | `string`                    | the text of the item |
| `disabled` | `boolean`                   | `false`             |
| `variant`  | `"outline" \| "default"`    | `"outline"`         |
| `size`     | `"default" \| "sm" \| "xs"` | `"sm"`              |
| `class`    | `string`                    | -                   |

| Attribute       | When                                                                       |
| --------------- | -------------------------------------------------------------------------- |
| `data-dragging` | On the item in the list, while a pointer drags its copy.                   |
| `data-lifted`   | On the copy, and on an item that moves with the keyboard.                  |
| `data-dropping` | On an item that was let go, until it is in its place.                      |
| `data-disabled` | While the item or the list is disabled.                                    |

### ReorderableHandle

The `t0ReorderableHandle` directive goes on a `button` inside the item. It has the look of a ghost [Button](/docs/components/button) and takes its sizes.

| Input     | Type                                                                        | Default     |
| --------- | --------------------------------------------------------------------------- | ----------- |
| `size`    | `"icon-sm" \| "icon-xs" \| "icon" \| "icon-lg" \| "default" \| "xs" \| "sm" \| "lg"` | `"icon-sm"` |
| `class`   | `string`                                                                    | -           |
