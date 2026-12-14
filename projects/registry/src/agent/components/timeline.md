Use it for dated events in order: an activity feed, a changelog, the progress of an order. For steps a person walks through and fills in, use a form with Tabs or Progress. For rows a person sorts or compares, use Table.

Give `t0Timeline` an `aria-label`. It is a list with one tab stop, and the arrow keys move between the events. Write a `t0TimelineMarker` and a `t0TimelineConnector` in every `t0TimelineItem`, then the title, the time and the description. The last event hides its connector, so write no condition for it. `t0TimelineTime` goes on a `time` element with a `datetime`. Any other content, such as a link or a `t0Collapsible`, goes after the description.

For a process, set `status` on each item to `complete`, `current` or `upcoming`. The parts read it, and the line of a complete event draws when the status changes. The marker shows the status to the eye alone, so say it in the title or the description too. Set `variant="icon"` on `t0Timeline` when the markers hold an icon or a number. Then put one in every marker, since an empty circle looks like a checkbox. Never put an icon in the dot of the default variant.

`--timeline-marker` and `--timeline-gap` on `t0Timeline` set the size of a marker and the space between events. Change those, as in `class="[--timeline-gap:--spacing(10)]"`, and not `gap-*` on the timeline or `size-*` on a marker, or the line no longer meets the markers.

To reveal events on scroll, write `t0InView` and `class="motion-reveal [--motion-index:var(--timeline-index)]"` on each item. No `t0Stagger` is needed, because the timeline counts its events. The delay stops growing at `--motion-stagger-max`, so from the eleventh event on they all enter at once. For a longer list, write `[--motion-index:mod(var(--timeline-index),5)]` to count again after every five events, or leave `--motion-index` out so each event enters as you reach it. Set `feed`, and `busy` while loading, for a list that grows as people scroll.

`orientation="horizontal"` makes a row whose events share the width. Keep it to four or five short titles, and use the vertical one on a phone.
