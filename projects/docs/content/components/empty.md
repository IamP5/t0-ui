---
title: Empty
description: Use the Empty component to display an empty state.
---

::preview name="empty" previewClass="h-96 p-0"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/empty
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install class-variance-authority clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="empty" title="components/ui/empty/empty.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty/empty';
```

```angular-html
<div t0Empty>
  <div t0EmptyHeader>
    <div t0EmptyMedia variant="icon">
      <svg lucideInbox />
    </div>
    <div t0EmptyTitle>No data</div>
    <div t0EmptyDescription>No data found</div>
  </div>
  <div t0EmptyContent>
    <button t0Button>Add data</button>
  </div>
</div>
```

## Composition

Use the following composition to build an empty state:

```text
t0Empty
├── t0EmptyHeader
│   ├── t0EmptyMedia
│   ├── t0EmptyTitle
│   └── t0EmptyDescription
└── t0EmptyContent
```

## Outline

`t0Empty` draws no border of its own. Use the `border` utility class to create an outline empty state: the line is dashed.

::preview name="empty-outline" previewClass="h-96 p-6 md:p-10"

## Background

Use the `bg-*` and `bg-gradient-*` utilities to add a background to the empty state.

::preview name="empty-background" previewClass="h-96 p-0"

## Avatar

Use the `t0EmptyMedia` directive to display an avatar in the empty state. Without `variant="icon"` the media draws no surface, so give the avatar its own size, such as `size-12`.

::preview name="empty-avatar" previewClass="h-96 p-0"

## Avatar Group

Use the `t0EmptyMedia` directive to display an avatar group in the empty state.

::preview name="empty-avatar-group" previewClass="h-96 p-0"

## InputGroup

You can add an input group to the `t0EmptyContent` element. A link in `t0EmptyDescription` is underlined; put `uiButton` from `@ui-sdk/angular/button` on it so an agent can follow it.

::preview name="empty-input-group" previewClass="h-96 p-0"

## Reveal

Put `t0InView` from `@/lib/in-view` with the class `motion-reveal` on the parts of an empty state to let them come in when it scrolls into view. `t0Stagger` on `t0Empty` and `t0StaggerItem` on each part make them follow one another. An empty state that is on the screen at load does not move. Nothing moves with reduced motion or with the motion level at `none`.

Add it with the CLI:

```bash
npx shadcn@4.24.1 add @t0/in-view
```

::preview name="empty-reveal" previewClass="h-96 p-0"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="empty-rtl" direction="rtl" previewClass="h-[430px]"

## API Reference

### Empty

The `t0Empty` directive is the main part of the empty state. It wraps the `t0EmptyHeader` and `t0EmptyContent` elements. It sets a dashed border style but draws no border until you add `border`.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

```angular-html
<div t0Empty>
  <div t0EmptyHeader></div>
  <div t0EmptyContent></div>
</div>
```

### EmptyHeader

The `t0EmptyHeader` directive wraps the empty media, title, and description.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

```angular-html
<div t0EmptyHeader>
  <div t0EmptyMedia></div>
  <div t0EmptyTitle></div>
  <div t0EmptyDescription></div>
</div>
```

### EmptyMedia

Use the `t0EmptyMedia` directive to display the media of the empty state such as an icon or an image. You can also use it to display other components such as an avatar. `variant="icon"` draws a muted tile and sizes an icon without a `size-*` class to 16 px. The element carries `data-slot="empty-icon"` and `data-variant`.

| Input     | Type                  | Default     |
| --------- | --------------------- | ----------- |
| `variant` | `"default" \| "icon"` | `"default"` |
| `class`   | `string`              | -           |

```angular-html
<div t0EmptyMedia variant="icon">
  <svg lucideInbox />
</div>
```

```angular-html
<div t0EmptyMedia>
  <span t0Avatar>
    <img t0AvatarImage src="..." alt="..." />
    <span t0AvatarFallback>CN</span>
  </span>
</div>
```

### EmptyTitle

Use the `t0EmptyTitle` directive to display the title of the empty state.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

```angular-html
<div t0EmptyTitle>No data</div>
```

### EmptyDescription

Use the `t0EmptyDescription` directive to display the description of the empty state. A link in it turns to the foreground color under the pointer, where upstream turns it to the primary color, so the link stays readable in every palette.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

```angular-html
<div t0EmptyDescription>You do not have any notifications.</div>
```

### EmptyContent

Use the `t0EmptyContent` directive to display the content of the empty state such as a button, input or a link. It stacks its children in a column; write `class="flex-row justify-center gap-2"` for a row.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

```angular-html
<div t0EmptyContent>
  <button t0Button>Add Project</button>
</div>
```
