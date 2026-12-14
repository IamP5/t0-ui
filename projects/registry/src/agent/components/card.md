`t0Card` and its parts only add classes and a `data-slot`. None of them is a ui-sdk part, so an agent sees the controls inside a card and not the card itself. `t0CardTitle` writes no heading role, as in shadcn/ui: put it on an `<h2>` or another heading when the title starts a section.

`size` on `t0Card` is `default` or `sm`, and `sm` tightens the spacing and the title. Inside, write `t0CardHeader`, `t0CardContent` and `t0CardFooter` in that order. Put `t0CardTitle`, `t0CardDescription` and `t0CardAction` in the header: the header makes a second column for the action and puts it in the top right corner. Add `class="border-b"` to the header to draw a line under it with room below.

A footer draws a top border on a muted background, and the card drops its own bottom padding for it. An `<img>` as the first child of the card fills the top edge: the card drops its top padding and rounds the image's corners.

A card has no motion of its own. Build these from other parts:

- A number: `t0AnimatedCounter` in a `<span>` inside `t0CardTitle`, and `t0Sparkline` in `t0CardContent`. Do not put the counter on `t0CardTitle` itself, because both take `class`.
- A card that is one link and lifts: put `t0Card` with `motion-morph` inside `<a uiButton class="group/lift">`, and write the hover as `group-hover/lift:` on the card. The link must not move, or the card loses the pointer at its edge. Give the link `aria-labelledby` with the id of the title. Draw its focus with `group-focus-visible/lift:outline-2` on the card and not with a ring, because the card has a `dark:ring-*` of its own in some styles.
- A card that opens: `t0Collapsible` around the card, `class="gap-0"` on the card, and `t0CollapsiblePanel` with `motion-collapse` after the header. Give the `t0CardContent` inside the panel `pt-(--card-spacing)`. The trigger goes in `t0CardAction`.
