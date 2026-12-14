Write each message as a `t0AnnouncementBarItem` in one `t0AnnouncementBarContent`, also when there is only one. Put each message straight inside `t0AnnouncementBarContent`, in the template that holds the bar. For a message in a component of yours, put the directive on the element of that component: `<my-message t0AnnouncementBarItem></my-message>`. An item anywhere else throws an error. Put `<button t0AnnouncementBarClose></button>` after the content, empty, because it draws its own icon.

With two or more messages the bar shows them in turn, and draws its own pause button, named "Pause announcements". Do not write one. Write `<button t0AnnouncementBarPause aria-label="..."></button>` only to change its name or its look. It takes the place of the built-in one.

`interval` is how long each message stays, in milliseconds, and 6000 by default. Set `[interval]="0"` when a person changes the messages with buttons that call `next()` and `previous()` of `#bar="t0AnnouncementBar"`.

`class` goes to the bar that a person sees, and folds away with it. So write margins, corners and colors there, and do not wrap the bar in an element with padding or a border, which would stay. For a bar that sticks to the top, put it in `<header class="sticky top-0 z-50">`. For a bar from edge to edge, add `class="rounded-none border-x-0"`.

Do not write anything for reduced motion. The messages are then all on show, one below the other, with no pause button.

Do not use it for the result of what a person did. Use a toast, or an alert in the page.
