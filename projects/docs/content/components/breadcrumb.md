---
title: Breadcrumb
description: Displays the path to the current resource using a hierarchy of links.
---

::preview name="breadcrumb" previewClass="p-2"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/breadcrumb
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="breadcrumb" title="components/ui/breadcrumb/breadcrumb.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
```

```angular-html
<nav t0Breadcrumb>
  <ol t0BreadcrumbList>
    <li t0BreadcrumbItem>
      <a t0BreadcrumbLink href="/">Home</a>
    </li>
    <li t0BreadcrumbSeparator></li>
    <li t0BreadcrumbItem>
      <a t0BreadcrumbLink href="/components">Components</a>
    </li>
    <li t0BreadcrumbSeparator></li>
    <li t0BreadcrumbItem>
      <span t0BreadcrumbPage>Breadcrumb</span>
    </li>
  </ol>
</nav>
```

## Composition

Use the following composition to build a `Breadcrumb`:

```text
nav t0Breadcrumb
└── ol t0BreadcrumbList
    ├── li t0BreadcrumbItem
    │   └── a t0BreadcrumbLink
    ├── li t0BreadcrumbSeparator
    ├── li t0BreadcrumbItem
    │   └── a t0BreadcrumbLink
    ├── li t0BreadcrumbSeparator
    └── li t0BreadcrumbItem
        └── span t0BreadcrumbPage
```

## Basic

A basic breadcrumb with a home link and a components link.

::preview name="breadcrumb-basic"

## Custom separator

Put your own icon or text inside `<li t0BreadcrumbSeparator>` to replace the chevron it draws when it is empty.

::preview name="breadcrumb-separator"

## Dropdown

You can compose `<li t0BreadcrumbItem>` with a `t0Menu` to create a dropdown in the breadcrumb. A `t0MenuTrigger` with no `variant` takes no button styles, so it reads as text in the path.

::preview name="breadcrumb-dropdown"

## Collapsed

We provide a `<span t0BreadcrumbEllipsis>` component to show a collapsed state when the breadcrumb is too long. It only draws the dots. To open the hidden steps, put it in a `t0MenuTrigger` next to `sr-only` text that names the button, as the demo at the top of this page does.

::preview name="breadcrumb-ellipsis" previewClass="p-2"

## Link component

`t0BreadcrumbLink` goes on the `<a>` element itself, so a link directive from your router goes on the same element. With the Angular router, add `routerLink` in place of `href`.

```angular-html
<a t0BreadcrumbLink routerLink="/docs/components">Components</a>
```

::preview name="breadcrumb-link"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="breadcrumb-rtl" direction="rtl" previewClass="p-2"

## Changing path

When the path changes while the breadcrumb stays on the page, a new step can slide in and an old one fade out. `presenceList` holds a step that left the path until its exit is over. Add it with the CLI:

```bash
npx shadcn@4.24.1 add @t0/presence
```

::preview name="breadcrumb-path" previewClass="p-6"

Put `t0Presence` and the same classes on the item and on the separator in front of it, so the two move together. `(exited)` goes on the item alone. `[presenceEnter]="row.added"` keeps the steps still that the page opens with.

A step that becomes the current page is no link any more, so it cannot keep the focus of the press. Move focus to the content that the new path shows, once it is on the page, as the demo does. In an app with a router, read the path from the URL and put `routerLink` on each link.

## API Reference

### Breadcrumb

The `t0Breadcrumb` directive goes on a `nav` element and is the root of the breadcrumb. It sets `aria-label="breadcrumb"`. A page with two breadcrumbs gives each `nav` its own `aria-label`.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### BreadcrumbList

The `t0BreadcrumbList` directive goes on an `ol` element and lays out the ordered list of breadcrumb items.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### BreadcrumbItem

The `t0BreadcrumbItem` directive goes on an `li` element and wraps one step of the path.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### BreadcrumbLink

The `t0BreadcrumbLink` directive goes on an `a` element and displays a clickable link in the breadcrumb. It is a ui-sdk button, so it carries `data-slot="button"` and takes the inputs and output of one.

| Input or output         | Type      | Default |
| ----------------------- | --------- | ------- |
| `class`                 | `string`  | -       |
| `disabled`              | `boolean` | `false` |
| `focusableWhenDisabled` | `boolean` | `false` |
| `(action)`              | `Action`  | -       |

### BreadcrumbPage

The `t0BreadcrumbPage` directive goes on a `span` element and displays the current page. It is a disabled link, with `role="link"`, `aria-disabled="true"` and `aria-current="page"`.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### BreadcrumbSeparator

The `t0BreadcrumbSeparator` component goes on an `li` element and displays a separator between two items. Empty, it draws a chevron that mirrors in right to left. Its content replaces the chevron. It is hidden from assistive technology.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### BreadcrumbEllipsis

The `t0BreadcrumbEllipsis` component goes on a `span` element and displays an ellipsis for collapsed breadcrumb items. It is hidden from assistive technology.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |
