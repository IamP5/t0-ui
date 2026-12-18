Use it for a card whose detail a person wants to see without leaving the list, such as a product, a trip or a photo. When the detail has an address of its own that people share, link the card to a page. For a form or a question that starts from a button, use Dialog.

Put `t0QuickLook` on an `ng-container` around one card and its content, once for each card of a grid. The card is a `t0Card` that has `t0QuickLookCard` too. In its title goes one `button[t0QuickLookTrigger]`, whose press area covers the whole card. Do not put a click handler on the card or wrap it in a button. Next to the card go `t0QuickLookBackdrop` and `t0QuickLookContent`. Do not use Dialog parts in it.

The content is drawn as a card, so fill it with `t0CardHeader`, `t0CardContent` and `t0CardFooter`, and not with a second `t0Card`. Give it an `h2[t0QuickLookTitle]`, which names it. It has a close button already, so leave `pe-10` on a header that starts at the top and has a long title.

Write the same thing in both places and pair it: the trigger pairs with `t0QuickLookTitle` by itself, `t0QuickLookShared="description"` on the description of the card pairs with `t0QuickLookDescription`, and any other name, such as `t0QuickLookShared="media"`, pairs with the same name in the content. A name is used once on each side. Keep the text of a pair the same, and its font size too. A picture fills its box with `object-cover` and has a fixed height or ratio on both sides. Put no padding or text in it.

Another button or link in the card keeps its own press. Give it a name of its own, such as `aria-label="Like Kyoto"`. Do not set `z-index` or `position: static` on it.

Give the card and the content the same background, border and radius classes, because they are one surface. Set the width of the panel with `class="[--quick-look-width:40rem]"` on the content, and not with `w-…`. Do not set a `translate`, `scale` or `transition` on the card or the content, because the part writes them.

It opens by itself. Bind `[(open)]` only when the app opens or closes it too. To follow a change, use `(openChange)`, and `(openChangeComplete)` for the moment it has landed.
