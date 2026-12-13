Use it when one place shows one of several states in turn, such as Save, Saving and Saved in a button, or the copy and the check icon of a copy button. The states fade into each other, and the width follows the one on show. For a panel that opens use Collapsible, and for content a person switches between use Tabs.

Give each state a `t0ActionSwapItem` with a `value`, as a direct child of `t0ActionSwap`, and set `[value]` on the swap to the one to show. The swap holds no state and has no output: your code decides when the value changes. The others stay in the page, hidden and `inert`, so write all of them and no `@if`. With a value that no item has, it shows nothing.

In a button, put the swap inside `t0Button` and never around it. The button then keeps focus and takes its name from the item on show, so leave out `aria-label` unless the items are icons. Pass the promise of the request to `$event.waitUntil()` in `(action)`, so a second press does nothing, and set `pendingAnnouncement`. A screen reader does not always read a new name on the focused button, so call `announce('Saved')` from `@ui-sdk/core` when it is done. For a status text outside a button, put `aria-live="polite"` on the element around the swap.

`stable` keeps the width of the widest item, for a button in a row or a table that must not move. `class="w-full justify-items-start"` aligns the items to the start of a wide box. Without `stable` an item does not wrap, so keep it to a few words.

An item lays out its icon and its text in a row. In a button the space between them is the button's, and elsewhere you change it with a `gap-*` class. Leave `data-icon` off an icon in an item: the button would take its smaller padding in every state.

An item may hold buttons, such as Cancel and Confirm. When the item with focus goes out, focus goes to the first control of the new one, so put the safe choice first. Give such an item `class="px-1"`, or the swap clips the focus ring at its sides.
