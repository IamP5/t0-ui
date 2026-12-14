---
title: Mention Input
description: A text field that suggests people, commands or channels at the caret when someone types a trigger such as @.
---

::preview name="mention-input"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/mention-input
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
npx shadcn@4.24.1 add @t0/highlight @t0/popup
```

::step Copy and paste the following code into your project.

::source name="mention-input" title="components/ui/mention-input/mention-input.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

The field itself is a [Textarea](/docs/components/textarea) or an [Input](/docs/components/input), so add one of those too.

## Usage

```ts
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuHighlight,
  TriggerMenuInput,
  TriggerMenuList,
  TriggerMenuStatus,
} from '@/components/ui/mention-input/mention-input';
import { Textarea } from '@/components/ui/textarea/textarea';

readonly triggers = [
  {
    char: '@',
    items: [
      { value: 'hollis', label: 'Hollis Grant' },
      { value: 'kofi', label: 'Kofi Mensah' },
    ],
  },
];
```

```angular-html
<ng-container t0TriggerMenu [triggers]="triggers">
  <textarea t0Textarea t0TriggerMenuInput aria-label="Comment"></textarea>
  <div t0TriggerMenuStatus></div>
  <div t0TriggerMenuContent>
    <span t0TriggerMenuHighlight></span>
    <div t0TriggerMenuEmpty>No one found</div>
    <div t0TriggerMenuList></div>
  </div>
</ng-container>
```

A trigger has a `char` and the `items` it lists. An empty `t0TriggerMenuList` draws those that match what was typed. Choosing one writes the trigger, its label and a space into the text, as in `@Hollis Grant `.

The parts have the names of ui-sdk's trigger menu. `t0TriggerMenuInput` has no look of its own. Write it beside the part that draws the field: `t0Textarea`, `t0Input` or `t0InputGroupTextarea`.

| Key                   | What it does                                                   |
| --------------------- | -------------------------------------------------------------- |
| `ArrowDown` `ArrowUp` | Move to another suggestion. The caret stays in the text        |
| `Enter` `Tab`         | Write the highlighted suggestion                               |
| `Escape`              | Closes the list and keeps the text. Typing on does not open it |
| `Ctrl+Space`          | Opens the list again for the word at the caret                 |
| `Mod+Z`               | Takes the suggestion out and brings back what was typed        |

## Composition

Use the following composition to build a mention input:

```text
t0TriggerMenu
├── t0TriggerMenuInput
├── t0TriggerMenuHint
├── t0TriggerMenuStatus
└── t0TriggerMenuContent
    ├── t0TriggerMenuHighlight
    ├── t0TriggerMenuLoading
    ├── t0TriggerMenuEmpty
    └── t0TriggerMenuList
        ├── t0TriggerMenuGroup
        │   ├── t0TriggerMenuGroupLabel
        │   └── t0TriggerMenuItem
        │       └── t0TriggerMenuItemIcon
        ├── t0TriggerMenuSeparator
        └── t0TriggerMenuItem
