---
title: Navigation Menu
description: A collection of links for navigating websites.
links:
  doc: https://ui-sdk.dev/docs/components/navigation-menu
  api: https://ui-sdk.dev/docs/components/navigation-menu#api-reference
---

::preview name="navigation-menu" previewClass="h-96"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/navigation-menu
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.24 @ui-sdk/core@0.1.0-beta.24 @lucide/angular class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/popup
```

::step Copy and paste the following code into your project.

::source name="navigation-menu" title="components/ui/navigation-menu/navigation-menu.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu/navigation-menu';
```

```angular-html
<nav t0NavigationMenu aria-label="Main">
  <ul t0NavigationMenuList>
    <li t0NavigationMenuItem>
      <button t0NavigationMenuTrigger>Item One</button>
      <div t0NavigationMenuContent>
        <a t0NavigationMenuLink href="/docs">Link</a>
      </div>
    </li>
  </ul>
</nav>
```

## Composition

Use the following composition to build a `NavigationMenu`:

```text
t0NavigationMenu
├── t0NavigationMenuList
│   ├── t0NavigationMenuItem
│   │   ├── t0NavigationMenuTrigger
│   │   └── t0NavigationMenuContent
│   │       ├── t0NavigationMenuLink
│   │       └── t0NavigationMenuLink
│   └── t0NavigationMenuItem
│       └── t0NavigationMenuLink
└── t0NavigationMenuIndicator
```

`t0NavigationMenu` renders the one `t0NavigationMenuViewport` that every content opens in, after your list, so you do not write it yourself.

## Link Component

Put `t0NavigationMenuLink` on your router's link, such as Angular's `routerLink`, in place of upstream's `render` prop. Bind `[class]` to `navigationMenuTriggerStyle()` to give a top-level link the look of a trigger.

```angular-ts showLineNumbers
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  NavigationMenuItem,
  NavigationMenuLink,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu/navigation-menu';

@Component({
  selector: 'app-navigation-menu-demo',
  imports: [NavigationMenuItem, NavigationMenuLink, RouterLink],
  template: `
    <li t0NavigationMenuItem>
      <a t0NavigationMenuLink routerLink="/docs" [class]="triggerStyle">Documentation</a>
    </li>
  `,
})
export class NavigationMenuDemo {
  protected readonly triggerStyle = navigationMenuTriggerStyle();
}
```

The router calls `preventDefault()` on the click, and the menu still closes after the route changes.

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="navigation-menu-rtl" direction="rtl" previewClass="h-96"

## API Reference

Each part is a directive or component that puts a ui-sdk navigation menu part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/navigation-menu#api-reference) documentation for more information.

### NavigationMenu

The `t0NavigationMenu` component goes on a `nav` element. Give it an `aria-label`: a screen reader and an agent find the menu by that name. It renders the viewport after your list. Resting the pointer on a trigger opens its panel after 50 milliseconds, and the panel closes 50 milliseconds after the pointer leaves the trigger and the panel. The viewport sits 4 pixels from the trigger, where upstream sets 8: bind `[sideOffset]="8"` for upstream's gap.

| Input or output        | Type                                  | Default        |
| ---------------------- | ------------------------------------- | -------------- |
| `value`                | `string \| null`                      | -              |
| `defaultValue`         | `string \| null`                      | -              |
| `delay`                | `number`                              | `50`           |
| `closeDelay`           | `number`                              | `50`           |
| `openOnHover`          | `boolean`                             | `true`         |
| `closeOnSelect`        | `boolean`                             | `true`         |
| `orientation`          | `"horizontal" \| "vertical"`          | `"horizontal"` |
| `align`                | `"start" \| "center" \| "end"`        | `"start"`      |
| `sideOffset`           | `number`                              | `4`            |
| `controller`           | `NavigationMenuController`            | -              |
| `container`            | `Element \| DocumentFragment \| null` | -              |
| `(valueChange)`        | `string \| null`                      | -              |
| `(beforeValueChange)`  | `{ value, reason, cancel() }`         | -              |
| `(openChangeComplete)` | `boolean`                             | -              |

### NavigationMenuList

The `t0NavigationMenuList` directive goes on the `ul` that holds the top-level items. Left and Right move between its items, and Home and End go to the first and last.

### NavigationMenuItem

The `t0NavigationMenuItem` directive goes on each `li` of the list. It holds a trigger and its content, or one link.

| Input   | Type     | Default   |
| ------- | -------- | --------- |
| `value` | `string` | generated |

### NavigationMenuTrigger

The `t0NavigationMenuTrigger` component goes on a `button` and draws its own chevron, which turns while the panel is open. Enter or Space opens the panel and leaves focus on the trigger, and Down opens it and moves into it.

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `disabled` | `boolean` | `false` |

### NavigationMenuContent

The `t0NavigationMenuContent` directive goes on the element that holds a panel's links. It opens in the viewport, at its corner, and the viewport takes the size of the open content: give the list inside a width, such as `w-96`. Escape closes it and returns focus to its trigger.

| Input              | Type                                  | Default |
| ------------------ | ------------------------------------- | ------- |
| `keepMounted`      | `boolean`                             | `false` |
| `hiddenUntilFound` | `boolean`                             | `false` |
| `class`            | `ClassValue`                          | -       |

### NavigationMenuLink

The `t0NavigationMenuLink` directive goes on an `a` element with an `href` or a `routerLink`. Pressing it closes the menu. `current` marks the link of the current page with `aria-current="page"` and `data-current`, in place of upstream's `data-active`.

| Input           | Type         | Default |
| --------------- | ------------ | ------- |
| `current`       | `boolean`    | `false` |
| `closeOnSelect` | `boolean`    | -       |
| `class`         | `ClassValue` | -       |

### NavigationMenuIndicator

The `t0NavigationMenuIndicator` component goes after the list, inside `t0NavigationMenu`. It sits under the open trigger, or under the `current` link while every panel is closed.

| Input         | Type      | Default |
| ------------- | --------- | ------- |
| `followHover` | `boolean` | `false` |
