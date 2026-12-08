---
title: scroll-fade
description: Utilities for adding a fade effect to the edges of a scroll container.
---

::preview name="scroll-fade-vertical" previewClass="h-auto"

## Installation

If your app was set up with the `init` item, you already have `scroll-fade`. It ships in `motion.css`, which `init` copies to `src/styles/motion.css` and imports in `src/styles.css`.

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

| Class | Styles |
| --- | --- |
| `scroll-fade` | Fade mask on the top and bottom edges. <br /> `animation-timeline: scroll(self y);` |
| `scroll-fade-y` | Fade mask on the top and bottom edges. <br /> `animation-timeline: scroll(self y);` |
| `scroll-fade-x` | Fade mask on the start and end edges, mirrors in RTL. <br /> `animation-timeline: scroll(self inline);` |
| `scroll-fade-t` | Fade mask on the top edge. <br /> `animation-timeline: scroll(self y);` |
| `scroll-fade-b` | Fade mask on the bottom edge. <br /> `animation-timeline: scroll(self y);` |
| `scroll-fade-l` | Fade mask on the left edge. <br /> `animation-timeline: scroll(self x);` |
| `scroll-fade-r` | Fade mask on the right edge. <br /> `animation-timeline: scroll(self x);` |
| `scroll-fade-s` | Fade mask on the start edge, mirrors in RTL. <br /> `animation-timeline: scroll(self inline);` |
| `scroll-fade-e` | Fade mask on the end edge, mirrors in RTL. <br /> `animation-timeline: scroll(self inline);` |
| `scroll-fade-<number>` | Fade size of `calc(var(--spacing) * <number>)`. |
| `scroll-fade-[<value>]` | Fade size of `<value>`. |
| `scroll-fade-{t,b,s,e}-<number>` | Fade size of `calc(var(--spacing) * <number>)` on one edge. |
| `scroll-fade-{t,b,s,e}-[<value>]` | Fade size of `<value>` on one edge. |
| `scroll-fade-none` | No fade. |

Add `scroll-fade` or `scroll-fade-y` to the scroll container, i.e. the element that has `overflow-y-auto`.

```angular-html
<div class="scroll-fade overflow-y-auto">...</div>
```

The fade is scroll-aware and tracks the scroll position:

- At rest, the top edge is crisp and the bottom edge fades to hint at more content.
- As you scroll, a fade appears at the top and both edges stay faded mid-scroll.
- At the end, the bottom edge sharpens to show you have reached the last item.

The fade is applied with `mask-image`, so it dissolves the content itself rather than overlaying a color. The mask uses a linear fade from transparent to black, so it adapts to any background without configuration. If your scroll area sits inside a card, put the background and border on a wrapper and `scroll-fade` on the inner scroller, so the fade dissolves the content and not the card.

The `MessageScroller` part puts `scroll-fade-b` on its scrolling viewport.

## No Overflow, No Fade

If the content does not overflow, no fade is shown. You can apply `scroll-fade` to any list without checking whether it scrolls.

::preview name="scroll-fade-overflow" previewClass="h-auto"

## Horizontal Scrolling

Use `scroll-fade-x` on containers that scroll horizontally, i.e. the element that has `overflow-x-auto`.

::preview name="scroll-fade-horizontal" previewClass="h-64"

```angular-html
<div class="flex scroll-fade-x overflow-x-auto">...</div>
```

The horizontal fade is direction-aware. Under `dir="rtl"`, the crisp edge and the fade follow the reading direction with no extra classes needed. `scroll-fade-<number>` and `scroll-fade-none` work the same for both axes.

## Edge Fades

Use edge utilities when only one edge should track the scroll position.

::preview name="scroll-fade-edge" previewClass="h-auto"

```angular-html
<div class="scroll-fade-b overflow-y-auto">...</div>
```

The edge utilities are scroll-aware. Start edges fade in after you scroll away from the start, and end edges fade out when you reach the end. Use `scroll-fade-t`, `scroll-fade-b`, `scroll-fade-l`, and `scroll-fade-r` for physical edges. Use `scroll-fade-s` and `scroll-fade-e` for logical inline edges that mirror in RTL.

## Fade Size

The fade depth defaults to `12%` of the container, capped at `40px` so tall scrollers stay subtle. Use `scroll-fade-<number>` to set a fixed size on the spacing scale instead, the same way `scroll-mt-<number>` works.

::preview name="scroll-fade-size" previewClass="h-auto"

```angular-html
<div class="scroll-fade overflow-y-auto scroll-fade-24">...</div>
```

For one-off values, use an arbitrary length or percentage:

```angular-html
<div class="scroll-fade overflow-y-auto scroll-fade-[15%]">...</div>
```

To fade opposite edges by different amounts, use the per-edge modifiers `scroll-fade-t-<number>`, `scroll-fade-b-<number>`, `scroll-fade-s-<number>`, and `scroll-fade-e-<number>`. They override `scroll-fade-<number>` on the edge they target and accept arbitrary values too.

```angular-html
<div class="scroll-fade overflow-y-auto scroll-fade-b-8 scroll-fade-t-2">...</div>
```

Use the logical `s`/`e` modifiers for horizontal scrollers so the sizes mirror in RTL.

The fade eases in and out over a fixed scroll distance rather than appearing instantly. That distance is the `--scroll-fade-reveal` variable, `96px` by default and independent of the fade depth. Lower it for a snappier reveal or raise it for a more gradual one:

```angular-html
<div class="scroll-fade overflow-y-auto [--scroll-fade-reveal:64px]">...</div>
```

## Disabling the Fade

Use `scroll-fade-none` to remove the fade. On `scroll-fade`, `scroll-fade-y` and `scroll-fade-x` it works in any class order, so the typical use is responsive or stateful:

```angular-html
<div class="scroll-fade overflow-y-auto md:scroll-fade-none">...</div>
```

::preview name="scroll-fade-none" previewClass="h-auto"

## Fallback

The scroll-aware behavior is implemented with [CSS scroll-driven animations](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll-driven_animations), with no JavaScript and no scroll listeners. In browsers that do not support scroll-driven animations, `scroll-fade` falls back to a static fade on both edges, and edge utilities fall back to a static fade on the selected edge.

Since the mask is applied to the scroll container itself, a visible scrollbar fades with the content at the edges. Pair `scroll-fade` with `no-scrollbar`, which ships in the same stylesheet, if you want to hide the scrollbar entirely.

## RTL

To set up RTL, see the [RTL guide](/docs/rtl).

`scroll-fade-x` follows the reading direction. At rest, the start edge is crisp and the end edge fades. Under `dir="rtl"` that means a crisp right edge and a fade on the left, mirrored from LTR. The mirrored mask reads the `dir` attribute on the scroller or an element around it.

::preview name="scroll-fade-rtl" direction="rtl"
