---
title: Avatar
description: An image element with a fallback for representing the user.
links:
  doc: https://ui-sdk.dev/docs/components/avatar
  api: https://ui-sdk.dev/docs/components/avatar#api-reference
---

::preview name="avatar" previewClass="h-72"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/avatar
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="avatar" title="components/ui/avatar/avatar.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
```

```angular-html
<span t0Avatar>
  <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
  <span t0AvatarFallback>CN</span>
</span>
```

## Composition

Use the following composition to build an `Avatar`:

```text
t0Avatar
├── t0AvatarImage
├── t0AvatarFallback
└── t0AvatarBadge
```

Use the following composition to build an `AvatarGroup`:

```text
t0AvatarGroup
├── t0Avatar
│   ├── t0AvatarImage
│   ├── t0AvatarFallback
│   └── t0AvatarBadge
├── t0Avatar
│   ├── t0AvatarImage
│   ├── t0AvatarFallback
│   └── t0AvatarBadge
└── t0AvatarGroupCount
```

## Basic

A basic avatar component with an image and a fallback.

::preview name="avatar-basic"

## Badge

Use the `t0AvatarBadge` directive to add a badge to the avatar. The badge is positioned at the bottom right of the avatar.

::preview name="avatar-badge"

Use the `class` input to add custom styles to the badge such as custom colors, sizes, etc.

```angular-html
<span t0Avatar>
  <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
  <span t0AvatarFallback>CN</span>
  <span t0AvatarBadge class="bg-green-600 dark:bg-green-800"></span>
</span>
```

## Badge with Icon

You can also put an icon inside `t0AvatarBadge`.

::preview name="avatar-badge-icon"

## Avatar Group

Use the `t0AvatarGroup` directive to add a group of avatars.

::preview name="avatar-group"

## Avatar Group Count

Use `t0AvatarGroupCount` after the avatars to add a count to the group.

::preview name="avatar-group-count"

## Avatar Group with Icon

You can also put an icon inside `t0AvatarGroupCount`.

::preview name="avatar-group-count-icon"

## Avatar Group Spread

Let a group spread under the pointer, and when the keyboard is in it. `motion-follow` moves each avatar by `--motion-x`. Give the group enough padding for the avatars to spread into, so the pointer does not fall off it. With reduced motion, or with the motion level at `none`, the avatars are in their new places at once.

::preview name="avatar-group-spread"

## Sizes

Use the `size` input to change the size of the avatar. The badge and the group count follow it.

::preview name="avatar-size"

## Dropdown

You can put the avatar inside a `t0MenuTrigger` to open a dropdown menu from it. Give the trigger an `aria-label`, since the avatar is all it shows.

::preview name="avatar-dropdown"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="avatar-rtl" direction="rtl" previewClass="h-72"

## API Reference

### Avatar

The `t0Avatar` directive is the root that wraps the avatar image and fallback. It goes on a `span`, or on a `button` when a press on the avatar does something. It carries `data-slot="avatar"` and `data-size`.

| Input or output         | Type                                           | Default     |
| ----------------------- | ---------------------------------------------- | ----------- |
| `size`                  | `"default" \| "sm" \| "lg"`                    | `"default"` |
| `class`                 | `string`                                       | -           |
| `(loadingStatusChange)` | `"idle" \| "loading" \| "loaded" \| "error"` | -           |

### AvatarImage

The `t0AvatarImage` directive goes on an `img` element and displays the avatar image. The image stays hidden until it has loaded. Then it is there at once, and the fallback fades out over it. Every image attribute passes through to the `img`.

| Input or attribute | Type     | Default |
| ------------------ | -------- | ------- |
| `src`              | `string` | -       |
| `alt`              | `string` | -       |
| `class`            | `string` | -       |

### AvatarFallback

The `t0AvatarFallback` directive displays a fallback while the image loads and when it fails to load. Write it as a plain attribute: it stays in the page and is hidden once the image has loaded.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `delay` | `number` | -       |
| `class` | `string` | -       |

Pass `[delay]` in milliseconds to keep the fallback from flashing before a fast image.

### AvatarBadge

The `t0AvatarBadge` directive displays a badge indicator on the avatar, positioned at the bottom right. Put it inside the `t0Avatar`.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### AvatarGroup

The `t0AvatarGroup` directive displays a group of avatars with overlapping styling.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### AvatarGroupCount

The `t0AvatarGroupCount` directive displays a count indicator in an avatar group, typically showing the number of additional avatars. Put it after the avatars of the group.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

`t0Avatar`, `t0AvatarImage` and `t0AvatarFallback` each put a ui-sdk avatar part on the element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/avatar#api-reference) documentation for more information.
