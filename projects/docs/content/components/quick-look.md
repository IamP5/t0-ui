---
title: Quick Look
description: A card that grows into a centred panel with more detail, and shrinks back into its place.
---

::preview name="quick-look" previewClass="h-auto sm:h-72"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/quick-look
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
npx shadcn@4.24.1 add @t0/button @t0/card @t0/motion-policy @t0/popup @t0/spring
```

::step Copy and paste the following code into your project.

::source name="quick-look" title="components/ui/quick-look/quick-look.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import {
  QuickLook,
  QuickLookBackdrop,
  QuickLookCard,
  QuickLookContent,
  QuickLookDescription,
  QuickLookShared,
  QuickLookTitle,
  QuickLookTrigger,
} from '@/components/ui/quick-look/quick-look';
```

```angular-html
<ng-container t0QuickLook>
  <div t0Card t0QuickLookCard>
    <img t0QuickLookShared="media" class="h-28 w-full object-cover" src="temple.jpg" alt="" />
    <div t0CardHeader>
      <h3 t0CardTitle><button t0QuickLookTrigger>Temples in autumn</button></h3>
      <p t0CardDescription t0QuickLookShared="description">5 days</p>
    </div>
  </div>
  <div t0QuickLookBackdrop></div>
  <div t0QuickLookContent>
    <img t0QuickLookShared="media" class="h-52 w-full object-cover" src="temple.jpg" alt="" />
    <div t0CardHeader>
      <h2 t0QuickLookTitle>Temples in autumn</h2>
      <p t0QuickLookDescription>5 days</p>
    </div>
    <p t0CardContent>Start at Nanzen-ji before the first buses.</p>
  </div>
</ng-container>
```

Put one `t0QuickLook` around each card of a grid. The button in the title covers the whole card, so a press anywhere on the card opens it. Another button or link in the card keeps its own press.

The card and the panel are drawn as one surface. Its place in the grid is empty while the panel is out, and the panel goes back to where the card is at that moment, also after a scroll or a resize. A close in the middle of the opening turns around from where the panel is, at the speed it has.

## Composition

Use the following composition to build a quick look:

```text
t0QuickLook
├── t0Card t0QuickLookCard
│   ├── t0QuickLookShared="media"
│   └── t0CardHeader
│       ├── t0CardTitle
│       │   └── t0QuickLookTrigger
│       └── t0CardDescription t0QuickLookShared="description"
├── t0QuickLookBackdrop
└── t0QuickLookContent
    ├── t0QuickLookShared="media"
    ├── t0CardHeader
    │   ├── t0QuickLookTitle
    │   └── t0QuickLookDescription
    ├── t0CardContent
    └── t0CardFooter
        └── t0QuickLookClose
```

The content takes the parts of a [Card](/docs/components/card). Give it the `size` of the card, and the same background and border if you change those of the card.

## Shared Elements

An element of the card and one of the content with the same name are one thing that moves from one place to the other. The trigger and `t0QuickLookTitle` are a pair by themselves, and `t0QuickLookDescription` has the name `description`. Use `t0QuickLookShared` for the rest, with any name. What has no partner fades.

An element with no text in it, such as a picture, also takes the size of the other one on the way. Text never stretches: it moves when its lines are the same in both places, and changes over when they are not. Give a pair of texts the same font size.

## Long Content

Content that is taller than the window scrolls inside the panel. Set the width of the panel with `--quick-look-width`. On a phone it is nearly as wide as the screen, and stays out of the safe areas.

::preview name="quick-look-scroll"

## Controlled

Bind `[(open)]` to open or close it from the app. The panel flies for this too.

::preview name="quick-look-controlled"

## Accessibility

- It is a [Dialog](/docs/components/dialog) of ui-sdk. Focus goes into the panel and back to the card, Tab stays inside, Escape and a press beside the panel close it, and the page behind does not scroll.
- The card has one button, with the text of the title as its name. The focus ring is drawn around the card.
- A finger that starts at the top of the content and moves down pulls the panel along, and closes it when it goes far enough or fast enough. The close button does the same with one press.
- Under reduced motion nothing moves. The panel and the card fade.

## API Reference

### QuickLook

| Input                 | Type                      | Default |
| --------------------- | ------------------------- | ------- |
| `open`                | `boolean`                 | -       |
| `defaultOpen`         | `boolean`                 | `false` |
| `modal`               | `boolean \| 'trap-focus'` | `true`  |
| `closeOnOutsidePress` | `boolean`                 | `true`  |
| `dismissible`         | `boolean`                 | `true`  |
| `persistentElements`  | `(string \| Element)[]`   | -       |
| `controller`          | `DialogController`        | -       |
| `container`           | `Element`                 | -       |

It takes the other inputs of [Dialog](/docs/components/dialog) too. With `presentation="sheet"` the content moves as a sheet and does not come from the card.

| Output               | Emits                  | When                                                       |
| -------------------- | ---------------------- | ---------------------------------------------------------- |
| `openChange`         | `boolean`              | It starts to open or to close                              |
| `beforeOpenChange`   | `DialogOpenChange`     | Before that. `cancel()` on the event leaves it as it is    |
| `openChangeComplete` | `boolean`              | The panel is in its place, or the card is back in its own  |
| `dismissAttempt`     | `DialogDismissAttempt` | Somebody tried to close it while `dismissible` is `false`  |

The `reason` of a close by a finger is `swipe`. `exportAs` is `t0QuickLook`.

### QuickLookContent

| Input             | Type                | Default     |
| ----------------- | ------------------- | ----------- |
| `size`            | `'default' \| 'sm'` | `'default'` |
| `showCloseButton` | `boolean`           | `true`      |
| `closeLabel`      | `string`            | `'Close'`   |
| `initialFocus`    | see Dialog          | `'auto'`    |
| `finalFocus`      | see Dialog          | `'auto'`    |
| `keepMounted`     | `boolean`           | `false`     |
| `class`           | `string`            | -           |

### QuickLookShared

| Input               | Type     | Default  |
| ------------------- | -------- | -------- |
| `t0QuickLookShared` | `string` | required |

### QuickLookTrigger

| Input                   | Type      | Default |
| ----------------------- | --------- | ------- |
| `disabled`              | `boolean` | `false` |
| `focusableWhenDisabled` | `boolean` | `false` |
| `class`                 | `string`  | -       |

### QuickLookClose

| Input     | Type                                                                                 | Default     |
| --------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant` | `'default' \| 'secondary' \| 'outline' \| 'ghost' \| 'destructive' \| 'link'`        | -           |
| `size`    | `'default' \| 'xs' \| 'sm' \| 'lg' \| 'icon' \| 'icon-xs' \| 'icon-sm' \| 'icon-lg'` | `'default'` |
| `class`   | `string`                                                                             | -           |

### QuickLookCard, QuickLookBackdrop, QuickLookTitle and QuickLookDescription

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

`QuickLookCard` has `data-away` while the panel is out.
