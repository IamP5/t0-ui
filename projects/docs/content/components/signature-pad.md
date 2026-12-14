---
title: Signature Pad
description: A field that a person signs with a mouse, a finger or a pen.
---

::preview name="signature-pad" previewClass="h-112"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/signature-pad
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/motion-policy
```

::step Copy and paste the following code into your project.

::source name="signature-pad" title="components/ui/signature-pad/signature-pad.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  SignaturePad,
  SignaturePadCanvas,
  SignaturePadClear,
} from '@/components/ui/signature-pad/signature-pad';
```

```angular-html
<div t0SignaturePad [(value)]="signature">
  <canvas t0SignaturePadCanvas></canvas>
  <button t0SignaturePadClear>Clear</button>
</div>
```

A slow line is thick and a fast one is thin. A pen that measures pressure changes the width too. `Escape` takes back the stroke that is being drawn. A finger on the pad draws and does not scroll the page.

The ink has the color of the text, so it follows the theme. The canvas is as sharp as the screen, and a signature keeps its shape when the pad changes size.

## Typed Name

Nobody can draw a signature with a keyboard or a screen reader. Always put a field for a typed name beside the pad, as the first example does, and accept either of the two. [Form](#form) shows how to check that one is there.

## Composition

Use the following composition to build a signature pad:

```text
t0SignaturePad
├── t0SignaturePadCanvas
└── t0SignaturePadClear
```

## Undo

Call `undo()` to take the last stroke away. Export the pad with `#pad="t0SignaturePad"` to call it from a button. `pad.state().value` is `null` while the pad is empty.

::preview name="signature-pad-undo"

## Image

`toDataURL()` draws the signature as an image, for a contract or a server. Its ink is black in every theme, because a white signature cannot be read on paper. Pass another `color`, or `background` for an image that is not transparent.

::preview name="signature-pad-image" previewClass="h-104"

## Form

Bind the pad to a field with `[formField]`. The field holds the signature, or `null`. This form takes a signature or a typed name.

::preview name="signature-pad-form" previewClass="h-120"

A pad does not send anything with a native form. Send the value or the image yourself. A field that the form makes `readonly` does not lock the pad by itself, so bind `[readOnly]` too.

## Read-Only

Set `readOnly` to show a saved signature. It is scaled to the pad, and all of it shows. A server draws no ink, so show a saved image on a page that is rendered there.

::preview name="signature-pad-read-only"

## Ink

`strokeWidth` is the width of a slow line in pixels. A text color on the canvas colors the ink. An `aspect-*` or a height on the canvas gives it another shape.

::preview name="signature-pad-ink"

The line to sign on is the variable `--signature-pad-line`. Take it away with `[--signature-pad-line:transparent]` on the canvas.

## Disabled

Set `disabled` on the pad, or on the [Field](/docs/components/field) around it.

::preview name="signature-pad-disabled"

## The Value

The value is plain data, so you can save it as JSON. Each stroke is a list of points in CSS pixels, on a pad of `width` by `height`.

```ts
interface Signature {
  width: number;
  height: number;
  strokes: { x: number; y: number; width: number }[][];
}
```

When you bind `[value]` and `(valueChange)` yourself, set the value at once and save it afterwards. A stroke waits on the pad for its value for one second. After that the pad takes it that you refused the stroke, and the stroke goes away until the value has it.

It holds no times and no pressure. In many places the way a person writes is biometric data, which the law protects more than an image. If you need to prove who signed, this component is not enough. Use a signing service.

## API Reference

### SignaturePad

The `t0SignaturePad` directive goes on the element around the canvas and its buttons.

| Input          | Type                | Default |
| -------------- | ------------------- | ------- |
| `value`        | `Signature \| null` | -       |
| `defaultValue` | `Signature \| null` | `null`  |
| `strokeWidth`  | `number`            | `3`     |
| `disabled`     | `boolean`           | `false` |
| `readOnly`     | `boolean`           | `false` |
| `class`        | `string`            | -       |

| Output                | Type                          |
| --------------------- | ----------------------------- |
| `(valueChange)`       | `Signature \| null`           |
| `(beforeValueChange)` | `{ value, reason, cancel() }` |
| `(touch)`             | `void`                        |

`(valueChange)` emits at the end of each stroke. `reason` is `"draw"`, `"undo"`, `"clear-press"` or `"imperative"`.

Export it with `#pad="t0SignaturePad"` to call its methods from the template.

| Method               | What it does                                                    |
| -------------------- | --------------------------------------------------------------- |
| `undo()`             | Takes the last stroke away                                      |
| `clear()`            | Takes the signature away                                        |
| `toDataURL(options)` | The signature as an image, or an empty string while there is none |

| Option       | Type      | Default                          |
| ------------ | --------- | -------------------------------- |
| `type`       | `string`  | `"image/png"`                    |
| `quality`    | `number`  | -                                |
| `color`      | `string`  | `"black"`                        |
| `background` | `string`  | `"white"` for a JPEG, or none    |
| `trim`       | `boolean` | `false`                          |
| `scale`      | `number`  | `2`                              |

`trim` cuts the image to the ink that is on the pad. A line that went on past the edge ends at the edge, in the image as on the pad. `scale` is how many pixels the image has for each CSS pixel of the pad.

### SignaturePadCanvas

The `t0SignaturePadCanvas` directive goes on a `canvas` element. A screen reader reads it as an image with the name "Signature". Name it with a `t0FieldLabel` or an `aria-label` to change that.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### SignaturePadClear

The `t0SignaturePadClear` directive goes on a `button` element. It is disabled while the pad is empty, and keeps its focus then. It takes the variants and the sizes of a [Button](/docs/components/button).

| Input     | Type     | Default     |
| --------- | -------- | ----------- |
| `variant` | `string` | `"ghost"`   |
| `size`    | `string` | `"default"` |
| `class`   | `string` | -           |
