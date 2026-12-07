`t0Card` and its parts only add classes and a `data-slot`. None of them is a ui-sdk part, so an agent sees the controls inside a card and not the card itself. `t0CardTitle` writes no heading role, as in shadcn/ui: put it on an `<h2>` or another heading when the title starts a section.

`size` on `t0Card` is `default` or `sm`, and `sm` tightens the spacing and the title. Inside, write `t0CardHeader`, `t0CardContent` and `t0CardFooter` in that order. Put `t0CardTitle`, `t0CardDescription` and `t0CardAction` in the header: the header makes a second column for the action and puts it in the top right corner. Add `class="border-b"` to the header to draw a line under it with room below.

A footer draws a top border on a muted background, and the card drops its own bottom padding for it. An `<img>` as the first child of the card fills the top edge: the card drops its top padding and rounds the image's corners.
