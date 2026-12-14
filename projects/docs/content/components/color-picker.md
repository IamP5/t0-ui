---
title: Color Picker
description: An area, sliders, text fields and preset swatches that all edit one color.
---

::preview name="color-picker" previewClass="h-120"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/color-picker
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular@1.88.0 @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/form-touch @t0/input @t0/input-group @t0/popup
```

::step Copy and paste the following code into your project.

::source name="color-picker" title="components/ui/color-picker/color-picker.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
} from '@/components/ui/color-picker/color-picker';
```

```angular-html
<div t0ColorPicker defaultValue="#0ea5e9" aria-label="Brand color">
  <div t0ColorPickerArea>
    <div t0ColorPickerAreaThumb></div>
  </div>
  <div t0ColorPickerSlider channel="hue">
    <div t0ColorPickerSliderThumb></div>
  </div>
  <input t0ColorPickerInput aria-label="Hex" />
</div>
```

The value is a CSS color as a string, such as `#0ea5e9`. Set `defaultValue`, or bind `[(value)]`. Without either the picker starts at black. Name it with `aria-label`, or put it in a [Field](/docs/components/field) whose label names it.

`[(value)]` changes on every step of a drag. To save a color, listen to `(valueCommit)`, which runs once when the drag, the key press or the typed color ends.

| Key                        | What it does                                                               |
| -------------------------- | -------------------------------------------------------------------------- |
| Arrow keys                 | Move a thumb one step. On the area they move across and up                 |
| `Shift` with an arrow key  | Moves a thumb ten steps                                                    |
| `PageUp` `PageDown`        | Move a tenth of the range, up the area or along a slider                   |
| `Home` `End`               | Move to the start or the end, across the area or along a slider            |
| `Enter`                    | Reads the text of the field, or picks the preset that has focus            |
| `Escape`                   | Puts the text of the field back                                            |

## Composition

Use the following composition to build a color picker. Every part is optional, and each can be there more than once.

```text
t0ColorPicker
├── t0ColorPickerArea
│   ├── t0ColorPickerAreaCanvas
│   └── t0ColorPickerAreaThumb
├── t0ColorPickerSlider
│   └── t0ColorPickerSliderThumb
├── t0ColorPickerSwatch
├── t0ColorPickerInput
├── t0ColorPickerChannelInput
├── t0ColorPickerEyeDropper
└── t0ColorPickerSwatches
    └── t0ColorPickerSwatchItem
```

A thumb is under the pointer while you drag it, and it grows a little. When a key, a preset, a typed color or your app changes the color, the thumbs glide to their new places. With reduced motion, or with the motion level at `none`, they are there at once.

The thumb of a slider stays inside its track, and the track is as long as the space it is in. Set the width on an element around it. The thumb of the area stands on the exact color, so at an edge half of it is past the edge. Leave 16 pixels beside the picker where something clips it.

## Popover

Put a [Popover](/docs/components/popover) inside the picker. The parts in its content edit the color of the picker around it. A `t0ColorPickerSwatch` with `size="sm"` fits a button.

::preview name="color-picker-popover"

## Presets

A preset is chosen while the value is its color, however either is written. The list is one tab stop, and the arrow keys move between the presets. A screen reader reads a name ui-sdk makes from the color, such as "vivid blue". Set `aria-label` on a preset to give it a name of your own.

::preview name="color-picker-swatches"

## Channels

`space` says which channels the parts edit. With `space="srgb"` a slider and a number field can edit `red`, `green` and `blue`, and a number is from 0 to 255. Every space has an `alpha` channel too.

| `space` | Channels                               | The value as it is written     |
| ------- | -------------------------------------- | ------------------------------ |
| `hsv`   | `hue`, `saturation`, `brightness`      | `#0ea5e9`                      |
| `hsl`   | `hue`, `saturation`, `lightness`       | `hsl(198.63 88.66% 48.43%)`    |
| `srgb`  | `red`, `green`, `blue`                 | `rgb(14 165 233)`              |
| `oklch` | `lightness`, `chroma`, `hue`           | `oklch(0.6847 0.1479 237.32)`  |

::preview name="color-picker-channels"

## Format

`format` writes the value another way than `space` does, such as `hex` in any space. The text field shows the value as it is written, and still reads every CSS color, such as `rebeccapurple`.

A new `format` is for the next change of the color. To write the color it has in the new format, set the value to `formatColor(parseColor(color), format)`. Both functions are in `@ui-sdk/angular/color`.

::preview name="color-picker-format" previewClass="h-100"

## OKLCH

In OKLCH two colors with the same lightness look equally bright. The colors a screen can show end at a curve there, which no gradient draws. Put a `t0ColorPickerAreaCanvas` in the area to paint them. The rest of the area stays empty.

You can drag the thumb past the curve. The value is then the nearest color inside it, and the thumb glides there when you let go. Colors stay inside sRGB. Set `gamut="p3"` for the colors of wide screens, or `[gamut]="false"` for every color.

::preview name="color-picker-oklch" previewClass="h-100"

The canvas is also for other channels than those an area starts with, such as `x="hue"` and `y="lightness"`.

## Pick From the Screen

`t0ColorPickerEyeDropper` is a button that picks a color from anywhere on the screen. Chrome and Edge on a computer can do that. Elsewhere, and on the server, the button is hidden, and the field beside it takes its place.

```angular-html
<div class="flex gap-2">
  <input t0ColorPickerInput aria-label="Hex" />
  <button t0ColorPickerEyeDropper></button>
</div>
```

