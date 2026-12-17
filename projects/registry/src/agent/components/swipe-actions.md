Use it for a list row with one to three quick actions behind it, as a mail app has. One `t0SwipeActions` is one row, so put one in each `<li>` of the list. For actions that always show, use buttons in an Item, and for a menu alone use Dropdown Menu.

Give each row an `aria-label` that tells it from the others. Inside it put one `t0SwipeActionsContent` with the row itself, and a `t0SwipeActionsGroup` with `side="start"`, `side="end"` or both. `start` is the left edge in left to right text.

A swipe cannot be seen and not everyone can make one. Always put a visible button in the content that offers the same actions: a Dropdown Menu, or a button that calls `show('end', { focus: true })` on `#row="t0SwipeActions"`.

Each action is a `<button t0SwipeAction>` and listens to `(action)`. Give an icon-only action an `aria-label` that holds the name of the row, such as "Delete Budget.xlsx", because the same action is in every row. `variant` is `secondary` unless you set `default`, `outline`, `ghost` or `destructive`. Set `fullSwipe` on at most one action of a group to run it with a swipe across the row, or with a fast flick past the actions. `haptics` on the row adds a short vibration for touch. Offer an undo for an action that deletes. Where there is none, mark it with `data-agent-confirm`.

The row closes by itself after an action, on Escape and on a press elsewhere, so do not close it in the handler. To keep it open, call `cancel()` in `(beforeOpenChange)` when `reason` is `item-press`. Bind `[(open)]` only when the app has to know the side.

`disabled` on the row closes it and takes the actions away, not the controls of its content. To animate a row out of the list, use `presenceList`, and put `t0Presence` with `class="motion-presence motion-fade motion-morph grid grid-rows-[1fr] data-starting-style:grid-rows-[0fr] data-ending-style:grid-rows-[0fr] data-ending-style:has-data-running:delay-[calc(var(--motion-duration-moderate)*var(--motion-speed)*var(--motion-movement))]"` on the `<li>`, around a `min-h-0 overflow-clip` element. The `delay` lets the content leave before the height closes. Write the space between rows as a padding inside that, not as a `gap`.

The content draws `bg-background`. On another surface give it the color of that surface, such as `class="bg-card"`. Do not set a `translate` or a `transition` on it.

An agent sees one `swipe-actions` entry by the label of the row, with `openStart`, `openEnd` and `close`, and one `button` entry for each action that shows.
