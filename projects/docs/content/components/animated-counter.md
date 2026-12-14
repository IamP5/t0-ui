---
title: Animated Counter
description: A number whose digits roll to the new value, with any format of Intl.NumberFormat.
---

::preview name="animated-counter"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/animated-counter
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/presence
```

::step Copy and paste the following code into your project.

::source name="animated-counter" title="components/ui/animated-counter/animated-counter.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
```

```angular-html
<p t0AnimatedCounter [value]="followers()" class="text-4xl font-semibold"></p>
```

Bind `value` to your number. The first value is drawn as it is, and each change rolls the digits that differ: up when the number grows, down when it shrinks. The sign does not count, so from -5 to -3 the digits roll down. A digit goes from 9 on to 0, as on an odometer.

## Composition

The component draws all the content of its element, so the element has no children. Put it on any element that holds text, such as a `p`, a `span` or a `dd`. Its size, weight and color are those of the text around it, and you change them with classes.

Digits that are added or taken away fade while the width follows. A sign, a separator or a currency that changes fades into the new one. With reduced motion the digits change at once and only the fades stay. With the motion level at `none` everything changes at once.

## Currency

`format` takes the options of `Intl.NumberFormat`.

::preview name="animated-counter-currency"

## Percent

With `signDisplay` the number shows its sign.

::preview name="animated-counter-percent"

Write an object that does not change in your class, or as a literal in the template. A method that returns a new object each time formats the number again on every check.

## On First View

Bind `start` to `entered()` of `t0InView`, and the digits roll up from 0 when the number scrolls into view. They settle from left to right.

::preview name="animated-counter-in-view"

```bash
npx shadcn@4.24.1 add @t0/in-view
```

A number that is on the screen when the page loads keeps its value and does not roll. So does one that the server drew. Keep `margin="0px"`, or the visitor sees the value at the edge of the screen before it starts at 0.

Each time `start` turns from false to true the digits roll from 0 again. `start` does not hold a change back: a new `value` rolls while it is false too.

## Slot Machine

The wheel of a digit is the `motion-roll` utility, which moves a column of equal rows to the row at `--motion-roll-index`. Use it on rows of your own. Here each reel takes longer than the one before it, and `--motion-index` starts it a little later, so all of them spin and settle in order.

::preview name="animated-counter-slot"

The reels are `aria-hidden`, and a text in a live region says the result.

## Languages

Set `locale` to format in another language than the `LOCALE_ID` of your app. The digits are those of the language, such as Arabic or Devanagari ones. A number always runs from left to right, and the currency stands on the side where the language writes it.

```angular-html
<p t0AnimatedCounter [value]="1234.5" locale="ar-EG" [format]="{ style: 'currency', currency: 'EGP' }"></p>
```

Use one locale on the server and in the browser, or the number changes as the page loads.

## Accessibility

- A screen reader reads the formatted value as one text. The wheels are `aria-hidden`.
- A change is not announced. Where it answers something the person did, put `aria-live="polite"` on the element around the number. Do not do this for a number that changes by itself every few seconds.
- A copy of the text gives the formatted value.

## Which Counter

`t0AnimatedCounter` rolls each digit, so it fits a short number that people watch, such as a price or a total. `t0CountUp` of `@t0/text` counts through the values between the old one and the new one, in plain text. Take `t0CountUp` for a number that changes many times a second, for many numbers in a table, or for one in running text that may wrap.

## API Reference

### AnimatedCounter

The `t0AnimatedCounter` component goes on any element.

| Input    | Type                       | Default     |
| -------- | -------------------------- | ----------- |
| `value`  | `number`                   | required    |
| `format` | `Intl.NumberFormatOptions` | `{}`        |
| `locale` | `string`                   | `LOCALE_ID` |
| `start`  | `boolean`                  | `true`      |
| `class`  | `string`                   | -           |

The digits have one width, through `tabular-nums`. In a font without such figures a digit stands in the middle of the width of a 0.

The wheels roll on the morph timing. To change it, set `--motion-duration` on them from the component: `class="[&_.motion-roll]:[--motion-duration:var(--motion-duration-slower)]"`.
