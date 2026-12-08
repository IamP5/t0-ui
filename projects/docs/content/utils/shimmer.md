---
title: shimmer
description: Utilities for adding a shimmer effect to text elements.
---

::preview name="shimmer-text"

## Installation

If your app was set up with the `init` item, you already have `shimmer`. It ships in `motion.css`, which `init` copies to `src/styles/motion.css` and imports in `src/styles.css`.

Otherwise, add the motion stylesheet:

```bash
npx shadcn@4.24.1 add @t0/motion
```

Then import it in your global CSS file, after Tailwind:

```css title="src/styles.css"
@import "tailwindcss";
@import "./styles/motion.css";
```

## Usage

t0-ui ships the `shimmer` class and tunes it with CSS variables. shadcn's modifier classes, such as `shimmer-color-*` and `shimmer-once`, are not in `motion.css`: set the variable with an arbitrary property instead, as the sections below show.

| Class or variable | Styles |
| --- | --- |
| `shimmer` | `background-clip: text;` <br /> `animation: tw-shimmer calc(var(--shimmer-duration, 2s) * var(--motion-speed) * var(--motion-movement)) linear infinite;` |
| `--shimmer-color` | The highlight color. Defaults to the text color at a fifth of its opacity. |
| `--shimmer-duration` | The time of one sweep. Defaults to `2s`. |
| `--shimmer-spread` | The width of the highlight band. Defaults to `calc(3ch + 40px)`. |
| `--shimmer-angle` | The tilt of the highlight band. Defaults to `20deg`. |
| `--shimmer-image` | The gradient. `none` turns the effect off. |
| `--shimmer-text-fill` | The fill of the text. Defaults to `transparent`, so the gradient shows through. |

Add `shimmer` to a text element.

```angular-html
<p class="shimmer text-muted-foreground">Generating response&hellip;</p>
```

The shimmer is built on `currentColor`, so it adapts to the element:

- The highlight is derived from the text color, with no configuration needed.
- It works on any color, from `text-muted-foreground` to brand colors.
- In dark mode, the highlight automatically brightens to stay visible.

The effect is pure CSS. The text is painted with `background-clip: text`, and the highlight sweeps across it in a seamless loop.

## With Marker

The shimmer composes with any part that renders text. A common pattern is a `Marker` showing a live status while the assistant is working:

::preview name="shimmer-marker"

```angular-html
<div t0Marker role="status">
  <span t0MarkerIcon><svg t0Spinner></svg></span>
  <span t0MarkerContent class="shimmer">Thinking&hellip;</span>
</div>
```

## Color

Set `--shimmer-color` to choose the highlight color. It takes a theme color or any color value.

::preview name="shimmer-color"

```angular-html
<p class="shimmer [--shimmer-color:var(--color-blue-500)]">Generating response&hellip;</p>
<p class="shimmer [--shimmer-color:#378ADD]">Generating response&hellip;</p>
```

## Duration

Set `--shimmer-duration` to the time of one sweep. The default is `2s`. The time is multiplied by `--motion-speed`, which the motion level of your theme sets, and the `none` level and a reduced-motion preference stop the sweep.

::preview name="shimmer-duration"

```angular-html
<p class="shimmer [--shimmer-duration:1s]">Generating response&hellip;</p>
```

## Spread

Set `--shimmer-spread` to the width of the highlight band. The default is `calc(3ch + 40px)`: a fixed base plus a `3ch` term that scales with the font size.

::preview name="shimmer-spread"

```angular-html
<p class="shimmer [--shimmer-spread:--spacing(24)]">Generating response&hellip;</p>
```

For one-off values, use any length or percentage:

```angular-html
<p class="shimmer [--shimmer-spread:5rem]">Generating response&hellip;</p>
```

## Angle

Set `--shimmer-angle` to the tilt of the highlight band. The default is `20deg`.

::preview name="shimmer-angle"

```angular-html
<p class="shimmer [--shimmer-angle:45deg]">Generating response&hellip;</p>
```

## Reverse

There is no `shimmer-reverse` class. To sweep the highlight the other way, write a class of your own in `src/styles.css`, outside any layer, so it wins over the utility. In RTL layouts the sweep already follows the reading direction. See [RTL](#rtl).

```css title="src/styles.css"
.shimmer-reverse {
  animation-direction: reverse;
}
```

## Play Once

There is no `shimmer-once` class either. A class of your own plays a single sweep instead of looping, useful as a reveal when streaming completes:

```css title="src/styles.css"
.shimmer-once {
  animation-iteration-count: 1;
}
```

```angular-html
<p class="shimmer shimmer-once [--shimmer-duration:1.1s]">Response generated.</p>
```

## Disabling the Shimmer

Set `--shimmer-image` to `none` and `--shimmer-text-fill` to `currentColor` to turn the effect off and render the text normally. Variables do not depend on class order, so the typical use is responsive or stateful:

::preview name="shimmer-none"

```angular-html
<p class="shimmer md:[--shimmer-image:none] md:[--shimmer-text-fill:currentColor]">Generating response&hellip;</p>
```

## Fallback

The shimmer is built on modern color features, [relative color syntax](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_colors/Relative_colors) and `color-mix()`, which are available in all current browsers. In older browsers without support, the highlight gradient is dropped and the text can render transparent. If you target older browsers, apply `shimmer` conditionally with a `supports-*` variant:

```angular-html
<p class="supports-[color:oklch(from_white_l_c_h)]:shimmer">Generating response&hellip;</p>
```

## Reduced Motion

When the user prefers reduced motion, the sweep stops and the text renders in its own color. There is nothing to configure. The motion level `none` on `data-motion` does the same.

## RTL

To set up RTL, see the [RTL guide](/docs/rtl).

The sweep follows the reading direction, left to right in LTR and right to left under `dir="rtl"`, with no extra classes.

::preview name="shimmer-rtl"
