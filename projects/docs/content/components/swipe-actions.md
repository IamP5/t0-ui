---
title: Swipe Actions
description: A list row that slides aside to show its actions, with a full swipe that runs one at once.
---

::preview name="swipe-actions"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/swipe-actions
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
npx shadcn@4.24.1 add @t0/motion-policy @t0/spring
```

::step Copy and paste the following code into your project.

::source name="swipe-actions" title="components/ui/swipe-actions/swipe-actions.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  SwipeAction,
  SwipeActions,
  SwipeActionsContent,
  SwipeActionsGroup,
} from '@/components/ui/swipe-actions/swipe-actions';
```

```angular-html
<ul>
  <li>
    <div t0SwipeActions aria-label="Message from Olivia">
      <div t0SwipeActionsContent>Lunch on Friday?</div>
      <div t0SwipeActionsGroup side="end">
        <button t0SwipeAction (action)="archive()">Archive</button>
        <button t0SwipeAction variant="destructive" fullSwipe (action)="remove()">Delete</button>
      </div>
    </div>
  </li>
</ul>
```

Each `t0SwipeActions` is one row. Give it an `aria-label`. Swipe the row with a finger, a pen or a mouse to show its actions. One row of a page is open at a time, and a press on its content or anywhere else closes it. A drag up or down scrolls the page.

A swipe has no sign on the page, and not everyone can make one. Put a button in the content of every row that offers the same actions, such as a [Dropdown Menu](/docs/components/dropdown-menu) or a button that shows them.

## Composition

Use the following composition to build a row:

```text
t0SwipeActions
├── t0SwipeActionsGroup side="start"
│   └── t0SwipeAction
├── t0SwipeActionsContent
└── t0SwipeActionsGroup side="end"
    ├── t0SwipeAction
    └── t0SwipeAction
```

Either group can be left out. The content draws the page background over the actions. If the row sits on another surface, such as a card, give the content the color of that surface, for example `class="bg-card"`.

The row takes its corners from the style, so an [Item](/docs/components/item) fits in it. For rows with square corners, set `class="rounded-none"` on the row.

## Full Swipe

Set `fullSwipe` on one action of a group. A swipe across most of the row presses it, as a click does. So does a fast flick that has passed the actions. Until you let go, the action fills the space behind the row, and you can still swipe back or flick the row home.

Once the swipe is far enough, it has to come back 20px before it no longer presses the action, so a finger that trembles changes nothing. Set `haptics` for a short vibration when a swipe by touch gets there. Safari has no vibration. When you let go, the content goes on to the edge, and comes back once the action is done, unless the action removed the row.

For an action that deletes something, offer a way back, such as an undo button in a [toast](/docs/components/toast). The first demo of this page has a restore button.

## Revealing

The actions share the width that the row uncovers: each grows from nothing to its size as the row moves. Its icon comes in first, and its text when there is room for it. When you let go, the row goes on at the speed of the finger and settles on a spring. Press it while it settles and it stays under the finger.

::preview name="swipe-actions-reveal"

## Text

An action is a button. It takes text or an icon, and most of the variants and sizes of a [Button](/docs/components/button). The button in this row calls `show('end', { focus: true })` on the row.

::preview name="swipe-actions-text"

## Removing a Row

Hold the rows with `presenceList` and put `t0Presence` on the list item. The content leaves first, after a press on the action as after a full swipe, and then the height closes, so the rows below move up with it. The row has `data-running` while its action runs, which is what the `delay` of the class below waits on.

::preview name="swipe-actions-exit"

```angular-html
<ul class="flex flex-col">
  @for (row of rows(); track row.item.id) {
    <li
      class="motion-presence motion-fade motion-morph grid grid-rows-[1fr] data-starting-style:grid-rows-[0fr] data-ending-style:grid-rows-[0fr] data-ending-style:has-data-running:delay-[calc(var(--motion-duration-moderate)*var(--motion-speed)*var(--motion-movement))]"
      [t0Presence]="row.present"
      [presenceEnter]="row.added"
      (exited)="row.done()"
    >
      <div class="-mx-1 min-h-0 overflow-clip">
        <div class="p-1">
          <div t0SwipeActions>…</div>
        </div>
      </div>
    </li>
  }
</ul>
```

The space between two rows is a padding inside the part that closes. A `gap` on the list would stay until the row is gone, and then jump.

When a row leaves the page with focus in it, focus moves to the next row, or to the one before when it was the last.

## Controlled

Bind `[(open)]` to own the state. It holds `'start'`, `'end'` or `null`.

