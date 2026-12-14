---
title: Command
description: Command menu for search and quick actions.
links:
  doc: https://ui-sdk.dev/docs/components/command
  api: https://ui-sdk.dev/docs/components/command#api-reference
---

::preview name="command" align="start" previewClass="h-[24.5rem]"

## About

The `t0Command` part uses the [`Command`](https://ui-sdk.dev/docs/components/command) component by [ui-sdk](https://ui-sdk.dev).

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/command
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/dialog @t0/highlight @t0/input-group @t0/popup
```

::step Copy and paste the following code into your project.

::source name="command" title="components/ui/command/command.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command/command';
```

```angular-html
<div t0Command class="max-w-sm rounded-lg border">
  <div t0CommandInput placeholder="Type a command or search..."></div>
  <div t0CommandEmpty>No results found.</div>
  <div t0CommandList>
    <div t0CommandGroup heading="Suggestions">
      <div t0CommandItem value="calendar">Calendar</div>
      <div t0CommandItem value="emoji">Search Emoji</div>
      <div t0CommandItem value="calculator">Calculator</div>
    </div>
    <div t0CommandSeparator></div>
    <div t0CommandGroup heading="Settings">
      <div t0CommandItem value="profile">Profile</div>
      <div t0CommandItem value="billing">Billing</div>
      <div t0CommandItem value="settings">Settings</div>
    </div>
  </div>
</div>
```

## Composition

Use the following composition to build a `Command`:

```text
t0Command
├── t0CommandInput
├── t0CommandEmpty
└── t0CommandList
    ├── t0CommandHighlight
    ├── t0CommandGroup
    │   ├── t0CommandItem
    │   └── t0CommandItem
    ├── t0CommandSeparator
    └── t0CommandGroup
        ├── t0CommandItem
        └── t0CommandItem
```

`t0CommandEmpty` sits beside the list, not inside it as upstream's `CommandEmpty` does: ui-sdk keeps it in the page as a live region and fills it only while no command matches.

The highlight is optional. See [Highlight](#highlight).

## Basic

A simple command menu in a dialog.

::preview name="command-basic"

## Shortcuts

Give an item a `shortcut` such as `"mod+p"` and leave its `t0CommandShortcut` empty: the shortcut runs the command while the dialog is open, and the span shows the keys for the platform, `⌘P` on Apple platforms and `Ctrl+P` elsewhere.

::preview name="command-shortcuts"

## Groups

A command menu with groups, icons and separators.

::preview name="command-groups"

## Scrollable

Scrollable command menu with multiple items.

::preview name="command-scrollable"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="command-rtl" direction="rtl" align="start" previewClass="h-[24.5rem]"

## Highlight

Add a `t0CommandHighlight` as the first child of the list. It draws the background of the highlighted command, and glides when you move to another one with the mouse or the keyboard. Focus stays in the field. With reduced motion, or with the motion level at `none`, it does not glide.

The palette here also changes its height with the number of results. Put the empty message and the list in one element, and put `t0AutoSize` on a wrapper around it. Install it with `npx shadcn@4.24.1 add @t0/auto-size`.

::preview name="command-palette"

## API Reference

Each part puts a ui-sdk command part on an element you write, where upstream uses [`cmdk`](https://github.com/dip/cmdk). ui-sdk filters the commands, moves the highlight, runs shortcuts and gives the field and the list their ARIA, and the dialog form is ui-sdk's Dialog. See the [ui-sdk](https://ui-sdk.dev/docs/components/command#api-reference) documentation for more information.

### Command

The `t0Command` directive goes on the box that holds the field, the empty message and the list. Typing in the field filters the commands, the arrow keys move the highlight while focus stays in the field, and Enter runs the highlighted command. The first command that can run is highlighted from the start.

| Input or output       | Type                                         | Default   |
| --------------------- | -------------------------------------------- | --------- |
| `value`               | `string \| null`                             | -         |
| `defaultValue`        | `string \| null`                             | -         |
| `query`               | `string`                                     | -         |
| `defaultQuery`        | `string`                                     | -         |
| `filter`              | `"fuzzy" \| "contains" \| "startsWith" \| false \| (item, query) => number \| boolean` | `"fuzzy"` |
| `autoHighlight`       | `boolean`                                    | `true`    |
| `loop`                | `boolean`                                    | `true`    |
| `pages`               | `string[]`                                   | -         |
| `defaultPages`        | `string[]`                                   | -         |
| `items`               | `CommandData`                                | -         |
| `emptyItems`          | `CommandData`                                | -         |
| `status`              | `"idle" \| "loading" \| "error"`             | -         |
| `pendingAnnouncement` | `string`                                     | -         |
| `announcement`        | `(change) => string \| null`                 | -         |
| `controller`          | `CommandController`                          | -         |
| `class`               | `ClassValue`                                 | -         |
| `(action)`            | `{ value, event, waitUntil() }`              | -         |
| `(valueChange)`       | `string \| null`                             | -         |
| `(beforeValueChange)` | `{ value, reason, cancel() }`                | -         |
| `(queryChange)`       | `string`                                     | -         |
| `(beforeQueryChange)` | `{ value, reason, cancel() }`                | -         |
| `(pagesChange)`       | `string[]`                                   | -         |
| `(beforePagesChange)` | `{ value, reason, cancel() }`                | -         |
| `(loadMore)`          | -                                            | -         |

`value` is the highlighted command, not a chosen one: listen to `(action)` for the `value` of the command that ran. The default `"fuzzy"` filter keeps commands whose text holds the typed letters in order, so `nf` matches New File, and ignores case and accents. Commands written in markup keep their order as you type; pass a function to score them yourself, or `false` for results a server already filtered. Escape clears the search first, and a second Escape closes a dialog. Return a Promise from `(action)` to mark the command pending until it settles.

### CommandInput

The `t0CommandInput` component goes on a `div`. It is the wrapper, and it draws the search field inside an [Input Group](/docs/components/input-group) with a search icon. The field is a combobox that points to the highlighted command.

| Input         | Type         | Default |
| ------------- | ------------ | ------- |
| `placeholder` | `string`     | -       |
| `aria-label`  | `string`     | -       |
| `disabled`    | `boolean`    | `false` |
| `class`       | `ClassValue` | -       |

The part passes all four to the field it renders, `class` included. The field is named by `aria-label`, or else by the placeholder, so give each command on a page its own.

### CommandList

The `t0CommandList` directive goes on the `div` that holds the commands, with the listbox role. It scrolls past `max-h-72` and scrolls the highlighted command into view. It takes a `class`.

### CommandEmpty

The `t0CommandEmpty` directive goes on a `div` beside the list. It holds its text only while no command matches, and screen readers read it when it appears. It takes a `class`. In a palette whose height follows its results, `class="motion-fade data-empty:motion-enter"` fades the text in while the box shrinks.

### CommandGroup

The `t0CommandGroup` component groups commands under a heading. A group with no match hides.

| Input     | Type         | Default |
| --------- | ------------ | ------- |
| `heading` | `string`     | -       |
| `class`   | `ClassValue` | -       |

`heading` is text, where upstream's may be any React node.

### CommandItem

The `t0CommandItem` component goes on the `div` of one command. It sets `data-highlighted` while highlighted, and `data-disabled` when it cannot run.

| Input or output | Type                     | Default |
| --------------- | ------------------------ | ------- |
| `value`         | `string`                 | -       |
| `label`         | `string`                 | -       |
| `keywords`      | `string[]`               | -       |
| `disabled`      | `boolean`                | `false` |
| `shortcut`      | `string`                 | -       |
| `page`          | `string`                 | -       |
| `index`         | `number`                 | -       |
| `class`         | `ClassValue`             | -       |
| `(select)`      | `{ event, waitUntil() }` | -       |

Give every item a `value`: `(action)` reports it. `label` is the text the search matches when the content is not plain text, and `keywords` adds words the text does not hold. A `disabled` item stays in the list, and the arrow keys and the pointer skip it. `(select)` runs before the command's `(action)`; call `$event.event.preventDefault()` to skip it.

### CommandHighlight

The `t0CommandHighlight` directive goes on an empty `span`, the first child of a `t0CommandList`. shadcn/ui has no such part.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

It takes its place, its size and its corners from the highlighted command, and its color from the style. For another color, give it a `bg-*` class that the text of the commands reads on.

### CommandShortcut

The `t0CommandShortcut` directive goes on a `span` at the end of an item. Left empty in an item with a `shortcut`, it shows that shortcut's keys for the platform. Text written inside it shows as it is and binds no key. It takes `shortcut`, to show other keys, and a `class`.

### CommandSeparator

The `t0CommandSeparator` directive goes on an empty `div` between groups. It takes a `class`.

### CommandDialog

The `t0CommandDialog` component goes on a `div` and shows the command in a [Dialog](/docs/components/dialog), a third of the way down the viewport. The element stays in the page and its dialog opens in the top layer. It has no trigger part: bind `[open]` and `(openChange)`, open it from a button, and close it from the command's `(action)`. Wrap the `t0Command` in `<ng-container *t0PopupLazy>` to render it the first time the dialog opens.

| Input or output        | Type                          | Default                           |
| ---------------------- | ----------------------------- | --------------------------------- |
| `open`                 | `boolean`                     | -                                 |
| `defaultOpen`          | `boolean`                     | `false`                           |
| `title`                | `string`                      | `"Command Palette"`               |
| `description`          | `string`                      | `"Search for a command to run..."` |
| `showCloseButton`      | `boolean`                     | `false`                           |
| `modal`                | `boolean \| "trap-focus"`     | `true`                            |
| `closeOnOutsidePress`  | `boolean`                     | -                                 |
| `dismissible`          | `boolean`                     | `true`                            |
| `class`                | `ClassValue`                  | -                                 |
| `(openChange)`         | `boolean`                     | -                                 |
| `(beforeOpenChange)`   | `{ value, reason, cancel() }` | -                                 |
| `(openChangeComplete)` | `boolean`                     | -                                 |
| `(dismissAttempt)`     | `{ reason, event }`           | -                                 |

`title` and `description` name the dialog for screen readers and agents and do not show. `class` goes to the dialog's content. It also takes the rest of the [Dialog](/docs/components/dialog#api-reference) root's inputs and outputs.