```

`t0TriggerMenuStatus` tells a screen reader how many suggestions there are. It is not drawn, so write one for each menu. With `t0TriggerMenuEmpty` the list stays open when nothing matches, and without it the list closes.

`t0TriggerMenuHighlight` is optional. It glides from row to row behind the highlighted one. With reduced motion it fades from row to row, and with the motion level at `none` it is there at once.

## Rows of your own

Write the rows in the list to add an avatar, a second text or an icon. Leave `items` out of the trigger then. ui-sdk hides the rows that do not match. `label` is the text a row is matched by and writes, and `keywords` are more words it is found by. Set `label` on every row that holds more than its name.

::preview name="mention-input-groups"

Put an icon or an avatar in a `t0TriggerMenuItemIcon`. Screen readers and the search skip it.

Rows you write are on the page from the start. For a long list, write `*t0PopupLazy` of `@/lib/popup` on an `ng-container` around the `t0TriggerMenuList`. The rows are then made when the list opens for the first time.

## Commands

`boundary: 'start'` opens the list only at the start of the text, which suits a `/` command. A command can ask for arguments. `t0TriggerMenuHint` shows the ones that are still missing at the caret. `(itemSelect)` gives you the command and its arguments.

::preview name="mention-input-commands"

## Loading

`items` can be a function that gets the typed text and returns a promise. `t0TriggerMenuLoading` is the text while there are no rows yet. After that, the last results stay, at half strength, while the next ones load. No row is highlighted until those are there, so Enter never writes a row of the text before. A field can have more than one trigger.

Your function finds the rows itself. `filter` and `keywords` do not apply to what it returns.

::preview name="mention-input-loading"

When the promise rejects, `state().status` of `t0TriggerMenuStatus` is `'error'`. Read it to say so in the `t0TriggerMenuEmpty`, as this demo does. Otherwise a failed request reads as "Nothing found".

## Mentions as tokens

In a textarea a mention is text, and someone can change half of it. Use a [Tag Input](/docs/components/tag-input) in place of the textarea when you need to know who was mentioned. A mention is then one token with a `value`, and one press of `Backspace` removes it. Put the `t0TriggerMenu` inside the `t0TokenInput` and leave `t0TriggerMenuInput` out.

::preview name="mention-input-tokens"

## Open from a button

Create a controller with `createTriggerMenuController()` and pass it as `controller`. `open({ trigger: '@' })` types the trigger at the caret and opens the list. A trigger counts only at a caret and after a space, or where its `boundary` says. So move the caret to the end of the selection and of the word it is in with `setSelectionRange`, and after a word write the space first with `insert(' ')`. Prevent the default of `mousedown` on the button, so the field keeps the focus.

::preview name="mention-input-composer"

The field above sends on Enter. For that, give `t0Textarea` the `submitShortcut` only while the menu does not need the key. With it on all the time, the textarea takes Enter before the menu does, and sends in place of writing the suggestion. The menu needs Enter while the list has a row to choose, and while someone types an argument of a command that has no list. A list with a `t0TriggerMenuEmpty` stays open when nothing matches. It has no row then, so Enter sends.

A key that stays down repeats. After Enter chose a suggestion the list is closed, so the repeat would send the text. Ignore a `(submit)` whose `event.repeat` is true.

```angular-html
<ng-container t0TriggerMenu [triggers]="triggers" [(open)]="suggesting">
  <textarea
    t0Textarea
    t0TriggerMenuInput
    [submitShortcut]="(suggesting() && !empty.state().empty) || status.state().argument ? undefined : 'enter'"
    (submit)="enter($event.value, $event.event)"
    aria-label="Message"
  ></textarea>
  <div t0TriggerMenuStatus #status="t0TriggerMenuStatus"></div>
  <div t0TriggerMenuContent>
    <div t0TriggerMenuEmpty #empty="t0TriggerMenuEmpty">Nothing found</div>
    <div t0TriggerMenuList></div>
  </div>