::preview name="swipe-actions-controlled"

An action closes the row after its handlers have run. To keep the row open, cancel the change:

```ts
stayOpen(change: SwipeActionsOpenChange) {
  if (change.reason === 'item-press') change.cancel();
}
```

```angular-html
<div t0SwipeActions (beforeOpenChange)="stayOpen($event)">…</div>
```

## Disabled

Set `disabled` on a row to take its actions away for a while. A row that is open closes, `(openChange)` says so, and `defaultOpen` does nothing. If you keep `[open]` set all the same, the actions stay in view but cannot be pressed, and `Escape` still asks to close the row. The content of the row works as before.

## Keyboard

| Key                       | Action                                                                                       |
| ------------------------- | -------------------------------------------------------------------------------------------- |
| `ArrowLeft`, `ArrowRight` | On a closed row, shows the side a swipe in that direction shows, and focuses its first action. |
| `ArrowLeft`, `ArrowRight` | On an action, moves to the next one. From the last one before the content, closes the row.   |
| `Escape`                  | Closes the row and focuses it.                                                               |
| `Tab`                     | Moves through the row, its content and the actions that show.                                |

An arrow key does not pass over a disabled action. `Tab` does. To keep a disabled action in the way of the arrow keys, set `focusableWhenDisabled` on it.

## Right to Left

`start` and `end` follow the text direction. In right to left text the actions at the start sit on the right and show when the row slides left.

With reduced motion, or with the motion level at `none`, the row still follows the pointer and then goes to its place at once.

## API Reference

### SwipeActions

The `t0SwipeActions` directive goes on any element.

| Input         | Type                       | Default |
| ------------- | -------------------------- | ------- |
| `open`        | `"start" \| "end" \| null` | -       |
| `defaultOpen` | `"start" \| "end" \| null` | `null`  |
| `disabled`    | `boolean`                  | `false` |
| `haptics`     | `boolean`                  | `false` |
| `class`       | `string`                   | -       |

| Output               | Type                                 |
| -------------------- | ------------------------------------ |
| `(openChange)`       | `"start" \| "end" \| null`           |
| `(beforeOpenChange)` | `{ open, reason, source, cancel() }` |

`(beforeOpenChange)` runs before the row opens or closes, with the side it is about to show. `reason` is `swipe`, `list-navigation` for an arrow key, `escape-key`, `item-press` for an action, `outside-press` or `imperative`.

The directive is exported as `t0SwipeActions`, and has two methods:

| Method                      | Returns                                                                                        |
| --------------------------- | ---------------------------------------------------------------------------------------------- |
| `show(side, { focus? })`    | Whether the actions of the side now show. With `focus`, the first one takes focus.             |
| `close({ focus? })`         | Whether the row was open. With `focus`, the row takes focus.                                   |

### SwipeActionsContent

The `t0SwipeActionsContent` directive goes on the element that moves.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

It has `data-dragging` while a pointer moves it, `data-settling` while it goes to its place, and `data-swipe` with the side that shows. `--swipe-x` is how far it is from its place.

### SwipeActionsGroup

The `t0SwipeActionsGroup` directive goes on the element that holds the actions of one side.

| Input   | Type               | Default  |
| ------- | ------------------ | -------- |
| `side`  | `"start" \| "end"` | required |
| `class` | `string`           | -        |

It has `data-full` while letting go would press the action with `fullSwipe`, and `data-through` from then until the row closes. `data-sharing` is there while the row moves, with `--swipe-icon` and `--swipe-label`, from 0 to 1, for how far the icons and the texts are in.

### SwipeAction

The `t0SwipeAction` directive goes on a `button` or an `a` element and wraps the ui-sdk button.

| Input                   | Type                                                               | Default       |
| ----------------------- | ------------------------------------------------------------------ | ------------- |
| `variant`               | `"secondary" \| "default" \| "outline" \| "ghost" \| "destructive"` | `"secondary"` |
| `size`                  | `"default" \| "sm" \| "lg" \| "icon"`                              | `"default"`   |
| `fullSwipe`             | `boolean`                                                          | `false`       |
| `disabled`              | `boolean`                                                          | `false`       |
| `focusableWhenDisabled` | `boolean`                                                          | `false`       |
| `type`                  | `"button" \| "submit" \| "reset"`                                  | `"button"`    |
| `pendingAnnouncement`   | `string`                                                           | -             |
| `debug`                 | `boolean`                                                          | `false`       |
| `class`                 | `string`                                                           | -             |

`(action)` emits when the action is pressed, by a click, a key or a full swipe.
