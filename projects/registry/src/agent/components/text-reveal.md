Use it for a headline on a landing page or at the start of a section, when the headline is below the first screen. Never use it for body copy, for a label or for text in an app screen that people open every day. One or two on a page is enough.

Put `t0TextReveal` on the heading and pass the words as `text`. Write nothing between the tags: the component draws all of the content, with one plain copy for a screen reader. Add no `aria-label`. Where the headline holds a link or a bold word, write a plain heading with `t0InView` and `motion-reveal` in place of it.

A headline that is on the screen at load does not move, on purpose. So it does nothing in a hero. Do not work around that. `replay()` is for a button or a preview.

`variant` is `rise`, `fade` or `blur`. `by` is `word`, `char` or `line`, and a line is one you ended with a newline. Use `char` for a few words at most. Style the text with classes on the heading, and change the steps with `[--motion-stagger:60ms]` and `[--motion-stagger-max:600ms]` there. A headline of many parts takes shorter steps, so that the last one starts at the maximum. Add no `motion-*` utility to the heading.
