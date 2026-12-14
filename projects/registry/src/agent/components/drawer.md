Give every drawer a `t0DrawerTitle`. Add the `sr-only` class when the title must not show.

Set the edge with `side` on `t0Drawer`: `bottom`, `top`, `left`, `right`, `start` or `end`. shadcn/ui names the same thing `swipeDirection`, where `down` is `bottom` and `up` is `top`. The content still carries shadcn's `data-swipe-direction` and `data-swipe-axis`, so style an edge with `data-[swipe-direction=down]:` or `data-[swipe-axis=x]:`.

Write `t0DrawerBackdrop` next to the content of a modal drawer, and leave it out of one with `[modal]="false"`. Do not give the backdrop an opacity or the content a `translate`: the drawer moves both.

`showSwipeHandle` on `t0Drawer` draws the handle as the first control in the sheet. It is a button named "Resize" that moves the sheet to its next snap point, so it does something only when `snapPoints` lists more than one. To name it yourself, write `<button t0DrawerHandle aria-label="…">` inside the content and leave `showSwipeHandle` off.

Put long content in an inner element with `flex-1 overflow-y-auto`. A drag scrolls that element first and then moves the sheet.

The sheet moves with the spring of the motion level, and jumps at level none and under `data-motion="reduced"`. Pass `[physics]="{ response: 0.7 }"` on `t0Drawer` only to give one drawer its own speed. Do not add a transition or a `motion-*` utility to the content or the backdrop.
