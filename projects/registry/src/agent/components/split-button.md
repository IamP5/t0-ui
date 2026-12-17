Use it for one main action that has two to five close variants, such as "Merge" with "Squash and merge" and "Rebase and merge". The action does what a person wants most of the time. For actions that have nothing to do with each other, use a Dropdown Menu on a button of its own. For a choice that runs nothing, use a Select.

Put `t0SplitButton` on a `div` with an `aria-label`. Inside it go a `button[t0SplitButtonAction]` first, and then a `t0Menu` with a `button[t0SplitButtonTrigger]` and a `t0MenuContent align="end"`. Leave the chevron and the line between the halves out, because the split button draws both. Set `variant` and `size` on the `div` and not on the buttons.

Decide what a row of the menu does, and keep it the same for every row. Either a row runs its action at once, with `t0MenuItem`, or a row chooses what the action does, with `t0MenuRadioItem` and `closeOnSelect`. When it chooses, bind the choice to `[label]` of the action, so that the button always says what a press does.

Give the chevron an `aria-label` that names the action, such as "Merge options". Set `presentation="auto"` on the `t0Menu`, so that a phone shows the menu as a sheet. Do the work in `(action)` of `t0SplitButtonAction`, and pass its promise to `$event.waitUntil()` when it takes time.

Do not put a destructive action behind the chevron without a question. Open an Alert Dialog from its row.
