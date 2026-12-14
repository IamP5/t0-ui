Use it where people put things in an order of their own: a queue, the steps of a task, the fields of a form, the tiles of a dashboard. For an order that follows from the data, sort the array and use a list with `t0Flip`. For rows of a table it does not work, because a drag shows a copy of the row outside the table.

The app owns the array. Write `<ul t0ReorderableList #list="t0ReorderableList" aria-label="Tasks" [(order)]="tasks">`, where `tasks` is a `signal` with the array. Loop over `list.items()`, never over the array itself, or the other items do not make room during a drag. Track by the key and never by `$index`.

On each `<li t0ReorderableItem>` set `[value]` to the key of the item: the item itself for strings and numbers, its `id` for objects. Set `[itemKey]` on the list when the key is something else. Set `[label]` to the name of the item when its text holds more than that, because screen readers and agents use it.

Put one `<button t0ReorderableHandle>` in each item, with a `<svg lucideGripVertical />` and an `aria-label` such as "Reorder Low Tide". The handle is the only place that starts a drag, so other controls in the item work as usual. Do not add `t0Button`, `t0Drag` or a key handler to it. For tiles, put the whole tile in the handle with `class="h-20 w-full flex-col"`, and take the border and the padding off the item.

An item looks like an outlined `t0Item`. Use `t0ItemContent`, `t0ItemTitle` and `t0ItemDescription` in it, and do not put `t0Item` on the same element. It draws `bg-background`. On another surface give it the color of that surface, such as `class="bg-card"`. Do not set a `translate`, a `scale` or a `transition` on it. It needs no `t0Flip` either: the list glides its items, also when the app sorts, adds or removes one.

Also offer the moves without a drag, as a Dropdown Menu in each item whose items call `list.move(value, index)`.

`orientation` is `vertical` unless you set `horizontal` or `grid`. A grid needs its columns, such as `class="grid-cols-3"`. A list in an element that scrolls up and down needs `overflow-x-hidden` there.

To refuse an order, call `cancel()` in `(beforeOrderChange)`. `disabled` on an item keeps people from picking it up, and other items still move past it. `disabled` on the list locks all of them.

An agent sees one `reorderable-list` entry by the label of the list, with its items and the action `move`, which takes the key of an item and an index from 0.
