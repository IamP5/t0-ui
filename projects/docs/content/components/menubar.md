---
title: Menubar
description: A visually persistent menu common in desktop applications that provides quick access to a consistent set of commands.
links:
  doc: https://ui-sdk.dev/docs/components/menubar
  api: https://ui-sdk.dev/docs/components/menubar#api-reference
---

::preview name="menubar"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/menubar
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/highlight @t0/popup
```

::step Copy and paste the following code into your project.

::source name="menubar" title="components/ui/menubar/menubar.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts showLineNumbers
import {
  Menubar,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from '@/components/ui/menubar/menubar';
```

```angular-html showLineNumbers
<div t0Menubar aria-label="Browser">
  <ng-container t0MenubarMenu>
    <button t0MenubarTrigger>File</button>
    <div t0MenubarContent>
      <div t0MenubarGroup>
        <div t0MenubarItem value="new-tab" shortcut="mod+t">
          New Tab <span t0MenubarShortcut></span>
        </div>
        <div t0MenubarItem value="new-window">New Window</div>
      </div>
      <div t0MenubarSeparator></div>
      <div t0MenubarGroup>
        <div t0MenubarItem value="share">Share</div>
        <div t0MenubarItem value="print">Print</div>
      </div>
    </div>
  </ng-container>
</div>
```

## Composition

Use the following composition to build a `Menubar`:

```text
t0Menubar
├── t0MenubarHighlight
├── t0MenubarMenu
│   ├── t0MenubarTrigger
│   └── t0MenubarContent
│       ├── t0MenubarContentHighlight
│       ├── t0MenubarGroup
│       │   ├── t0MenubarLabel
│       │   ├── t0MenubarItem
│       │   └── t0MenubarItem
│       ├── t0MenubarSeparator
│       ├── t0MenubarGroup
│       │   ├── t0MenubarLabel
│       │   ├── t0MenubarCheckboxItem
│       │   └── t0MenubarCheckboxItem
│       ├── t0MenubarSeparator
│       ├── t0MenubarRadioGroup
│       │   ├── t0MenubarLabel
│       │   ├── t0MenubarRadioItem
│       │   └── t0MenubarRadioItem
│       └── t0MenubarSub
│           ├── t0MenubarSubTrigger
│           └── t0MenubarSubContent
│               ├── t0MenubarContentHighlight
│               └── t0MenubarGroup
│                   ├── t0MenubarLabel
│                   ├── t0MenubarItem
│                   └── t0MenubarItem
└── t0MenubarMenu
    ├── t0MenubarTrigger
    └── t0MenubarContent
        ├── t0MenubarContentHighlight
        └── t0MenubarGroup
            ├── t0MenubarLabel
            ├── t0MenubarItem
            └── t0MenubarItem
```

