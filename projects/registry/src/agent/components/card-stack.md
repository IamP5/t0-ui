Use it for a short pile of things a person decides on one at a time, with one of two answers: skip or save, decline or accept. For a list a person compares, use a plain list of Items. For slides to go through in both directions, use Carousel.

Put one `t0CardStackItem` for each thing in `t0CardStack`, with a `t0Card` in it. The first one is on top. Give the stack an `aria-label`, and each item a `[value]` of its own and an `[attr.aria-label]` with its name.

A swipe cannot be seen and not everyone can make one. Always put a button for each direction next to the stack, and call `swipe('left')` and `swipe('right')` on `#stack="t0CardStack"` from it. Set `focusableWhenDisabled` on them with `[disabled]="stack.empty()"`, so that the focus does not get lost with the last card. Offer `undo()` too. Add `<p role="status" class="sr-only">` with a text while `stack.empty()` is true, because nothing else says that the last card left.

`(dismiss)` emits `{ value, direction, reason }` before a card leaves, and `cancel()` keeps it. Save the answer there or in `(dismissedChange)`, which emits the list of all cards that left, also after an undo. Bind `[(dismissed)]` only when the app has to own that list. `left` and `right` are sides of the screen in both text directions.

Do not take the card out of your list in `(dismiss)`: it would be gone with no motion, and `undo()` could not bring it back. The stack hides it and makes it `inert`. To add cards, append them to the list. To keep the page small, take out cards that left earlier. The stack forgets them, and a card that shows again later needs a new `value`.

Show something in the stack when `stack.empty()` is true, such as an Empty with a button that calls `reset()`. Where the app takes its cards out of the list, ask the list instead.

`data-direction` on an item says where it goes when the person lets go. Use it with a `group/…` class to show what the side means, with `motion-effects` on what fades.

The cards are as wide as the stack and as tall as the tallest one, so limit the width on the parent. Change the look with `--card-stack-peek`, `--card-stack-shrink` and `--card-stack-bleed` in a class of the stack. Do not set a `translate`, `scale`, `rotate` or `transition` on an item, because the stack writes them.

An agent sees one `card-stack` entry by its label, with `swipe`, `undo` and `reset`, and one `drag` entry for the top card.
