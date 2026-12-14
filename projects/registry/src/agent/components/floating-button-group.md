Use it for the actions of a selection, or for controls that float over a map or a canvas. For a toolbar that is always there use Toolbar, and for buttons that only look joined use Button Group.

Keep the bar in the template and bind `[open]`. Do not put it in an `@if`, which takes it away with no exit. Set `[presenceEnter]="false"` when the bar can be open at page load.

The bar sets no position. Write one: `class="fixed inset-x-0 bottom-6 z-50 mx-auto"` for the window, or `absolute` in a `relative` container. A column at the right edge takes `orientation="vertical" side="end"` and `class="fixed inset-y-0 end-6 z-50 my-auto h-fit"`. `side` sets where the bar slides in from, not where it is. The bar scrolls when its place is too narrow, so on a phone use `size="icon-sm"` with an `aria-label` for most buttons.

Give the bar an `aria-label`, and every icon button an `aria-label` and `size="icon-sm"`. Inside the bar use `t0FloatingButtonGroupItem`, not `t0Button`. A menu trigger takes `t0ToolbarItem`, a text field is `t0ToolbarInput`, and a toggle group joins on its own.

For a selection, write these three yourself:

- A live region outside the bar: `<p aria-live="polite" class="sr-only">{{ selected().length }} selected</p>`.
- `(keydown.escape)` on the element around the list and the bar, which clears the selection.
- The last count in the bar, because the bar is still on its way out when nothing is selected.

Focus goes back to where it came from when the bar closes. Do not move it yourself.
