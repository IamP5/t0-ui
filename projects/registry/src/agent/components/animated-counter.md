Use it for a short number that people watch change, such as a price, a total or a follower count. Each digit rolls to its new value like an odometer. For a number that changes many times a second, for many numbers in a table, or for one in running text, use `t0CountUp` of `@t0/text`. For a plain number write the text with no component.

Put `t0AnimatedCounter` on a `p`, `span` or `dd` with no children, and bind `[value]`. The component draws all the content, so write no prefix or suffix inside it. A currency, a percent sign, a unit or a compact notation comes from `[format]`, which takes the options of `Intl.NumberFormat`, such as `{ style: 'currency', currency: 'EUR' }`. Pass a value that is not rounded and not formatted. Percent takes 0.12 for 12%.

Size, weight and color come from the text around it, or from classes on the element: `class="text-4xl font-semibold"`.

The first value is drawn at once. To roll from 0 on first view, put `t0InView margin="0px" #view="t0InView"` on the element or on one around it, and bind `[start]="view.entered()"`. The number on the screen at load then stays as it is. `start` only replays the roll from 0. It does not hold back a change of `value`.

`locale` is for a number in another language than the app. Leave it out otherwise.

The formatted value is there for a screen reader, so add no `aria-label`. A change is not announced: put `aria-live="polite"` on the element around it when the change answers a press.
