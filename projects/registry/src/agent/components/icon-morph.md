Use it for an icon that has two states, such as play and pause, or a menu button that becomes a cross. For icons of any other shape, or for an icon with a text, use Action Swap, which fades one into the other.

Write an empty `<svg t0IconMorph pair="menu-close" [state]="open()" />`. `pair` is one of `menu-close`, `plus-minus`, `plus-close`, `play-pause`, `chevron-down-up` and `arrow-right-check`, and `state` shows the second icon of the pair. The icon holds no state and takes no press, so it goes inside a `t0Button`, a trigger or a toggle.

The icon is `aria-hidden`. Give the button around it text or an `aria-label`. Change the name with the icon when the button does another thing, as with Play and Pause. Keep one name on a button with `aria-expanded` or `aria-pressed`.

A button sizes it like its other icons, and `data-icon="inline-start"` works as on them. Elsewhere use a `size-*` class. `stroke-[1.5]` changes the weight of the line, and the color is the one of the text.

The lines are the component's own. They match Lucide and do not follow `iconLibrary`. To add a pair, add an entry to `PAIRS` in `icon-morph.ts`.
