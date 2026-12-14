---
title: Announcement Bar
description: A bar for one or more short messages that a person can close, with a button that pauses them while they take turns.
---

::preview name="announcement-bar"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/announcement-bar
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
npx shadcn@4.24.1 add @t0/button @t0/motion-policy
```

::step Copy and paste the following code into your project.

::source name="announcement-bar" title="components/ui/announcement-bar/announcement-bar.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  AnnouncementBar,
  AnnouncementBarClose,
  AnnouncementBarContent,
  AnnouncementBarItem,
} from '@/components/ui/announcement-bar/announcement-bar';
```

```angular-html
<div t0AnnouncementBar>
  <div t0AnnouncementBarContent>
    <div t0AnnouncementBarItem>Version 4 is out.</div>
    <div t0AnnouncementBarItem>We will be offline on Sunday.</div>
  </div>
  <button t0AnnouncementBarClose></button>
</div>
```

With one message the bar stands still. With two or more it shows each for six seconds, and draws a button that pauses them. The bar is always as high as its highest message, so the page below does not move when a message changes.

## Composition

Use the following composition to build an announcement bar:

```text
t0AnnouncementBar
├── t0AnnouncementBarContent
│   ├── t0AnnouncementBarItem
│   └── t0AnnouncementBarItem
├── t0AnnouncementBarPause (optional)
└── t0AnnouncementBarClose (optional)
```

Put each message straight inside `t0AnnouncementBarContent`, in the template that holds the bar. For a message in a component of yours, put the directive on the element of that component: `<my-message t0AnnouncementBarItem></my-message>`. An item anywhere else throws an error.

Write a `t0AnnouncementBarPause` to change the name or the look of the pause button. Yours takes the place of the one the bar draws. Other buttons go in the bar too, after the content.

## Primary

`variant="primary"` draws the bar in the primary color. These classes make it reach from edge to edge.

::preview name="announcement-bar-primary"

For a bar that stays at the top while the page scrolls, put it in an element that sticks:

```angular-html
<header class="sticky top-0 z-50">
  <div t0AnnouncementBar variant="primary" class="rounded-none border-x-0">...</div>
</header>
```

## Start

`align="start"` puts the messages at the start of the bar. An icon goes before the text, in the item, and the text keeps to its side when it wraps.

::preview name="announcement-bar-start"

## By Hand

With `[interval]="0"` the messages change only when your code calls `next()` or `previous()`.

::preview name="announcement-bar-manual"

## Remember That It Was Closed

Bind `open` to keep the bar closed after a reload. This one saves the name of the message it closed, so a new message shows again.

::preview name="announcement-bar-remember"

On a server there is no local storage, so the bar is in the HTML of the server and goes away in the browser. Read a cookie with `createCookieStorage` when the page must not flash.

## Pausing

The messages wait while the pointer is over them, while focus is in them, and while the tab is hidden. After that the message on show gets its whole time again.

The pause button stops them until it is pressed again. Content that changes on its own for more than five seconds needs one, under [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html). It is not there with one message or with `[interval]="0"`.

## Reduced Motion

When a person prefers reduced motion, or the motion level is `none`, the messages do not take turns. They are all on show, one below the other, and the pause button goes away. The server does not know this setting, so the browser changes the bar after the first render.

## Accessibility

- The bar is a region named "Announcement bar". Set `aria-label` to name it in the language of the page, and to give each bar its own name when there are two.
- A screen reader does not read a message that comes on its own. It reads the one that a person moves to.
- Only the message on show is in the Tab order and is read. After the bar closes, nothing in it is.
- Closing with the keyboard moves focus to the next control on the page. Without this, focus would be lost with the close button.
- The name of the pause button stays the same when it is pressed, because a screen reader says that it is pressed.

## API Reference

### AnnouncementBar

The `t0AnnouncementBar` component goes on a block element. It takes the width of the element around it.

| Input           | Type                     | Default              |
| --------------- | ------------------------ | -------------------- |
| `variant`       | `'default' \| 'primary'` | `'default'`          |
| `align`         | `'center' \| 'start'`    | `'center'`           |
| `interval`      | `number`                 | `6000`               |
| `open`          | `boolean`                | -                    |
| `defaultOpen`   | `boolean`                | `true`               |
| `item`          | `string`                 | -                    |
| `defaultItem`   | `string`                 | -                    |
| `paused`        | `boolean`                | -                    |
| `defaultPaused` | `boolean`                | `false`              |
| `aria-label`    | `string`                 | `'Announcement bar'` |
| `class`         | `string`                 | -                    |

| Output               | Type                          |
| -------------------- | ----------------------------- |
| `openChange`         | `boolean`                     |
| `beforeOpenChange`   | `AnnouncementBarOpenChange`   |
| `itemChange`         | `string`                      |
| `beforeItemChange`   | `AnnouncementBarItemChange`   |
| `pausedChange`       | `boolean`                     |
| `beforePausedChange` | `AnnouncementBarPausedChange` |

`interval` is how long each message stays, in milliseconds. `item` is the `value` of the message on show.

Each `before` output comes first and holds the new `value` and the `reason`. Call `cancel()` on it to keep the bar as it is.

`class` goes to the bar that a person sees, so its margins and its border fold away with it.

`next()`, `previous()` and `close()` change the bar from your code. `state()` holds `open`, `item`, `paused`, `rotates`, which is true when the messages take turns, and `stacked`, which is true when they are one below the other.

### AnnouncementBarContent

The `t0AnnouncementBarContent` directive goes on the element around the messages.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### AnnouncementBarItem

The `t0AnnouncementBarItem` directive goes on each message.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `value` | `string` | -       |
| `class` | `string` | -       |

Give it a `value` when you bind `item` or read `itemChange`.

### AnnouncementBarPause

The `t0AnnouncementBarPause` component goes on a `button` in the bar. It draws its own icons, in the colors of the bar.

| Input        | Type            | Default                 |
| ------------ | --------------- | ----------------------- |
| `size`       | `ButtonSize`    | `'icon-xs'`             |
| `aria-label` | `string`        | `'Pause announcements'` |
| `class`      | `string`        | -                       |

### AnnouncementBarClose

The `t0AnnouncementBarClose` component goes on a `button` in the bar. It draws its own icon, in the colors of the bar.

| Input        | Type            | Default                 |
| ------------ | --------------- | ----------------------- |
| `size`       | `ButtonSize`    | `'icon-xs'`             |
| `aria-label` | `string`        | `'Close announcements'` |
| `class`      | `string`        | -                       |

It is a [Button](/docs/components/button) too, and takes its `disabled`, `focusableWhenDisabled`, `type`, `pendingAnnouncement` and `debug` inputs and its `action` output.