Put it beside an [Input Group](/docs/components/input-group) and not inside one. In a browser without the feature the button is disabled too, and some styles fade a group that has a disabled control in it.

## Form

Bind the picker to a field with `[formField]`. The field holds the color as a string. A field that the form makes `readonly` does not lock the picker by itself, so bind `[readOnly]` too, as in `[readOnly]="team.color().readonly()"`.

In a native form, set `name` to submit the color.

::preview name="color-picker-field" previewClass="h-90"

## Disabled

`disabled` takes every part out of use. `readOnly` keeps the parts in the tab order and stops changes.

::preview name="color-picker-disabled"

## API Reference

### ColorPicker

The `t0ColorPicker` directive goes on any element and wraps the ui-sdk color picker.

| Input          | Type                                                              | Default  |
| -------------- | ----------------------------------------------------------------- | -------- |
| `value`        | `string`                                                          | -        |
| `defaultValue` | `string`                                                          | black    |
| `space`        | `"hsv" \| "hsl" \| "srgb" \| "oklch"`                             | `"hsv"`  |
| `format`       | `"hex" \| "srgb" \| "hsl" \| "oklch"`, or another space of CSS    | that of `space` |
| `gamut`        | `"srgb" \| "p3" \| false`                                         | `"srgb"` |
| `disabled`     | `boolean`                                                         | `false`  |
| `readOnly`     | `boolean`                                                         | `false`  |
| `required`     | `boolean`                                                         | `false`  |
| `name`         | `string`                                                          | -        |
| `form`         | `string`                                                          | -        |
| `controller`   | `ColorPickerController`                                           | -        |
| `debug`        | `boolean`                                                         | `false`  |
| `class`        | `string`                                                          | -        |

A picker always has a color, so `required` only sets `data-required`. `createColorPickerController()` of `@ui-sdk/angular/color-picker` makes a controller, and its `setValue()` sets the color from anywhere.

| Output                | Type                                 |
| --------------------- | ------------------------------------ |
| `(valueChange)`       | `string`                             |
| `(beforeValueChange)` | `{ value, color, reason, cancel() }` |
| `(valueCommit)`       | `{ value, color, reason }`           |
| `(touch)`             | `void`                               |

`(beforeValueChange)` runs before each change, and its `cancel()` keeps the color as it is. `(touch)` emits when focus leaves the picker.

Read `state()` from a template reference, as in `#picker="t0ColorPicker"`, to show the color in your own markup. It holds `value`, `color`, `space` and `outOfGamut`. The parts have `state()` too.

### ColorPickerArea

The `t0ColorPickerArea` directive goes on the element that holds the area's thumb. A press on it moves the thumb there.

| Input   | Type           | Default                    |
| ------- | -------------- | -------------------------- |
| `x`     | `ColorChannel` | the first one of the space |
| `y`     | `ColorChannel` | the next one of the space  |
| `class` | `string`       | -                          |

### ColorPickerAreaCanvas

The `t0ColorPickerAreaCanvas` directive goes on a `canvas` in the area, before the thumb. It takes `x`, `y` and `class`, and has the channels of its area unless you set them.

### ColorPickerAreaThumb

The `t0ColorPickerAreaThumb` directive goes on an empty element in the area. It takes `x`, `y` and `class`. It is a slider for a screen reader, which reads both channels in English. Set `aria-label` and `aria-valuetext` for another language.

### ColorPickerSlider

The `t0ColorPickerSlider` directive goes on the element that holds a slider's thumb.

| Input         | Type                           | Default        |
| ------------- | ------------------------------ | -------------- |
| `channel`     | `ColorChannel`                 | -              |
| `orientation` | `"horizontal" \| "vertical"`   | `"horizontal"` |
| `class`       | `string`                       | -              |

### ColorPickerSliderThumb

The `t0ColorPickerSliderThumb` directive goes on an empty element in a slider. It takes `channel`, `orientation` and `class`, and has those of its slider unless you set them.

### ColorPickerInput

The `t0ColorPickerInput` directive goes on an `input`. It reads a CSS color on `Enter` and when focus leaves it. Text that is not a color goes back to the value. Inside a `t0InputGroup` the group draws its box.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### ColorPickerChannelInput

The `t0ColorPickerChannelInput` directive goes on an `input` and edits one channel as a number.

| Input     | Type           | Default |
| --------- | -------------- | ------- |
| `channel` | `ColorChannel` | -       |
| `class`   | `string`       | -       |

### ColorPickerSwatch

The `t0ColorPickerSwatch` directive goes on an empty element and shows the color, over a checkerboard when light passes through it.

| Input   | Type                | Default     |
| ------- | ------------------- | ----------- |
| `size`  | `"default" \| "sm"` | `"default"` |
| `class` | `string`            | -           |

### ColorPickerEyeDropper

The `t0ColorPickerEyeDropper` component goes on a `button`. It draws a pipette unless you put another icon in it.

| Input     | Type            | Default     |
| --------- | --------------- | ----------- |
| `variant` | `ButtonVariant` | `"outline"` |
| `size`    | `ButtonSize`    | `"icon"`    |
| `class`   | `string`        | -           |

### ColorPickerSwatches

The `t0ColorPickerSwatches` directive goes on the element around the presets. Name it with `aria-label`.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### ColorPickerSwatchItem

The `t0ColorPickerSwatchItem` directive goes on a `button`.

| Input   | Type     | Default  |
| ------- | -------- | -------- |
| `value` | `string` | required |
| `class` | `string` | -        |
