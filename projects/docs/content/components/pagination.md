---
title: Pagination
description: Pagination with page navigation, next and previous links.
---

::preview name="pagination"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/pagination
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
npx shadcn@4.24.1 add @t0/button @t0/highlight
```

::step Copy and paste the following code into your project.

::source name="pagination" title="components/ui/pagination/pagination.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationIndicator,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination/pagination';
```

```angular-html
<nav t0Pagination>
  <ul t0PaginationContent>
    <li t0PaginationItem>
      <a t0PaginationPrevious href="#"></a>
    </li>
    <li t0PaginationItem>
      <a t0PaginationLink href="#">1</a>
    </li>
    <li t0PaginationItem>
      <a t0PaginationLink href="#" isActive>2</a>
    </li>
    <li t0PaginationItem>
      <a t0PaginationLink href="#">3</a>
    </li>
    <li t0PaginationItem>
      <span t0PaginationEllipsis></span>
    </li>
    <li t0PaginationItem>
      <a t0PaginationNext href="#"></a>
    </li>
  </ul>
</nav>
```

## Composition

Use the following composition to build a pagination:

```text
t0Pagination
├── t0PaginationIndicator
└── t0PaginationContent
    ├── t0PaginationItem
    │   └── t0PaginationPrevious
    ├── t0PaginationItem
    │   └── t0PaginationLink
    ├── t0PaginationItem
    │   └── t0PaginationEllipsis
    └── t0PaginationItem
        └── t0PaginationNext
```

Each part is a directive on an element you write: `nav`, `ul`, `li`, `a` and `span`. The parts keep no page state, so render the links from your own page number or from the router. The indicator is optional. See [Indicator](#indicator).

## Simple

A simple pagination with only page numbers.

::preview name="pagination-simple"

## Icons Only

Use just the previous and next buttons without page numbers. This is useful for data tables with a rows per page selector.

::preview name="pagination-icons-only"

## Angular Router

`t0PaginationLink`, `t0PaginationPrevious` and `t0PaginationNext` go on an `<a>` element, so the router's `routerLink` goes on the same element. No change to `pagination.ts` is needed.

```angular-html showLineNumbers
<li t0PaginationItem>
  <a
    t0PaginationLink
    routerLink="."
    [queryParams]="{ page: 2 }"
    routerLinkActive
    #active="routerLinkActive"
    [isActive]="active.isActive"
  >
    2
  </a>
</li>
```

Import `RouterLink` and `RouterLinkActive` from `@angular/router` in the component that renders the links.

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="pagination-rtl" direction="rtl"

## Indicator

Add a `t0PaginationIndicator` as a child of the `nav`, before the list. It draws the border and the background of the current page, and glides when another page becomes the current one. With reduced motion, or with the motion level at `none`, it does not glide.

::preview name="pagination-indicator"

The links have to stay on the page while the page number changes, as they do with a signal or with the router. After a full page load there is nothing to glide from.

## API Reference

### Pagination

The `t0Pagination` directive goes on a `nav` element. It is named "pagination". Give each `nav` its own `aria-label` when a page has two of them.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### PaginationContent

The `t0PaginationContent` directive goes on the `ul` element that holds the items.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### PaginationItem

The `t0PaginationItem` directive goes on the `li` element around each link, step or ellipsis.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### PaginationLink

The `t0PaginationLink` directive goes on an `a` element and links to one page. `isActive` marks the current page with `aria-current="page"` and draws it with the outline look. The link is a ui-sdk button, so an agent can find and follow it, and it carries `data-slot="button"`.

| Input or output         | Type                                                                                 | Default  |
| ----------------------- | ------------------------------------------------------------------------------------ | -------- |
| `isActive`              | `boolean`                                                                            | `false`  |
| `size`                  | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"icon"` |
| `disabled`              | `boolean`                                                                            | `false`  |
| `focusableWhenDisabled` | `boolean`                                                                            | `false`  |
| `class`                 | `ClassValue`                                                                         | -        |
| `(action)`              | `Action`                                                                             | -        |

### PaginationPrevious and PaginationNext

The `t0PaginationPrevious` and `t0PaginationNext` components go on an `a` element. Leave the element empty: each draws its chevron and its `text`, which shows from the `sm` breakpoint up. They are named "Go to previous page" and "Go to next page". They take the inputs and output of `t0PaginationLink`, with another default for `size`, plus `text`.

| Input  | Type                               | Default                  |
| ------ | ---------------------------------- | ------------------------ |
| `text` | `string`                           | `"Previous"` or `"Next"` |
| `size` | the same as on `t0PaginationLink` | `"default"`              |

### PaginationEllipsis

The `t0PaginationEllipsis` component goes on a `span` element. It draws three dots and is hidden from assistive technology.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### PaginationIndicator

The `t0PaginationIndicator` directive goes on an empty `span`, a child of the `nav`. It is behind the `t0PaginationLink` with `isActive`, and never behind a step. It takes its size and its corners from the link, and is hidden from assistive technology. shadcn/ui has no such part.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

```angular-html
<nav t0Pagination>
  <span t0PaginationIndicator></span>
  <ul t0PaginationContent></ul>
</nav>
```

## Changelog

### RTL Support

The t0-ui steps have taken a `text` input since their first version, so there is nothing to upgrade. Pass the words of your language to it:

```angular-html
<a t0PaginationPrevious href="#" text="السابق"></a>
<a t0PaginationNext href="#" text="التالي"></a>
```
