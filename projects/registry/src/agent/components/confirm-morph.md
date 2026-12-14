Use it for a small action that one more press is enough for, such as deleting a draft, revoking a key or leaving a channel, where a dialog is too much. When the person has to read what will happen, use Alert Dialog. For one large action that must not happen by accident, use Hold to Confirm. When the action can be undone, use a Button and a toast with Undo.

Put `t0ConfirmMorph` on a `div`. Right inside it go a `button[t0ConfirmMorphTrigger]` and one element with `t0ConfirmMorphActions`, which holds the question, then `button[t0ConfirmMorphConfirm]`, then `button[t0ConfirmMorphCancel]`. Keep that order. The question is one or two words, such as "Sure?" or "Delete it?", and it names the group for a screen reader. Anything else in `t0ConfirmMorph` is not drawn.

Rest it at the end of its row, with `justify-between` or `ms-auto`, and give the trigger a short text. Cancel then takes the place of the trigger. In a centered layout the confirm button lands under the pointer, where a second press confirms.

Do the work in `(confirm)`, not in `(action)` of a button. Do not toggle the two states yourself, move focus or add an Escape handler: the part does it. `(confirm)` waits for nothing, so set `disabled` with `focusableWhenDisabled` on the trigger while a request runs. When the action takes the trigger off the page, move focus to something that stays, in the same handler.

The trigger and Cancel are `outline` at first, and Confirm is `destructive`. Give Confirm `variant="default"` when the action destroys nothing. Give all three buttons the same `size`. An icon trigger of `icon-sm` goes with answers of `sm`, and needs an `aria-label`.

Leave `timeout` out unless the question must not stay open. Never use less than 5000. Use `class="w-full"` in a card or on a phone, so nothing beside it moves.

Where the action cannot be undone, write `data-agent-confirm="Deletes the project"` on the Confirm button, so that an agent asks the person first.
