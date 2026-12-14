---
title: Expandable Text
description: Long text cut after a few lines, with a button that opens it to its full height.
---

::preview name="expandable-text"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/expandable-text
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
npx shadcn@4.24.1 add @t0/button @t0/motion-policy
```

::step Copy and paste the following code into your project.

::source name="expandable-text" title="components/ui/expandable-text/expandable-text.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  ExpandableText,
  ExpandableTextContent,
  ExpandableTextTrigger,
} from '@/components/ui/expandable-text/expandable-text';
```

```angular-html
<div t0ExpandableText>
  <p t0ExpandableTextContent>The long text.</p>
  <button t0ExpandableTextTrigger></button>
</div>
```

The button is there only when the text has more lines than it shows. It comes and goes as the text or its width changes.

The whole text is always on the page. Find in page and a link to an element in the hidden part open the text, in browsers that support `hidden="until-found"`. Focus that moves to a link in the hidden part opens it too.

To hide content completely until it is opened, use [Collapsible](/docs/components/collapsible).

## Composition

Use the following composition to build an expandable text:

```text
t0ExpandableText
├── t0ExpandableTextContent
└── t0ExpandableTextTrigger
```

The last line that shows fades out while there is more below it. With reduced motion, or with the motion level at `none`, the text takes its new height at once.

## Lines

Set `lines` to change how many lines show. The default is 3.

::preview name="expandable-text-lines"

## Trigger

Set `more` and `less` to change the labels of the button. It takes the `variant` and `size` of a [Button](/docs/components/button), and an icon after the label.

::preview name="expandable-text-icon"

## Paragraphs

Put `t0ExpandableTextContent` on a `div` for content with more than one paragraph. `lines` still counts lines of text, and a space between two paragraphs takes part of that height.

::preview name="expandable-text-rich"

## API Reference

### ExpandableText

The `t0ExpandableText` directive goes on any element and wraps the ui-sdk collapsible.

| Input         | Type                    | Default |
| ------------- | ----------------------- | ------- |
| `lines`       | `number`                | `3`     |
| `open`        | `boolean`               | -       |
| `defaultOpen` | `boolean`               | `false` |
| `disabled`    | `boolean`               | `false` |
| `controller`  | `CollapsibleController` | -       |
| `class`       | `string`                | -       |

`disabled` keeps the button from opening the text. It stays focusable.

| Output                 | Type                          |
| ---------------------- | ----------------------------- |
| `(openChange)`         | `boolean`                     |
| `(beforeOpenChange)`   | `{ value, reason, cancel() }` |
| `(openChangeComplete)` | `boolean`                     |

`(openChangeComplete)` emits when the text has reached its new height.

### ExpandableTextContent

The `t0ExpandableTextContent` component goes on a `p` or a `div`.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `id`    | `string` | -       |
| `class` | `string` | -       |

### ExpandableTextTrigger

The `t0ExpandableTextTrigger` component goes on a `button` element.

| Input     | Type                                                                          | Default       |
| --------- | ----------------------------------------------------------------------------- | ------------- |
| `more`    | `string`                                                                      | `"Show more"` |
| `less`    | `string`                                                                      | `"Show less"` |
| `variant` | `"default" \| "outline" \| "secondary" \| "ghost" \| "destructive" \| "link"` | -             |
| `size`    | the sizes of [Button](/docs/components/button)                                | `"default"`   |
| `class`   | `string`                                                                      | -             |

Without `variant` it looks like a link and has no padding, so it lines up with the text. `size` works together with a `variant`.
