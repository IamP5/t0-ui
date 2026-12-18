Use it for one action that is hard to undo and needs no explanation, such as emptying the trash or signing out everywhere. When the person has to read what will happen, use Alert Dialog. When the action can be undone, use a Button and a toast with Undo.

Put `t0HoldToConfirm` on a `div` or a `span`, never on a `button`: it draws the button itself. Write the icon and the text inside it, and say in the text that the button is held: "Hold to delete". Add `<span t0HoldToConfirmProgress></span>` as the first child, or with `variant="ring" data-icon="inline-start"` for a ring in place of an icon. Without it nothing shows how long the hold still takes.

Do the work in `(confirm)`, which comes after a full hold and never after a click, a tap or one press of Enter. Do not add a click handler that confirms. A person who uses a switch, voice control or a screen reader may not be able to hold a button, so give the action a second way in, such as a menu item that opens an Alert Dialog.

`(confirm)` returns nothing to wait for, so set `[disabled]` while a request runs, and report the result in a toast or a live region. Where the button stays on the page after it did its work, set `confirmedLabel`, such as "Deleted": the button shows it beside a check, says it to a screen reader, and takes no press. Bind `[(confirmed)]` and set it to false to use the button again. `haptics` adds a short vibration when a finger has held it to the end.

`duration` is in milliseconds, and a hold takes 400ms at least. Change `--motion-hold-duration` in the theme to change every one. Use `class="w-full"` in a card or on a phone, so nothing moves when the `confirmedLabel` appears. A text stays on one line, so where it may not fit, write it in a `<span class="truncate">`.

Where the action cannot be undone, write `data-agent-confirm="Deletes the project"` on the element, so that an agent asks the person first. Without it, the agent calls the action `confirm` of the button.
