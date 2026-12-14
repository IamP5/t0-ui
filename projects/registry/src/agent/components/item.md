Put `t0Item` on a `<div>` for a row, and `t0ItemLink` on an `<a href>` when the whole row links somewhere. A linked item is a ui-sdk `Button`, so an agent finds it by its text and can press it. It takes `disabled` and emits `(action)` as `t0Button` does, and it carries `data-slot="button"`, not `data-slot="item"`. Put no button inside a linked item: HTML allows no control inside a link. Only a linked item turns muted under the pointer.

`variant` is `default`, `outline` or `muted`, and `size` is `default`, `sm` or `xs`. Inside, write the parts in this order: `t0ItemHeader`, `t0ItemMedia`, `t0ItemContent` with `t0ItemTitle` and `t0ItemDescription`, `t0ItemActions`, `t0ItemFooter`. The header and the footer each take a full line. `t0ItemMedia variant="icon"` sizes an icon, and `variant="image"` sizes and crops an `<img>` to the size of the item. Without `variant` the media draws no surface, so size what you put in it. A link in `t0ItemDescription` is underlined. Make it `<a uiButton href="…">` from `@ui-sdk/angular/button` so an agent can follow it.

`t0ItemGroup` stacks items. It writes `role="list"`, as shadcn's does, so a screen reader says that a list starts. `t0Item` writes no role, as in shadcn. For a screen reader to count the items, write `role="listitem"` on each direct child of the group.

`t0ItemSeparator` is a ui-sdk `Separator`. It takes `orientation` and `decorative`, and it carries `data-slot="separator"`, where shadcn's carries `data-slot="item-separator"`.

To reveal a list on scroll, put `t0Stagger` on `t0ItemGroup` and wrap each item in `<div role="listitem" t0StaggerItem t0InView class="motion-reveal">`, from `@/lib/in-view` (the registry item `@t0/in-view`). `motion-reveal` does not go on `t0Item` itself, which has a transition of its own.
