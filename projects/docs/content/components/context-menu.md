---
title: Context Menu
description: Displays a menu of actions triggered by a right click.
links:
  doc: https://ui-sdk.dev/docs/components/menu
  api: https://ui-sdk.dev/docs/components/menu#api-reference
---

::preview name="context-menu"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/context-menu
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 @lucide/angular clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/highlight @t0/popup
```

::step Copy and paste the following code into your project.

::source name="context-menu" title="components/ui/context-menu/context-menu.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts showLineNumbers
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  MenuContextTrigger,
} from '@/components/ui/context-menu/context-menu';
```

```angular-html showLineNumbers
<ng-container t0ContextMenu>
  <div t0MenuContextTrigger tabindex="0" aria-label="Page">Right click here</div>
  <div t0ContextMenuContent>
    <div t0ContextMenuItem value="profile">Profile</div>
    <div t0ContextMenuItem value="billing">Billing</div>
    <div t0ContextMenuItem value="team">Team</div>
    <div t0ContextMenuItem value="subscription">Subscription</div>
  </div>
</ng-container>
```

## Composition

Use the following composition to build a `ContextMenu`:

```text
t0ContextMenu
├── t0MenuContextTrigger
└── t0ContextMenuContent
    ├── t0ContextMenuHighlight
    ├── t0ContextMenuGroup
    │   ├── t0ContextMenuLabel
    │   ├── t0ContextMenuItem
    │   └── t0ContextMenuItem
    ├── t0ContextMenuSeparator
    ├── t0ContextMenuGroup
    │   ├── t0ContextMenuLabel
    │   ├── t0ContextMenuCheckboxItem
    │   └── t0ContextMenuCheckboxItem
    ├── t0ContextMenuSeparator
    ├── t0ContextMenuGroup
    │   ├── t0ContextMenuLabel
    │   └── t0ContextMenuRadioGroup
    │       ├── t0ContextMenuRadioItem
    │       └── t0ContextMenuRadioItem
    └── t0ContextMenuSub
        ├── t0ContextMenuSubTrigger
        └── t0ContextMenuSubContent
            ├── t0ContextMenuHighlight
            └── t0ContextMenuGroup
                ├── t0ContextMenuItem
                └── t0ContextMenuItem
```

