Use it for content that may move past without being read in full, such as the logos of customers, a list of topics or short reviews. Never put a message a person must read or act on in it: use Alert for that, and Carousel for slides a person goes through.

Write the items one after the other in `<ng-template t0MarqueeContent>` inside `<div t0Marquee>`. The template is needed: the marquee draws its content twice, and an `ng-content` would show once. So the content may have no `id`, no form field and nothing that does its work twice by being created twice. The items need no wrapper, no `flex` and no margin. The marquee lays them out, and `gap="1rem"` sets the space between them.

Give the marquee an `aria-label`, such as "Customers". Its pause button comes with it and is named "Pause animation". When a page has two marquees, write `<button t0MarqueeToggle aria-label="Pause the logos"></button>` in each, outside the template, with a name of its own. It takes the place of the built-in one and draws its own icons, so leave it empty.

`hideToggle` removes the button. Use it only when the page has another control that pauses the marquee through `[(paused)]`, because WCAG 2.2.2 asks for one. Show that control only while `state().moving` is true, read from `#marquee="t0Marquee"`.

`duration` is the time of one round as a CSS time, such as `45s`, not a speed: raise it for a longer list. `direction` is `start`, `end`, `up` or `down`. `up` and `down` need a height, which is `h-64` unless you give a class such as `h-72`. The marquee takes the width of the element around it, so do not give it `w-max`.

Do not write anything for reduced motion. The content then stands still and becomes a strip that a person scrolls, with no copy and no button.
