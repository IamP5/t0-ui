---
title: Dropdown Menu
description: Displays a menu to the user — such as a set of actions or functions — triggered by a button.
links:
  doc: https://ui-sdk.dev/docs/components/menu
  api: https://ui-sdk.dev/docs/components/menu#api-reference
---

::preview name="dropdown-menu"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/dropdown-menu
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 @lucide/angular class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/highlight @t0/popup
```

::step Copy and paste the following code into your project.

::source name="dropdown-menu" title="components/ui/dropdown-menu/dropdown-menu.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts showLineNumbers
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
```

```angular-html showLineNumbers
<ng-container t0Menu>
  <button t0MenuTrigger variant="outline">Open</button>
  <div t0MenuContent>
    <div t0MenuGroup>
      <div t0MenuGroupLabel>My Account</div>
      <div t0MenuItem value="profile">Profile</div>
      <div t0MenuItem value="billing">Billing</div>
    </div>
    <div t0MenuSeparator></div>
    <div t0MenuGroup>
      <div t0MenuItem value="team">Team</div>
      <div t0MenuItem value="subscription">Subscription</div>
    </div>
  </div>
</ng-container>
```

## Composition

Use the following composition to build a `Menu`:

```text
t0Menu
├── t0MenuTrigger
└── t0MenuContent
    ├── t0MenuHighlight
    ├── t0MenuGroup
    │   ├── t0MenuGroupLabel
    │   ├── t0MenuItem
    │   └── t0MenuItem
    ├── t0MenuSeparator
    ├── t0MenuGroup
    │   ├── t0MenuGroupLabel
    │   ├── t0MenuCheckboxItem
    │   └── t0MenuCheckboxItem
    ├── t0MenuSeparator
    ├── t0MenuRadioGroup
    │   ├── t0MenuGroupLabel
    │   ├── t0MenuRadioItem
    │   └── t0MenuRadioItem
    └── t0MenuSub
        ├── t0MenuSubTrigger
        └── t0MenuSubContent
            ├── t0MenuHighlight
            └── t0MenuGroup
                ├── t0MenuGroupLabel
                ├── t0MenuItem
                └── t0MenuItem
```