The highlight is optional. See [Highlight](#highlight).

## Basic

A simple context menu with a few actions.

::preview name="context-menu-basic"

## Submenu

Use `t0ContextMenuSub` to nest secondary actions.

::preview name="context-menu-submenu"

## Shortcuts

Set `shortcut` on an item and put an empty `<span t0ContextMenuShortcut>` in it to show the keyboard hint.

::preview name="context-menu-shortcuts"

## Groups

Group related actions and separate them with dividers.

::preview name="context-menu-groups"

## Icons

Combine icons with labels for quick scanning.

::preview name="context-menu-icons"

## Checkboxes

Use `t0ContextMenuCheckboxItem` for toggles.

::preview name="context-menu-checkboxes"

## Radio

Use `t0ContextMenuRadioItem` for exclusive choices.

::preview name="context-menu-radio"

## Destructive

Use `variant="destructive"` to style the menu item as destructive.

::preview name="context-menu-destructive"

## Sides

Control menu placement with the `side` and `align` inputs.

::preview name="context-menu-sides"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="context-menu-rtl" direction="rtl"

Use `side="inline-end"` to place the menu on the logical right side of the pointer.

```angular-html showLineNumbers
<ng-container t0ContextMenu>
  <div t0MenuContextTrigger tabindex="0" aria-label="Page">Right click here</div>
  <div t0ContextMenuContent side="inline-end">
    <div t0ContextMenuItem value="profile">Profile</div>
    <div t0ContextMenuItem value="billing">Billing</div>
    <div t0ContextMenuItem value="team">Team</div>
    <div t0ContextMenuItem value="subscription">Subscription</div>
  </div>
</ng-container>
```

## Highlight

Add a `t0ContextMenuHighlight` as the first child of the content. It draws the background of the highlighted row, and glides when you move to another one with the mouse or the keyboard. With reduced motion, or with the motion level at `none`, it does not glide.

::preview name="context-menu-highlight"

A submenu needs one of its own. Without it, the rows of the submenu draw their own background. With `*t0PopupLazy`, write the highlight inside the lazy block, before the rows.

## API Reference

Each part is a directive that puts a ui-sdk menu part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/menu#api-reference) documentation for more information.

### ContextMenu

The `t0ContextMenu` directive holds the area and the content. Put it on an `ng-container`, since it draws nothing. `(action)` emits the item a reader chose.

| Input or output   | Type                   | Default     |
| ----------------- | ---------------------- | ----------- |
| `open`            | `boolean`              | -           |
| `defaultOpen`     | `boolean`              | `false`     |
| `modal`           | `"pointer" \| boolean` | `"pointer"` |
| `loop`            | `boolean`              | `true`      |
| `delay`           | `number`               | `100`       |
| `(openChange)`    | `boolean`              | -           |
| `(action)`        | `MenuActionDetails`    | -           |
| `(checkedChange)` | `MenuCheckedChange`    | -           |
| `(valueChange)`   | `MenuValueChange`      | -           |

`modal="pointer"` lets an outside press close the menu and stops it there. `delay` is the wait in milliseconds before a submenu opens on hover.

### MenuContextTrigger

The `t0MenuContextTrigger` directive goes on the area the menu belongs to. It is shadcn's `ContextMenuTrigger`, and it keeps the name of the ui-sdk part it wraps. The menu opens at a right click, at a long press, and at Shift+F10 or the menu key while focus is in the area, so give the area `tabindex="0"` unless it holds a control that takes focus. The area has no role, so give it an `aria-label`: an agent finds the menu by that name. `disabled` leaves the browser's own menu in place.

| Input      | Type         | Default |
| ---------- | ------------ | ------- |
| `disabled` | `boolean`    | `false` |
| `class`    | `ClassValue` | -       |

### ContextMenuContent

The `t0ContextMenuContent` directive goes on the element that holds the items. It opens as a browser popover, so it needs no portal, and it flips to stay inside the viewport. Add `aria-label` to name the open menu for a screen reader.

| Input         | Type                                                                                             | Default    |
| ------------- | ------------------------------------------------------------------------------------------------ | ---------- |
| `side`        | `"top" \| "bottom" \| "left" \| "right" \| "start" \| "end" \| "inline-start" \| "inline-end"` | `"bottom"` |
| `align`       | `"start" \| "center" \| "end"`                                                                   | `"start"`  |
| `sideOffset`  | `number`                                                                                         | -          |
| `alignOffset` | `number`                                                                                         | `0`        |
| `keepMounted` | `boolean`                                                                                        | `false`    |
| `class`       | `ClassValue`                                                                                     | -          |

The menu opens below the pointer, lined up with its start, where shadcn sets `side="end"`, `align="start"`, `sideOffset` 0 and `alignOffset` 4. Bind those inputs for shadcn's placement.

### ContextMenuGroup

The `t0ContextMenuGroup` directive groups related items. A `t0ContextMenuLabel` inside it names the group.

### ContextMenuLabel

The `t0ContextMenuLabel` directive labels the group or radio group it sits in.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `inset` | `boolean`    | `false` |
| `class` | `ClassValue` | -       |

### ContextMenuItem

The `t0ContextMenuItem` directive is one action. Give each item a `value`. Write a shortcut as `shortcut="mod+r"`: ui-sdk writes the keys for the platform into an empty `<span t0ContextMenuShortcut>` and sets `aria-keyshortcuts`. Add `data-agent-confirm` with a sentence that says what a destructive item does.

| Input or output | Type                         | Default     |
| --------------- | ---------------------------- | ----------- |
| `value`         | `string`                     | -           |
| `variant`       | `"default" \| "destructive"` | `"default"` |
| `inset`         | `boolean`                    | `false`     |
| `disabled`      | `boolean`                    | `false`     |
| `shortcut`      | `string`                     | -           |
| `closeOnSelect` | `boolean`                    | `true`      |
| `class`         | `ClassValue`                 | -           |
| `(select)`      | `{ event, waitUntil() }`     | -           |

A highlighted destructive item mixes 20% of the foreground color into its text, where shadcn keeps `text-destructive`, so the text reaches 4.5:1 on the highlight.

### ContextMenuCheckboxItem

The `t0ContextMenuCheckboxItem` directive is an item that toggles. Bind `[(checked)]`, or set `defaultChecked`.

| Input or output   | Type      | Default |
| ----------------- | --------- | ------- |
| `value`           | `string`  | -       |
| `checked`         | `boolean` | -       |
| `defaultChecked`  | `boolean` | `false` |
| `disabled`        | `boolean` | `false` |
| `inset`           | `boolean` | `false` |
| `(checkedChange)` | `boolean` | -       |

### ContextMenuRadioGroup

The `t0ContextMenuRadioGroup` directive holds radio items, one of which is chosen. Bind `[(value)]`, or set `defaultValue`.

| Input or output | Type     | Default |
| --------------- | -------- | ------- |
| `value`         | `string` | -       |
| `defaultValue`  | `string` | -       |
| `(valueChange)` | `string` | -       |

### ContextMenuRadioItem

The `t0ContextMenuRadioItem` directive is one choice of a radio group.

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `value`    | `string`  | -       |
| `disabled` | `boolean` | `false` |
| `inset`    | `boolean` | `false` |

### ContextMenuSeparator

The `t0ContextMenuSeparator` directive draws a line between groups.

### ContextMenuShortcut

The `t0ContextMenuShortcut` directive goes on an empty `span` inside an item that has a `shortcut`. shadcn's `ContextMenuShortcut` takes the keys as its text.

### ContextMenuSub

The `t0ContextMenuSub` directive holds a submenu's trigger and content. Put it on an `ng-container`.

| Input or output | Type      | Default |
| --------------- | --------- | ------- |
| `open`          | `boolean` | -       |
| `defaultOpen`   | `boolean` | `false` |
| `delay`         | `number`  | `100`   |
| `(openChange)`  | `boolean` | -       |

### ContextMenuSubTrigger

The `t0ContextMenuSubTrigger` directive is the item that opens a submenu. It draws the chevron itself.

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `disabled` | `boolean` | `false` |
| `inset`    | `boolean` | `false` |

### ContextMenuHighlight

The `t0ContextMenuHighlight` directive goes on an empty `span`, the first child of a `t0ContextMenuContent` or a `t0ContextMenuSubContent`. shadcn/ui has no such part.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

It takes its place, its size and its corners from the highlighted row, and its color from the style. It draws the tint of a destructive row, and is faint behind a disabled one.

To change the color, set the two accent variables on the content. The highlight reads the first, and the text, the icons and the shortcuts of the rows read the second:

```angular-html
<div t0ContextMenuContent class="[--accent:var(--primary)] [--accent-foreground:var(--primary-foreground)]">
  <span t0ContextMenuHighlight></span>
  <div t0ContextMenuItem value="profile">Profile</div>
  <div t0ContextMenuItem value="billing">Billing</div>
</div>
```

### ContextMenuSubContent

The `t0ContextMenuSubContent` directive holds the items of a submenu, and it needs no portal around it. It takes the placement inputs of `t0ContextMenuContent`. It opens to the side, mirrored in right-to-left layouts, with its first item in line with its trigger, where shadcn sets `alignOffset` -3: bind `alignOffset` for shadcn's placement.
