Use it to show JSON to a person who reads it: the body of a request, a log entry, a setting. For text in any language, or JSON that nobody opens and closes, use Code Block. For items of an app, such as files, use Tree View.

Bind the parsed value to `[value]`, not a text. It also takes what `JSON.stringify` takes, such as a date. Give `t0JsonViewer` an `aria-label`, which names the tree. `name` is the word at the start of each path, such as `order` in `order.items[0].sku`.

`defaultExpandedDepth` says how many levels are open at first, and 1 is the default. The rows a person opened stay open when `value` changes. To open or close rows from a button, pass a `createTreeController()` to `[controller]` and call `expandAll()`, `collapseAll()` or `expand('order.items')`.

A closed object shows its first three keys. A long list shows `pageSize` items and a row that shows more. The component has no height of its own: put it in a `t0ScrollArea`, or in an element with `max-h-*` and `overflow-auto`.

The words it writes are English. In an app in another language set `copyLabel`, `copiedLabel`, `itemsLabel`, `moreLabel` and `hiddenLabel`. All but `copiedLabel` are functions that get a path or a count.

Do not add a copy button for each row. The row under the mouse and the row with focus have one. For the whole value, the button is on the first row.

Each value has `data-type`, which is `string`, `number`, `boolean`, `null`, `undefined`, `object` or `array`. Change a color with a class on the component, such as `**:data-[type=string]:text-emerald-700`.
