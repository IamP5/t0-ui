Use it to show how parts share a whole when there are more than about six of them, or when the parts have parts, such as folders by size or spending by kind. For a few parts use a pie or a bar chart, and for exact numbers a table.

Put `t0Treemap` on a `ul` with an `aria-label`, and `t0TreemapItem` on each `li` in an `@for`. Give it a key, the same one as `track`, and a `value`. Put a `t0TreemapLabel` and a `t0TreemapValue` into it. Sort the data from the largest to the smallest, because a screen reader and the keyboard follow the order of the page. Join the smallest parts into one named "Other" when there are more than about 30.

The places are worked out for you, so put no position, width, height, margin or padding on a tile. The area is as wide as its container with the shape `aspect-video`. For a fixed height use `class="aspect-auto h-80"`.

`[color]` from 1 to 5 is a chart color, for tiles of one group. When the chart colors of the theme are grays or shades of one color, set your own on the `ul`, such as `[--chart-2:var(--color-emerald-500)]`. `[level]` from 1 to 4 is how strong it is, for a second number. Both are only colors, so write what they mean into the text.

For a tile that can be pressed, put `button t0TreemapButton` into the `li`, with the label and the value inside, and listen to its `click`. When only some tiles have one, put an icon such as a folder into their labels. Do not listen on the `li`. To open a folder, replace the data in the click. The new tiles grow out of the pressed one and the focus goes to the first. On the way back, replace the data and then call `focusItem(key)` of the `Treemap` with the key of the folder you left.

A tile is an element of your own `@for`, so here `animate.leave="motion-leave"` on the `li` is right. It lets the old tiles fade out when others take their place. Add no other animation to a tile.

A small tile hides its text. When the text matters, make the tiles buttons with `[attr.aria-pressed]` and show the details of the pressed one under the treemap. Do not use a tooltip for that, because a touch screen has none.

For groups, put a second `ul t0Treemap` into a tile, with its own `aria-label` and `class="m-1 aspect-auto w-auto min-h-0 flex-1"`.
