---
title: Item
description: A versatile component for displaying content with media, title, description, and actions.
---

::preview name="item"

The `t0Item` directive is a straightforward flex container that can house nearly any type of content. Use it to display a title, description, and actions. Group it with `t0ItemGroup` to create a list of items.

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/item
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="item" title="components/ui/item/item.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@/components/ui/item/item';
```

```angular-html
<div t0Item>
  <div t0ItemMedia variant="icon">
    <svg lucideInbox />
  </div>
  <div t0ItemContent>
    <div t0ItemTitle>Title</div>
    <p t0ItemDescription>Description</p>
  </div>
  <div t0ItemActions>
    <button t0Button>Action</button>
  </div>
</div>
```

## Composition

Use the following composition to build an item:

```text
t0ItemGroup
└── t0Item
    ├── t0ItemHeader
    ├── t0ItemMedia
    ├── t0ItemContent
    │   ├── t0ItemTitle
    │   └── t0ItemDescription
    ├── t0ItemActions
    └── t0ItemFooter
```

## Item vs Field

Use `t0Field` if you need to display a form input such as a checkbox, input, radio, or select.

If you only need to display content such as a title, description, and actions, use `t0Item`.

## Variant

Use the `variant` input to change the visual style of the item.

::preview name="item-variant" previewClass="h-96"

## Size

Use the `size` input to change the size of the item. Available sizes are `default`, `sm`, and `xs`.

::preview name="item-size" previewClass="h-96"

## Icon

Use `t0ItemMedia` with `variant="icon"` to display an icon.

::preview name="item-icon"

## Avatar

You can put an avatar in a `t0ItemMedia` with no `variant`. The media draws no surface of its own, so size the avatar with a class such as `size-10`.

::preview name="item-avatar"

## Image

Use `t0ItemMedia` with `variant="image"` to display an image. It sizes and crops the `<img>` to the size of the item.

::preview name="item-image"

## Group

Use `t0ItemGroup` to group related items together. The group has `role="list"`, so write `role="listitem"` on each item in it.

::preview name="item-group" previewClass="h-[500px]"

## Header

Use `t0ItemHeader` to add a header above the item content.

::preview name="item-header" previewClass="h-96"

## Link

Put `t0ItemLink` on an `<a>` element to render the item as a link. The hover and focus states apply to the anchor element. A linked item is a ui-sdk button, so it carries `data-slot="button"`, and only a linked item changes color under the pointer. Put no button inside a linked item: HTML allows no control inside a link.

::preview name="item-link"

```angular-html showLineNumbers
<a t0ItemLink href="/dashboard">
  <div t0ItemMedia variant="icon">
    <svg lucideHouse />
  </div>
  <div t0ItemContent>
    <div t0ItemTitle>Dashboard</div>
    <p t0ItemDescription>Overview of your account and activity.</p>
  </div>
</a>
```

## Dropdown

::preview name="item-dropdown"

## Reveal

Let the items of a group come in one after the other when the list scrolls into view, with `t0Stagger`, `t0StaggerItem` and `t0InView` from `@/lib/in-view`. Put `motion-reveal` on an element around `t0Item`, because an item has a transition of its own. Items that are on the screen at load do not move. Nothing moves with reduced motion or with the motion level at `none`.

Add it with the CLI:

```bash
npx shadcn@4.24.1 add @t0/in-view
```

::preview name="item-reveal" previewClass="h-96"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="item-rtl" direction="rtl"

## API Reference

### Item

The `t0Item` directive is the main part for displaying content with media, title, description, and actions. It writes `data-variant` and `data-size` on its element.

| Input     | Type                                | Default     |
| --------- | ----------------------------------- | ----------- |
| `variant` | `"default" \| "outline" \| "muted"` | `"default"` |
| `size`    | `"default" \| "sm" \| "xs"`         | `"default"` |
| `class`   | `string`                            | -           |

### ItemLink

The `t0ItemLink` directive goes on an `a` element and draws a link as an item. It takes the inputs of `t0Item`, plus the inputs and output of a ui-sdk button.

| Input or output         | Type      | Default |
| ----------------------- | --------- | ------- |
| `disabled`              | `boolean` | `false` |
| `focusableWhenDisabled` | `boolean` | `false` |
| `(action)`              | `Action`  | -       |

### ItemGroup

The `t0ItemGroup` directive groups related items together with consistent spacing. It has `role="list"`.

```angular-html
<div t0ItemGroup>
  <div t0Item role="listitem"></div>
  <div t0Item role="listitem"></div>
</div>
```

### ItemSeparator

The `t0ItemSeparator` directive is a ui-sdk separator between items in a group. It carries `data-slot="separator"`.

| Input         | Type                         | Default        |
| ------------- | ---------------------------- | -------------- |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` |
| `decorative`  | `boolean`                    | `false`        |
| `class`       | `string`                     | -              |

```angular-html
<div t0ItemGroup>
  <div t0Item role="listitem"></div>
  <div t0ItemSeparator></div>
  <div t0Item role="listitem"></div>
</div>
```

### ItemMedia

Use the `t0ItemMedia` directive to display media content such as icons, images, or avatars.

| Input     | Type                             | Default     |
| --------- | -------------------------------- | ----------- |
| `variant` | `"default" \| "icon" \| "image"` | `"default"` |
| `class`   | `string`                         | -           |

```angular-html
<div t0ItemMedia variant="icon">
  <svg lucideInbox />
</div>
```

```angular-html
<div t0ItemMedia variant="image">
  <img src="..." alt="..." />
</div>
```

### ItemContent

The `t0ItemContent` directive wraps the title and description of the item.

```angular-html
<div t0ItemContent>
  <div t0ItemTitle>Title</div>
  <p t0ItemDescription>Description</p>
</div>
```

### ItemTitle

The `t0ItemTitle` directive displays the title of the item.

```angular-html
<div t0ItemTitle>Item Title</div>
```

### ItemDescription

The `t0ItemDescription` directive displays the description of the item.

```angular-html
<p t0ItemDescription>Item description</p>
```

### ItemActions

The `t0ItemActions` directive is the container for action buttons or other interactive elements.

```angular-html
<div t0ItemActions>
  <button t0Button>Action</button>
</div>
```

### ItemHeader

The `t0ItemHeader` directive displays a header above the item content.

```angular-html
<div t0Item>
  <div t0ItemHeader>Header</div>
  <div t0ItemContent>...</div>
</div>
```

### ItemFooter

The `t0ItemFooter` directive displays a footer below the item content.

```angular-html
<div t0Item>
  <div t0ItemContent>...</div>
  <div t0ItemFooter>Footer</div>
</div>
```
