Use `t0MorphSelectContent` in the place of `t0SelectContent`, inside an ordinary `t0Select`. Everything else is the select: the trigger, the items, the groups, `[(value)]`, forms, `presentation="auto"`. Do not put a `t0SelectHighlight` in it, because it has one, and do not give it `side="left"`, `side="right"` or `alignItemWithTrigger`: a list beside its trigger or on it fades in and does not grow.

Give an item a `label` when it holds more than its name, such as a price or a description. The trigger shows the label, and typing looks for it. Meta text goes in a `<span class="ms-auto text-muted-foreground">`, and an icon goes before the text.

The list is at least as wide as the trigger. Give both the same width, such as `class="w-64"`, and only the height moves. Leave the trigger uncovered by things with a higher layer, and do not set `overflow`, a background or a padding on the content: the surface inside it draws them.

For a list the user has to search, use `combobox`. For two to four short options, use `segmented-control`.
