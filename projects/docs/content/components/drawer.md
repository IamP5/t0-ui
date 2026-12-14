---
title: Drawer
description: A drawer component for Angular.
links:
  doc: https://ui-sdk.dev/docs/components/drawer
  api: https://ui-sdk.dev/docs/components/drawer#api-reference
---

::preview name="drawer" style="rhea"

:::callout
The drawer component uses [ui-sdk](https://ui-sdk.dev/docs/components/drawer) instead of Vaul or Base UI. If you are moving a drawer from shadcn/ui, see the [migration guide](#migrating-from-react).
:::

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/drawer
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/popup @t0/motion-policy @t0/spring
```

::step Copy and paste the following code into your project.

::source name="drawer" title="components/ui/drawer/drawer.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer/drawer';
```

```angular-html
<ng-container t0Drawer>
  <button t0DrawerTrigger variant="outline">Open</button>
  <div t0DrawerBackdrop></div>
  <div t0DrawerContent>
    <div t0DrawerHeader>
      <h2 t0DrawerTitle>Are you absolutely sure?</h2>
      <p t0DrawerDescription>This action cannot be undone.</p>
    </div>
    <div class="p-4"><!-- Content here --></div>
    <div t0DrawerFooter>
      <button t0Button>Submit</button>
      <button t0DrawerClose variant="outline">Cancel</button>
    </div>
  </div>
</ng-container>
```

## Composition

Use the following composition to build a `Drawer`:

```text
t0Drawer
├── t0DrawerTrigger
├── t0DrawerBackdrop
└── t0DrawerContent
    ├── t0DrawerHeader
    │   ├── t0DrawerTitle
    │   └── t0DrawerDescription
    └── t0DrawerFooter
        └── t0DrawerClose
```

`t0DrawerContent` is the sheet. ui-sdk puts it in a full-screen viewport in the browser's top layer and moves it with `translate`. Write `t0DrawerBackdrop` beside it for a modal drawer. `t0DrawerHandle` is exported too, for a handle you place and name yourself.

## Custom Sizes

A vertical drawer sizes itself to its content and is capped at `calc(100dvh - 6rem)` by default. A side drawer spans `75%` of the viewport width, or `24rem` on larger screens.

To customize the height of a vertical drawer, pass `h-*` and `max-h-*` classes to `t0DrawerContent`.

```angular-html
<div t0DrawerContent class="h-[50vh]">
```

To customize the width of a side drawer, pass `w-*` and `max-w-*` classes to `t0DrawerContent`.

```angular-html
<div t0DrawerContent class="w-96">
```

When the same component renders in multiple directions, scope an override to one axis using the `data-[swipe-axis=*]` variants.

```angular-html
<div t0DrawerContent class="data-[swipe-axis=y]:max-h-[50vh] data-[swipe-axis=x]:w-96">
```

To make a region of the drawer scrollable, make the scroll container a flex item. Avoid `h-full`, which does not resolve inside a content-sized drawer. A drag scrolls that region first, then moves the sheet.

```angular-html
<div t0DrawerContent>
  <div t0DrawerHeader>...</div>
  <div class="flex-1 overflow-y-auto p-4"><!-- Scrollable content --></div>
  <div t0DrawerFooter>...</div>
</div>
```

## Styling

ui-sdk sets these CSS variables on `t0DrawerContent` as the sheet moves. Read them in your own classes, such as `[scale:calc(1-var(--drawer-stack)*0.04)]`. Leave the content's `translate` and the backdrop's opacity to the drawer.

| Variable            | Range       | Description                                                       |
| ------------------- | ----------- | ----------------------------------------------------------------- |
| `--drawer-progress` | `0` to `1`  | How far open the sheet is, `1` at its largest snap point.         |
| `--drawer-dim`      | `0` to `1`  | How dim the page behind is. The backdrop's opacity follows it.    |
| `--drawer-expand`   | `0` to `1`  | `1` at the largest snap point, `0` at the second largest or less. |
| `--drawer-stack`    | `0` or more | How many drawers opened from inside this one are open above it.   |

The drawer also sets data attributes you can target with variants such as `data-[swipe-direction=down]:` on `t0DrawerContent`, or `group-data-[swipe-axis=y]/drawer-popup:` on its descendants.

| Attribute              | Values                        | Set when                                         |
| ---------------------- | ----------------------------- | ------------------------------------------------ |
| `data-swipe-direction` | `up`, `right`, `down`, `left` | Always.                                          |
| `data-swipe-axis`      | `x`, `y`                      | Always.                                          |
| `data-side`            | `top`, `right`, `bottom`, `left` | Always, with `start` and `end` resolved.      |
| `data-snap-points`     | Present                       | The drawer has snap points.                      |
| `data-snap-point`      | The snap point, as written    | The drawer rests on or moves to a snap point.    |
| `data-expanded`        | Present                       | The drawer is at its largest snap point.         |
| `data-dragging`        | Present                       | A finger, mouse or pen is dragging the sheet.    |
| `data-nested-open`     | Present                       | A drawer opened from inside this one is open.    |

## Position

Use the `side` input on `t0Drawer` to set the side of the drawer.

Available options are `bottom`, `top`, `left` and `right`, and `start` and `end`, which follow the text direction. `bottom` is the default.

::preview name="drawer-sides" style="rhea"

## Swipe Handle

Use `showSwipeHandle` on `t0Drawer` to render a swipe handle.

The handle is a button named "Resize". A press moves the drawer to its next snap point, so it does something only when `snapPoints` lists more than one. To name it yourself, write `<button t0DrawerHandle aria-label="…">` inside the content and leave `showSwipeHandle` off.

::preview name="drawer-swipe-handle" style="rhea"

## Nested

Open drawers from inside another drawer. Parent drawers stay mounted and stack behind the frontmost drawer. Escape and outside presses close the frontmost one, and closing a parent closes the drawers above it.

::preview name="drawer-nested" style="rhea"

## Non Modal

Set `[modal]="false"` to allow interaction with the rest of the page while the drawer is open. A non-modal drawer does not close on outside presses unless you set `closeOnOutsidePress`. Leave out `t0DrawerBackdrop`. Use `modal="trap-focus"` to keep focus inside the drawer while leaving scroll and pointer interaction unrestricted.

::preview name="drawer-non-modal" style="rhea"

## Snap Points

Use `snapPoints` to snap a drawer to preset sizes. Numbers between `0` and `1` represent fractions of the viewport. Numbers greater than `1` are treated as pixel values. String values support `px`, `rem` and `%` units, and `"content"` is the sheet's own size. The sheet's CSS size is the limit, so give `t0DrawerContent` a height, as the demo does with `data-[swipe-axis=y]:h-[calc(100dvh-6rem)]`, when the largest snap point should nearly fill the screen.

Track the active snap point with `[(snapPoint)]`, or with `(snapPointChange)`. At the largest snap point, the drawer gets a `data-expanded` attribute you can style with the `data-expanded:` variant.

::preview name="drawer-snap-points" style="rhea"

## Responsive

You can combine the `Dialog` and `Drawer` components to create a responsive dialog. This renders a `Dialog` component on desktop and a `Drawer` on mobile.

::preview name="drawer-dialog" style="rhea"

## Motion

The sheet moves with the spring of the [motion level](/motion): faster at `subtle` and slower at `expressive`. It does not bounce when it opens or closes. At level `none` and under `data-motion="reduced"` it opens, snaps and closes at once. When the visitor's system asks for reduced motion, it fades in and out.

Pass `physics` to set the spring of one drawer. `response` is its length in seconds. What you leave out comes from the motion level. Where nothing may move, the sheet still jumps.

```angular-html
<ng-container t0Drawer [physics]="{ response: 0.7 }">
```

The drawer follows the level of the element around its content, so `data-motion` also works on a part of the page. After you change the level in a running app, dispatch `t0-motion-change`, as the [motion page](/motion) shows.

## Migrating from React

shadcn/ui's drawer is a React component on Base UI. Each part here is an Angular directive on ui-sdk, so a drawer moves over in these steps.

:::steps

::step Replace `swipeDirection` with `side`.

Use `bottom` instead of `down`, and `top` instead of `up`. `left` and `right` stay the same.

```diff
- <Drawer swipeDirection="down">
+ <ng-container t0Drawer side="bottom">
```

::step Replace `render` with `variant`.

`t0DrawerTrigger` and `t0DrawerClose` style themselves as a button when you set `variant`.

```diff
- <DrawerTrigger render={<Button variant="outline" />}>Open</DrawerTrigger>
+ <button t0DrawerTrigger variant="outline">Open</button>
```

::step Write the backdrop yourself.

shadcn's `DrawerContent` renders `DrawerOverlay` while the drawer is modal. Here you write `t0DrawerBackdrop` beside `t0DrawerContent`, and leave it out of a non-modal drawer.

```diff
+ <div t0DrawerBackdrop></div>
  <div t0DrawerContent>
```

::step Update dismissal, snap point and focus props.

```diff
- <Drawer modal={false} disablePointerDismissal>
+ <ng-container t0Drawer [modal]="false">
```

```diff
- <Drawer snapPoint={snapPoint} onSnapPointChange={setSnapPoint}>
+ <ng-container t0Drawer [(snapPoint)]="snapPoint">
```

```diff
- <DrawerContent initialFocus={false}>
+ <div t0DrawerContent initialFocus="none">
```

::step Update custom data attribute selectors.

`data-swipe-direction` and `data-swipe-axis` stay the same. ui-sdk names the swipe state `data-dragging` and a drawer with another open above it `data-nested-open`.

```diff
- <DrawerContent className="data-swiping:select-none">
+ <div t0DrawerContent class="data-dragging:select-none">
```

:::

## API Reference

Each part is a directive that puts a ui-sdk drawer part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/drawer#api-reference) documentation for more information.

### Drawer

The `t0Drawer` directive goes on the element that holds the trigger, the backdrop and the content, often an `ng-container`. It adds no classes of its own. shadcn's `swipeDirection` is `side` here, where `down` is `bottom` and `up` is `top`.

| Input or output         | Type                                                       | Default       |
| ----------------------- | ---------------------------------------------------------- | ------------- |
| `side`                  | `"bottom" \| "top" \| "left" \| "right" \| "start" \| "end"` | `"bottom"`  |
| `showSwipeHandle`       | `boolean`                                                  | `false`       |
| `open`                  | `boolean`                                                  | -             |
| `defaultOpen`           | `boolean`                                                  | `false`       |
| `modal`                 | `boolean \| "trap-focus"`                                  | `true`        |
| `modalAbove`            | `SnapPoint`                                                | -             |
| `closeOnOutsidePress`   | `boolean`                                                  | `true`, or `false` when `modal` is `false` |
| `dismissible`           | `boolean`                                                  | `true`        |
| `snapPoints`            | `SnapPoint[]`                                              | `["content"]` |
| `snapPoint`             | `SnapPoint \| null`                                        | -             |
| `defaultSnapPoint`      | `SnapPoint`                                                | -             |
| `driver`                | `"auto" \| "pointer" \| "scroll-snap"`                     | `"auto"`      |
| `expandOnScroll`        | `boolean`                                                  | `true`        |
| `physics`               | `Partial<SheetPhysics>`                                    | The spring of the motion level |
| `controller`            | `DrawerController`                                         | -             |
| `container`             | `Element \| DocumentFragment \| null`                      | -             |
| `(openChange)`          | `boolean`                                                  | -             |
| `(beforeOpenChange)`    | `{ value, reason, returnValue, cancel() }`                 | -             |
| `(openChangeComplete)`  | `boolean`                                                  | -             |
| `(snapPointChange)`     | `SnapPoint`                                                | -             |
| `(beforeSnapPointChange)` | `{ value, reason, cancel() }`                            | -             |
| `(dismissAttempt)`      | `{ reason, event }`                                        | -             |

### DrawerTrigger

The `t0DrawerTrigger` directive goes on a `button` element that opens the drawer. With no `variant`, it stays unstyled. Set `variant` to style it as a [Button](/docs/components/button), in place of upstream's `render={<Button />}`.

| Input                   | Type                                                                                 | Default     |
| ----------------------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant`               | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`        | -           |
| `size`                  | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` |
| `disabled`              | `boolean`                                                                            | `false`     |
| `focusableWhenDisabled` | `boolean`                                                                            | `false`     |
| `shortcut`              | `string`                                                                             | -           |
| `class`                 | `ClassValue`                                                                         | -           |

### DrawerBackdrop

The `t0DrawerBackdrop` directive goes on a `div` beside the content and dims the page behind a modal drawer. It is shadcn's `DrawerOverlay`, which shadcn's `DrawerContent` renders for you. Give it a `class` to change its color, not its opacity.

### DrawerContent

The `t0DrawerContent` component goes on the element that holds the drawer's content. It is a dialog named by its title. It draws the handle first when `showSwipeHandle` is set, and keeps its content in the page, hidden, while the drawer is closed.

| Input          | Type                                                        | Default  |
| -------------- | ----------------------------------------------------------- | -------- |
| `initialFocus` | `"auto" \| "content" \| "none" \| string \| HTMLElement`     | `"auto"` |
| `finalFocus`   | `"trigger" \| "none" \| string \| HTMLElement`               | -        |
| `keepMounted`  | `boolean`                                                   | `false`  |
| `class`        | `ClassValue`                                                | -        |

### DrawerHandle

The `t0DrawerHandle` directive goes on a `button` inside the content. It is shadcn's `DrawerSwipeHandle`. It is named "Resize" unless you pass an `aria-label`. A press moves the drawer to its next snap point, and the arrow keys, Home and End choose one.

### DrawerHeader, DrawerFooter, DrawerTitle and DrawerDescription

`t0DrawerHeader` stacks the title and the description, centered on a vertical drawer. `t0DrawerFooter` stacks its buttons at the bottom of the sheet. `t0DrawerTitle` names the drawer for screen readers and agents, so give every drawer one, and `t0DrawerDescription` describes it. Each takes a `class`.

### DrawerClose

The `t0DrawerClose` directive goes on a `button` inside the content and closes the drawer. It takes `variant`, `size` and `class` as the trigger does, and a `value` that `(beforeOpenChange)` reports as `returnValue`.
