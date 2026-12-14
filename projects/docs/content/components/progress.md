---
title: Progress
description: Displays an indicator showing the completion progress of a task, typically displayed as a progress bar.
links:
  doc: https://ui-sdk.dev/docs/components/progress
  api: https://ui-sdk.dev/docs/components/progress#api-reference
---

::preview name="progress"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/progress
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="progress" title="components/ui/progress/progress.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Progress } from '@/components/ui/progress/progress';
```

```angular-html
<div t0Progress [value]="33" aria-label="Upload"></div>
```

## Composition

### With label and value

Put `t0ProgressLabel` and `t0ProgressValue` inside `t0Progress` to add a label and value display.

```angular-ts showLineNumbers
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress/progress';

@Component({
  selector: 'app-example',
  imports: [Progress, ProgressLabel, ProgressValue],
  template: `
    <div t0Progress [value]="56" class="w-full max-w-sm">
      <span t0ProgressLabel>Upload progress</span>
      <span t0ProgressValue></span>
    </div>
  `,
})
export class Example {}
```

`t0Progress` draws the track and the indicator itself, after the content you give it, so you write only the label and the value.

```text
t0Progress
├── t0ProgressLabel
├── t0ProgressValue
└── t0ProgressTrack
    └── t0ProgressIndicator
```

## Label

Use `t0ProgressLabel` and `t0ProgressValue` to add a label and value display.

::preview name="progress-label"

## Controlled

A progress bar that can be controlled by a slider.

::preview name="progress-controlled"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="progress-rtl" direction="rtl"

## Completion

The bar moves to each new value, and is there at once with reduced motion or with the motion level at `none`. Each part has `data-complete` when the value reaches `max`. Style it to mark the end of the task. Here the track pops once the bar has reached the end: `--motion-delay` waits for the bar, which takes `--motion-duration-morph`.

::preview name="progress-complete"

## API Reference

Each part is a directive that puts a ui-sdk progress part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/progress#api-reference) documentation for more information.

### Progress

The `t0Progress` component goes on the element that holds the bar. It has the `progressbar` role and draws a `t0ProgressTrack` holding a `t0ProgressIndicator` after its content. Name it with a `t0ProgressLabel` inside it, or with `aria-label` when it has no visible label. Leave `value` out, or pass `null`, while the progress is unknown: the bar then sets `data-indeterminate` and draws an empty track. It sets `data-progressing` while the value is below `max` and `data-complete` once it reaches it.

| Input           | Type                                                    | Default                |
| --------------- | ------------------------------------------------------- | ---------------------- |
| `value`         | `number \| null`                                        | `null`                 |
| `min`           | `number`                                                | `0`                    |
| `max`           | `number`                                                | `100`                  |
| `format`        | `Intl.NumberFormatOptions \| (value: number) => string` | `{ style: "percent" }` |
| `locale`        | `string`                                                | the page's `lang`      |
| `getValueLabel` | `(value: number \| null, details) => string`            | -                      |
| `class`         | `ClassValue`                                            | -                      |

`format` and `locale` set how the value is written, for `t0ProgressValue` and for screen readers. The RTL example above passes `locale="ar-EG"` to write it in Arabic digits. `getValueLabel` sets only what screen readers hear, such as `3 of 12 files`.

### ProgressLabel

The `t0ProgressLabel` directive goes on the element that holds the label, and names the bar.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### ProgressValue

The `t0ProgressValue` directive goes on the element that shows the value. Left empty, it shows the formatted value. Content you put in it replaces that, and is hidden from screen readers, which hear the bar's own value.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### ProgressTrack and ProgressIndicator

`t0Progress` draws these itself. Use the `t0ProgressTrack` and `t0ProgressIndicator` directives only when you build a bar on a ui-sdk `uiProgress` root and need their classes. Both take `class`.
