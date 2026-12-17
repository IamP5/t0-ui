Give every popover a `t0PopoverTitle`, which names it: the content is a dialog. While the popover is closed, an agent finds it by the text of its trigger. Once it is open, the title names it, so give the title words the trigger does not use, such as "Size" for a "Dimensions" trigger.

`t0PopoverContent` is not a structural directive, so write it without `*` and bind `side`, `align`, `sideOffset` and the other placement inputs on it one by one, such as `[side]="'top'"`. ui-sdk's pages pass them as one object to `*uiPopoverContent`. The popover opens below its trigger, 4 pixels away, as shadcn's does. The content is `w-72` with `p-2.5`. Pass a `class` such as `w-80` to change them.

`t0PopoverHeader` stacks the title and the description. `t0PopoverArrow` has no shadcn counterpart: put it inside the content, and it points at the trigger from the side the popover landed on. `t0PopoverClose` closes the popover and takes `variant` and `size` as the trigger does.

`modal` on `t0Popover` is `false` unless you set it, so the page stays usable and focus leaving the popover closes it. Add `openOnHover` to open it under the pointer as well, with `delay` and `closeDelay` on the same root.

Set `presentation="auto"` on `t0Popover` to open it as a sheet from the bottom edge on small touch screens, with rows 44px tall. ui-sdk keeps the popup by its trigger unless you ask. The sheet takes its width from the window, so a width class on the content holds only for the popup.