</ng-container>
```

```ts
protected enter(text: string, event?: Event): void {
  if (!(event as KeyboardEvent | undefined)?.repeat) this.send(text);
}
```

## Another color

The highlighted row takes the accent color. Set another one for a single list with its two variables:

```angular-html
<div t0TriggerMenuContent class="[--accent-foreground:var(--primary-foreground)] [--accent:var(--primary)]"></div>
```

## RTL

The list opens from the other side of the caret, and the rows follow the direction of the page.

An empty `t0TriggerMenuStatus` speaks English. Write your own text in it for another language, as this demo does with `state().count`.

::preview name="mention-input-rtl"

## API Reference

### TriggerMenu

The `t0TriggerMenu` directive goes on an `ng-container` or on any element around the parts. It wraps the ui-sdk trigger menu.

| Input                 | Type                                              | Default        |
| --------------------- | ------------------------------------------------- | -------------- |
| `triggers`            | `TriggerDefinition[]`                             | Required       |
| `open`                | `boolean`                                         | -              |
| `autoHighlight`       | `boolean`                                         | `true`         |
| `loop`                | `boolean`                                         | `true`         |
| `shortcut`            | `string`                                          | `"ctrl+space"` |
| `status`              | `AsyncOptionsStatus`                              | -              |
| `dismissible`         | `boolean`                                         | `true`         |
| `controller`          | `TriggerMenuController`                           | -              |
| `editor`              | `TextEditorAdapter`                               | -              |
| `container`           | `Element \| DocumentFragment \| null`             | -              |
| `pendingAnnouncement` | `string`                                          | `"Loading"`    |
| `debug`               | `boolean`                                         | `false`        |

| Output                 | Type                                                            |
| ---------------------- | --------------------------------------------------------------- |
| `(itemSelect)`         | `{ value, item, trigger, arguments, insert(), preventDefault() }` |
| `(openChange)`         | `boolean`                                                       |
| `(beforeOpenChange)`   | `{ value, reason, trigger, cancel() }`                          |
| `(openChangeComplete)` | `boolean`                                                       |
| `(queryChange)`        | `string`                                                        |
| `(beforeQueryChange)`  | `{ value, reason, trigger, argument }`                          |
| `(highlight)`          | `{ value, index }`                                              |
| `(dismissAttempt)`     | `{ reason, event }`                                             |

The fields of a trigger:

| Field        | Type                                          | Default                     |
| ------------ | --------------------------------------------- | --------------------------- |
| `char`       | `string`                                      | Required                    |
| `items`      | A list of items, or a function that loads one | -                           |
| `boundary`   | `"start" \| "line" \| "word" \| "anywhere"`   | `"word"`                    |
| `filter`     | `"contains" \| "startsWith" \| false`, or a function. Not for a function in `items` | `"contains"` |
| `maxVisible` | `number`                                      | -                           |
| `spaces`     | `boolean \| number`                           | `false`                     |
| `pattern`    | `RegExp`                                      | Letters, digits, `_ - .`    |
| `maxLength`  | `number`                                      | `50`                        |
| `insert`     | `(item, details) => string`                   | The trigger, the label and a space |

An item is a string, or `{ value, label, keywords, disabled, arguments, after }`. `{ type: 'group', label, items }` is a group and `{ type: 'separator' }` a line.

### TriggerMenuInput

The `t0TriggerMenuInput` directive goes on a `textarea` or an `input`, beside the part that draws it. It has no inputs.

### TriggerMenuContent

The `t0TriggerMenuContent` directive is the popup at the caret.

| Input              | Type                                     | Default    |
| ------------------ | ---------------------------------------- | ---------- |
| `side`             | `"top" \| "right" \| "bottom" \| "left"` | `"bottom"` |
| `align`            | `"start" \| "center" \| "end"`           | `"start"`  |
| `sideOffset`       | `number`                                 | `4`        |
| `alignOffset`      | `number`                                 | `0`        |
| `collisionPadding` | `number`                                 | -          |
| `arrowPadding`     | `number`                                 | -          |
| `anchor`           | `Element \| string \| { x, y }`          | The caret  |
| `keepMounted`      | `boolean`                                | `false`    |
| `container`        | `Element \| DocumentFragment \| null`    | -          |
| `class`            | `string`                                 | -          |

It is `w-64` wide, so its width stays while people type. Write another width in `class`.

### TriggerMenuList

The `t0TriggerMenuList` component draws the items of the trigger when you leave it empty. `#list="t0TriggerMenuList"` gives you `list.state().items`, the items that match, to draw them yourself.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### TriggerMenuItem

| Input      | Type       | Default          |
| ---------- | ---------- | ---------------- |
| `value`    | `unknown`  | Required         |
| `label`    | `string`   | The text in it   |
| `keywords` | `string[]` | -                |
| `disabled` | `boolean`  | `false`          |
| `index`    | `number`   | -                |
| `class`    | `string`   | -                |

| Output     | Type                                  |
| ---------- | ------------------------------------- |
| `(select)` | What `(itemSelect)` emits, before it  |

Call `$event.insert('…')` in `(select)` to write another text. A disabled row can be highlighted and not chosen.

### TriggerMenuHighlight

The `t0TriggerMenuHighlight` directive goes on an empty element, as the first child of the content.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### Other parts

| Part                        | What it is                                                             |
| --------------------------- | ---------------------------------------------------------------------- |
| `t0TriggerMenuGroup`        | Rows that belong together                                              |
| `t0TriggerMenuGroupLabel`   | The heading that names its group                                       |
| `t0TriggerMenuSeparator`    | A line between rows                                                    |
| `t0TriggerMenuItemIcon`     | An icon or an avatar. `mirror` flips an arrow in right to left         |
| `t0TriggerMenuEmpty`        | The text when nothing matches. `state()` has `empty` and `query`       |
| `t0TriggerMenuLoading`      | The text while the first items of a trigger load                       |
| `t0TriggerMenuStatus`       | What a screen reader hears. `state()` has `open`, `status`, `count` and `argument` |
| `t0TriggerMenuHint`         | The missing arguments of a command, at the caret. It ends at the edge of the field |

Each takes a `class`, except the group.
