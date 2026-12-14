Use it for one action that is hard to undo and needs no explanation, such as emptying the trash or signing out everywhere. When the person has to read what will happen, use Alert Dialog. When the action can be undone, use a Button and a toast with Undo.

Put `t0HoldToConfirm` on a `div` or a `span`, never on a `button`: it draws the button that is held, and the two buttons that take its place. Write the icon and the text inside it, and say in the text that the button is held: "Hold to delete". Add `<span t0HoldToConfirmProgress></span>` as the first child, or with `variant="ring" data-icon="inline-start"` for a ring in place of an icon. Without it nothing shows how long the hold still takes.

Do the work in `(confirm)`. It comes after a full hold, and after Confirm is pressed. A click or one press of Enter never confirms: it shows Cancel and Confirm in place, which is the way for a person who cannot hold. So do not add a click handler, a second button or a dialog of your own. Set `question`, which a screen reader reads, and `confirmLabel` to the verb, such as "Delete". Translate `cancelLabel` too.

`(cancel)` comes when a person leaves the question, and not when the hold was too short. `(confirm)` returns nothing to wait for, so set `[disabled]` while a request runs, and report the result in a toast or a live region.

`duration` is in milliseconds, and a hold takes 400ms at least. Change `--motion-hold-duration` in the theme to change every one. Use `class="w-full"` in a card or on a phone, so nothing moves when the two buttons appear. A text stays on one line, so where it may not fit, write it in a `<span class="truncate">`.

Where the action cannot be undone, write `data-agent-confirm="Deletes the project"` on the element, so that an agent asks the person first. Without it, the agent calls the action `confirm` of the button.