The highlight is optional. See [Highlight](#highlight).

## Basic

A basic dropdown menu with labels and separators.

::preview name="dropdown-menu-basic"

## Submenu

Use `t0MenuSub` to nest secondary actions.

::preview name="dropdown-menu-submenu"

## Shortcuts

Set `shortcut` on an item and put an empty `<span t0MenuShortcut>` in it to show the keyboard hint.

::preview name="dropdown-menu-shortcuts"

## Icons

Combine icons with labels for quick scanning.

::preview name="dropdown-menu-icons"

## Checkboxes

Use `t0MenuCheckboxItem` for toggles.

::preview name="dropdown-menu-checkboxes"

## Checkboxes Icons

Add icons to checkbox items.

::preview name="dropdown-menu-checkboxes-icons"

## Radio Group

Use `t0MenuRadioGroup` for exclusive choices.

::preview name="dropdown-menu-radio-group"

## Radio Icons

Show radio options with icons.

::preview name="dropdown-menu-radio-icons"

## Destructive

Use `variant="destructive"` for irreversible actions.

::preview name="dropdown-menu-destructive"

## Avatar

An account switcher dropdown triggered by an avatar.

::preview name="dropdown-menu-avatar"

## Complex

A richer example combining groups, icons, and submenus.

::preview name="dropdown-menu-complex"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="dropdown-menu-rtl" direction="rtl"

## Highlight

Add a `t0MenuHighlight` as the first child of the content. It draws the background of the highlighted row, and glides when you move to another one with the mouse or the keyboard. With reduced motion, or with the motion level at `none`, it does not glide.

::preview name="dropdown-menu-highlight"

A submenu needs one of its own. Without it, the rows of the submenu draw their own background. With `*t0PopupLazy`, write the highlight inside the lazy block, before the rows.

## API Reference

Each part is a directive that puts a ui-sdk menu part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/menu#api-reference) documentation for more information.

### Menu

The `t0Menu` directive holds the trigger and the content. It is shadcn's `DropdownMenu`. Put it on an `ng-container`, since it draws nothing. `(action)` emits the item a reader chose.

| Input or output   | Type                     | Default     |
| ----------------- | ------------------------ | ----------- |
| `open`            | `boolean`                | -           |
| `defaultOpen`     | `boolean`                | `false`     |
| `modal`           | `"pointer" \| boolean`   | `"pointer"` |
| `loop`            | `boolean`                | `true`      |
| `delay`           | `number`                 | `100`       |
| `(openChange)`    | `boolean`                | -           |
| `(action)`        | `MenuActionDetails`      | -           |
| `(checkedChange)` | `MenuCheckedChange`      | -           |
| `(valueChange)`   | `MenuValueChange`        | -           |

`modal="pointer"` lets an outside press close the menu and stops it there. `delay` is the wait in milliseconds before a submenu opens on hover.

### MenuTrigger

The `t0MenuTrigger` directive goes on the `button` that opens the menu. It is shadcn's `DropdownMenuTrigger`, and it takes the inputs of [Button](/docs/components/button) in place of upstream's `render={<Button />}`.

| Input      | Type                                                                                 | Default     |
| ---------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant`  | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`        | `"default"` |
| `size`     | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` |
| `disabled` | `boolean`                                                                            | `false`     |

### MenuContent

The `t0MenuContent` directive goes on the element that holds the items. It is shadcn's `DropdownMenuContent`. It opens as a browser popover, so it needs no portal, and it flips to stay inside the viewport.

| Input         | Type                                     | Default    |
| ------------- | ---------------------------------------- | ---------- |
| `side`        | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` |
| `align`       | `"start" \| "center" \| "end"`           | `"start"`  |
| `sideOffset`  | `number`                                 | `4`        |
| `alignOffset` | `number`                                 | `0`        |
| `keepMounted` | `boolean`                                | `false`    |
| `class`       | `ClassValue`                             | -          |

### MenuGroup

The `t0MenuGroup` directive groups related items. A `t0MenuGroupLabel` inside it names the group.

### MenuGroupLabel

The `t0MenuGroupLabel` directive labels the group or radio group it sits in. It is shadcn's `DropdownMenuLabel`.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `inset` | `boolean`    | `false` |
| `class` | `ClassValue` | -       |

### MenuItem

The `t0MenuItem` directive is one action. It is shadcn's `DropdownMenuItem`. Give each item a `value`. Write a shortcut as `shortcut="mod+b"`: ui-sdk writes the keys for the platform into an empty `<span t0MenuShortcut>` and sets `aria-keyshortcuts`. Add `data-agent-confirm` with a sentence that says what a destructive item does.

| Input or output | Type                         | Default     |
| --------------- | ---------------------------- | ----------- |
| `value`         | `string`                     | -           |
| `variant`       | `"default" \| "destructive"` | `"default"` |
| `inset`         | `boolean`                    | `false`     |
| `disabled`      | `boolean`                    | `false`     |
| `shortcut`      | `string`                     | -           |
| `closeOnSelect` | `boolean`                    | `true`      |
| `(select)`      | `{ event, waitUntil() }`     | -           |

A highlighted destructive item mixes 20% of the foreground color into its text, where shadcn keeps `text-destructive`, so the text reaches 4.5:1 on the highlight.

### MenuCheckboxItem

The `t0MenuCheckboxItem` directive is an item that toggles. It is shadcn's `DropdownMenuCheckboxItem`. Bind `[(checked)]`, or set `defaultChecked`.

| Input or output  | Type      | Default |
| ---------------- | --------- | ------- |
| `value`          | `string`  | -       |
| `checked`        | `boolean` | -       |
| `defaultChecked` | `boolean` | `false` |
| `disabled`       | `boolean` | `false` |
| `inset`          | `boolean` | `false` |
| `(checkedChange)` | `boolean` | -       |

### MenuRadioGroup

The `t0MenuRadioGroup` directive holds radio items, one of which is chosen. It is shadcn's `DropdownMenuRadioGroup`. Bind `[(value)]`, or set `defaultValue`.

| Input or output | Type     | Default |
| --------------- | -------- | ------- |
| `value`         | `string` | -       |
| `defaultValue`  | `string` | -       |
| `(valueChange)` | `string` | -       |

### MenuRadioItem

The `t0MenuRadioItem` directive is one choice of a radio group. It is shadcn's `DropdownMenuRadioItem`.

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `value`    | `string`  | -       |
| `disabled` | `boolean` | `false` |
| `inset`    | `boolean` | `false` |

### MenuSeparator

The `t0MenuSeparator` directive draws a line between groups. It is shadcn's `DropdownMenuSeparator`.

### MenuShortcut

The `t0MenuShortcut` directive goes on an empty `span` inside an item that has a `shortcut`. It is shadcn's `DropdownMenuShortcut`, which takes the keys as its text.

### MenuSub

The `t0MenuSub` directive holds a submenu's trigger and content. It is shadcn's `DropdownMenuSub`. Put it on an `ng-container`.

| Input or output | Type      | Default |
| --------------- | --------- | ------- |
| `open`          | `boolean` | -       |
| `defaultOpen`   | `boolean` | `false` |
| `delay`         | `number`  | `100`   |
| `(openChange)`  | `boolean` | -       |

### MenuSubTrigger

The `t0MenuSubTrigger` directive is the item that opens a submenu. It is shadcn's `DropdownMenuSubTrigger`, and it draws the chevron itself.

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `disabled` | `boolean` | `false` |
| `inset`    | `boolean` | `false` |

### MenuHighlight

The `t0MenuHighlight` directive goes on an empty `span`, the first child of a `t0MenuContent` or a `t0MenuSubContent`. shadcn/ui has no such part.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

It takes its place, its size and its corners from the highlighted row, and its color from the style. It draws the tint of a destructive row, and is faint behind a disabled one.

To change the color, set the two accent variables on the content. The highlight reads the first, and the text, the icons and the shortcuts of the rows read the second:

```angular-html
<div t0MenuContent class="[--accent:var(--primary)] [--accent-foreground:var(--primary-foreground)]">
  <span t0MenuHighlight></span>
  <div t0MenuItem value="profile">Profile</div>
  <div t0MenuItem value="billing">Billing</div>
</div>
```

### MenuSubContent

The `t0MenuSubContent` directive holds the items of a submenu. It is shadcn's `DropdownMenuSubContent`, and it needs no `DropdownMenuPortal` around it. It takes the placement inputs of `t0MenuContent`. Its first item lines up with its trigger, where shadcn sets `alignOffset` -3: bind `alignOffset` for shadcn's placement.
