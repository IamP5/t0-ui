---
title: Tabs
description: A set of layered sections of content—known as tab panels—that are displayed one at a time.
links:
  doc: https://ui-sdk.dev/docs/components/tabs
  api: https://ui-sdk.dev/docs/components/tabs#api-reference
---

::preview name="tabs-lead" previewClass="h-96 p-4 sm:p-10"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/tabs
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="tabs" title="components/ui/tabs/tabs.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
} from '@/components/ui/tabs/tabs';
```

```angular-html
<div t0Tabs defaultValue="account" class="w-[400px]">
  <div t0TabsList aria-label="Account settings">
    <button t0TabsTab value="account">Account</button>
    <button t0TabsTab value="password">Password</button>
  </div>
  <div t0TabsPanel value="account">Make changes to your account here.</div>
  <div t0TabsPanel value="password">Change your password here.</div>
</div>
```

`t0TabsTab` and `t0TabsPanel` are shadcn/ui's `TabsTrigger` and `TabsContent`, named after the ui-sdk parts they wrap. A tab and its panel take the same `value`. The first enabled tab starts selected unless you set `defaultValue` or bind `[(value)]`. Give `t0TabsList` an `aria-label`: a screen reader and an agent name the tabs by it.

The arrow keys move along the list and select each tab they reach, and wrap from the last tab to the first. Set `activation="manual"` on `t0Tabs` to wait for <kbd>Enter</kbd> or <kbd>Space</kbd>, and `[loop]="false"` to stop at either end.

## Composition

Use the following composition to build `Tabs`:

```text
t0Tabs
├── t0TabsList
│   ├── t0TabsTab
│   └── t0TabsTab
├── t0TabsPanel
└── t0TabsPanel
```

## Line

Use `variant="line"` on `t0TabsList` for a line style.

::preview name="tabs-line"

## Vertical

Use `orientation="vertical"` on `t0Tabs` for vertical tabs. The list sits beside the panels, and the up and down arrows move the selection.

::preview name="tabs-vertical"

## Disabled

A `disabled` tab stays focusable, as the tabs pattern asks, and cannot be selected.

::preview name="tabs-disabled"

## Icons

::preview name="tabs-icons"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="tabs-rtl" direction="rtl" previewClass="p-4 sm:p-10"

## Animation

A new panel fades in and slides a short way from the side of its tab. The panel before it is hidden at once, so what is below the tabs does not move twice. With reduced motion the panel only fades. With the motion level at `none` it shows at once.

To change the distance, set `class="[--motion-slide-distance:16px]"` on the panel. `0px` leaves the fade.

The slide starts a short way outside the place of the panel. Where the panels are as wide as a box that scrolls, put them in an element with `overflow-x-clip`, so the box does not show a scrollbar for a moment. The edge of that element cuts the text as it slides in, so give the element some room, as in `-mx-2 overflow-x-clip px-2`.

## Auto Height

The panels have different heights, so what is below the tabs jumps when the tab changes. To move it instead, put the panels in one element, and that element in a wrapper with `t0AutoSize`. The directive is the registry item `auto-size`.

```bash
npx shadcn@4.24.1 add @t0/auto-size
```

```angular-html
<div
  t0AutoSize
  class="motion-morph flow-root overflow-y-clip [--motion-duration:var(--motion-duration-moderate)] [--motion-ease:var(--motion-ease-standard)]"
>
  <div>
    <div t0TabsPanel value="summary">…</div>
    <div t0TabsPanel value="items">…</div>
  </div>
</div>
```

::preview name="tabs-auto-height" align="start" previewClass="h-80"

The two variables let the height arrive with the text. Without them the box is still growing when the text is there. The wrapper clips what is above and below it, such as the ring of a card. Put the card around the tabs, as here, or give the inner element a padding. `overflow-y-clip` leaves the sides open, because the panel slides in from there.

## Crossfade

To let the panel before it fade out too, draw the panels in one grid cell and keep the leaving one visible. The class names the `display` of the panel, so on a panel with `flex` write `data-ending-style:flex!`, and on one with `grid` write `data-ending-style:grid!`.

```angular-html
<div class="grid *:[grid-area:1/1]">
  <div t0TabsPanel value="account" class="data-ending-style:block!">…</div>
  <div t0TabsPanel value="password" class="data-ending-style:block!">…</div>
</div>
```

## API Reference

Each part is a directive that puts a ui-sdk tabs part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/tabs#api-reference) documentation for every input.

### Tabs

The `t0Tabs` directive holds the selected value and lays out the list and the panels. Put it on an element, not on an `ng-container`.

| Input or output       | Type                                  | Default        |
| --------------------- | ------------------------------------- | -------------- |
| `value`               | `T \| null`                           | -              |
| `defaultValue`        | `T \| null`                           | -              |
| `orientation`         | `"horizontal" \| "vertical"`          | `"horizontal"` |
| `activation`          | `"automatic" \| "manual"`             | `"automatic"`  |
| `loop`                | `boolean`                             | `true`         |
| `hiddenUntilFound`    | `boolean`                             | `false`        |
| `controller`          | `TabsController`                      | -              |
| `class`               | `ClassValue`                          | -              |
| `(valueChange)`       | `T \| null`                           | -              |
| `(beforeValueChange)` | `{ value, reason, cancel() }`         | -              |

### TabsList

The `t0TabsList` component holds the tabs and draws the selected tab's pill, or its line with `variant="line"`, as one indicator that slides from tab to tab. Add no background to the selected tab.

| Input     | Type                  | Default     |
| --------- | --------------------- | ----------- |
| `variant` | `"default" \| "line"` | `"default"` |
| `class`   | `ClassValue`          | -           |

### TabsTab

The `t0TabsTab` directive goes on a `button` element. Name it with its text. Give a tab that shows only an icon an `aria-label`.

| Input      | Type         | Default |
| ---------- | ------------ | ------- |
| `value`    | `string`     | -       |
| `disabled` | `boolean`    | `false` |
| `class`    | `ClassValue` | -       |

### TabsPanel

The `t0TabsPanel` directive goes on the element that shows while the tab of the same `value` is selected. It animates with `motion-presence`, so add no `transition-*` class to it. Put that on an element inside.

| Input              | Type         | Default |
| ------------------ | ------------ | ------- |
| `value`            | `string`     | -       |
| `keepMounted`      | `boolean`    | `false` |
| `hiddenUntilFound` | `boolean`    | `false` |
| `class`            | `ClassValue` | -       |
