Use it for a short label that changes into one with mostly the same letters, such as Follow and Following, or Publish, Publishing and Published. The letters both texts have move to their new places, the others fade, and the width follows. For states that share few letters, or that hold an icon or a button, use `t0ActionSwap`. For a number use `t0AnimatedCounter`. For a headline that enters on scroll use `t0TextReveal`.

Put `t0TextMorph` on a `span`, `p` or heading with no children, and bind `[text]`. The component draws all the content. It has no output and keeps no state: change the text, and it moves. Size, weight and color come from the text around it, or from classes on the element.

In a button, put it on a `span` inside `t0Button`, and put an icon beside that `span`. The button keeps focus and takes its name from the text, so leave out `aria-label`. Pass the promise of a request to `$event.waitUntil()` in `(action)`, and call `announce('Published')` from `@ui-sdk/core` when it is done. For a status outside a button, put `aria-live="polite"` on the element around it.

It stays on one line and is never cut off, so keep it to four words. `class="block w-full text-center"` centers it in a wide box.