The highlights are optional. See [Highlight](#highlight).

## Checkbox

Use `t0MenubarCheckboxItem` for toggleable options.

::preview name="menubar-checkbox"

## Radio

Use `t0MenubarRadioGroup` and `t0MenubarRadioItem` for single-select options.

::preview name="menubar-radio"

## Submenu

Use `t0MenubarSub`, `t0MenubarSubTrigger`, and `t0MenubarSubContent` for nested menus.

::preview name="menubar-submenu"

## With Icons

::preview name="menubar-icons"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="menubar-rtl" direction="rtl"

## Highlight

A menubar takes two kinds of highlight, and each works without the other. Add a `t0MenubarHighlight` as the first child of the bar. It draws the background of the trigger under the mouse or with keyboard focus, and follows the open menu when you move to the next one. Add a `t0MenubarContentHighlight` as the first child of a menu's content. It draws the background of the highlighted row. Both glide from one place to the next. With reduced motion, or with the motion level at `none`, they do not glide.

::preview name="menubar-highlight"

Each menu and each submenu needs a `t0MenubarContentHighlight` of its own. Without it, the rows of that menu draw their own background. With `*t0PopupLazy`, write the highlight inside the lazy block, before the rows.

## API Reference

Each part is a directive that puts a ui-sdk menubar or menu part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/menubar#api-reference) documentation for more information.

### Menubar

The `t0Menubar` directive goes on the bar that holds the menus. Give it an `aria-label`, since the bar has no text of its own. The bar is one tab stop: the arrow keys move between its triggers, and between its menus while one is open.

| Input         | Type                           | Default        |
| ------------- | ------------------------------ | -------------- |
| `orientation` | `"horizontal" \| "vertical"`   | `"horizontal"` |
| `loop`        | `boolean`                      | `true`         |
| `disabled`    | `boolean`                      | `false`        |
| `modal`       | `"pointer" \| boolean`         | `"pointer"`    |
| `class`       | `ClassValue`                   | -              |

`modal` is the setting of every menu in the bar that does not set its own. `"pointer"` lets an outside press close the open menu and stops it there. A vertical bar opens its menus to the side; add the layout classes for it, such as `h-auto flex-col items-stretch`.

The `t0MenubarHighlight` directive goes on an empty `span`, the first child of the bar. shadcn/ui has no such part. Its one input is `class`.

It takes its place, its size and its corners from a trigger, and its color from the style. While a menu is open it stays behind the trigger of that menu. While none is open it is behind the trigger the mouse or the keyboard reached last, and fades out when the mouse has left the bar and no trigger has keyboard focus. It works in a vertical bar too.

It also shows which trigger has keyboard focus. Without it, a trigger looks the same with and without focus until its menu opens, as in shadcn/ui.

To change the color, give it a class, such as `class="bg-accent"`.

### MenubarMenu

The `t0MenubarMenu` directive holds one trigger and its content. It is shadcn's `MenubarMenu`. Put it on an `ng-container`, since it draws nothing. `(action)` emits the item a reader chose.

| Input or output   | Type                   | Default |
| ----------------- | ---------------------- | ------- |
| `open`            | `boolean`              | -       |
| `defaultOpen`     | `boolean`              | `false` |
| `delay`           | `number`               | `100`   |
| `(openChange)`    | `boolean`              | -       |
| `(action)`        | `MenuActionDetails`    | -       |
| `(checkedChange)` | `MenuCheckedChange`    | -       |
| `(valueChange)`   | `MenuValueChange`      | -       |

`delay` is the wait in milliseconds before a submenu opens on hover.

### MenubarTrigger

The `t0MenubarTrigger` directive goes on the `button` that opens a menu. Its text names the menu, so give every menu on a page its own name.

| Input      | Type         | Default |
| ---------- | ------------ | ------- |
| `disabled` | `boolean`    | `false` |
| `class`    | `ClassValue` | -       |

### MenubarContent

The `t0MenubarContent` directive goes on the element that holds a menu's items. It opens as a browser popover, so it needs no portal, and it flips to stay inside the viewport.

| Input         | Type                                     | Default    |
| ------------- | ---------------------------------------- | ---------- |
| `side`        | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` |
| `align`       | `"start" \| "center" \| "end"`           | `"start"`  |
| `sideOffset`  | `number`                                 | `4`        |
| `alignOffset` | `number`                                 | `0`        |
| `keepMounted` | `boolean`                                | `false`    |
| `class`       | `ClassValue`                             | -          |

shadcn's `MenubarContent` sets `alignOffset` -4 and `sideOffset` 8. The part keeps ui-sdk's placement: bind `alignOffset="-4"` and `sideOffset="8"` for shadcn's.

The `t0MenubarContentHighlight` directive goes on an empty `span`, the first child of a `t0MenubarContent` or a `t0MenubarSubContent`. shadcn/ui has no such part. Its one input is `class`.

It takes its place, its size and its corners from the highlighted row, and its color from the style. It draws the tint of a destructive row, and is faint behind a disabled one.

To change the color, set the two accent variables on the content. The highlight reads the first, and the text, the icons and the shortcuts of the rows read the second:

```angular-html
<div t0MenubarContent class="[--accent:var(--primary)] [--accent-foreground:var(--primary-foreground)]">
  <span t0MenubarContentHighlight></span>
  <div t0MenubarItem value="new-tab">New Tab</div>
  <div t0MenubarItem value="new-window">New Window</div>
</div>
```

### MenubarGroup

The `t0MenubarGroup` directive groups related items. A `t0MenubarLabel` inside it names the group.

### MenubarLabel

The `t0MenubarLabel` directive labels the group or radio group it sits in.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `inset` | `boolean`    | `false` |
| `class` | `ClassValue` | -       |

### MenubarItem

The `t0MenubarItem` directive is one action. Give each item a `value`. Write a shortcut as `shortcut="mod+t"`: ui-sdk writes the keys for the platform into an empty `<span t0MenubarShortcut>` and sets `aria-keyshortcuts`. Add `data-agent-confirm` with a sentence that says what a destructive item does.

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

### MenubarCheckboxItem

The `t0MenubarCheckboxItem` directive is an item that toggles. Bind `[(checked)]`, or set `defaultChecked`.

| Input or output   | Type      | Default |
| ----------------- | --------- | ------- |
| `value`           | `string`  | -       |
| `checked`         | `boolean` | -       |
| `defaultChecked`  | `boolean` | `false` |
| `disabled`        | `boolean` | `false` |
| `inset`           | `boolean` | `false` |
| `(checkedChange)` | `boolean` | -       |

### MenubarRadioGroup

The `t0MenubarRadioGroup` directive holds radio items, one of which is chosen. Bind `[(value)]`, or set `defaultValue`.

| Input or output | Type     | Default |
| --------------- | -------- | ------- |
| `value`         | `string` | -       |
| `defaultValue`  | `string` | -       |
| `(valueChange)` | `string` | -       |

### MenubarRadioItem

The `t0MenubarRadioItem` directive is one choice of a radio group.

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `value`    | `string`  | -       |
| `disabled` | `boolean` | `false` |
| `inset`    | `boolean` | `false` |

### MenubarSeparator

The `t0MenubarSeparator` directive draws a line between groups.

### MenubarShortcut

The `t0MenubarShortcut` directive goes on an empty `span` inside an item that has a `shortcut`. shadcn's `MenubarShortcut` takes the keys as its text.

### MenubarSub

The `t0MenubarSub` directive holds a submenu's trigger and content. Put it on an `ng-container`.

| Input or output | Type      | Default |
| --------------- | --------- | ------- |
| `open`          | `boolean` | -       |
| `defaultOpen`   | `boolean` | `false` |
| `delay`         | `number`  | `100`   |
| `(openChange)`  | `boolean` | -       |

### MenubarSubTrigger

The `t0MenubarSubTrigger` directive is the item that opens a submenu. It draws the chevron itself.

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `disabled` | `boolean` | `false` |
| `inset`    | `boolean` | `false` |

### MenubarSubContent

The `t0MenubarSubContent` directive holds the items of a submenu, and it needs no portal around it. It takes the placement inputs of `t0MenubarContent`. Its first item lines up with its trigger, where shadcn sets `alignOffset` -3: bind `alignOffset` for shadcn's placement.
