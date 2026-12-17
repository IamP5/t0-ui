Use it for a button whose work takes time and whose result shows nowhere else, such as saving, sending or inviting. Pass the promise of the work: `(action)="$event.waitUntil(save())"`. The button then shows the spinner and the check itself, and ignores a second press. Do not add a loading signal, a `disabled` while it works, or a toast that repeats what the button says. When the work ends on another page or closes a dialog, use a Button.

Give it three short texts of one verb: the content, `pendingLabel` and `successLabel`, such as "Send invite", "Sending" and "Sent". The defaults, "Saving" and "Saved", fit only a save. Leave the spinner and the check out of the content, because the button draws both.

When the promise rejects, the label comes back and the button says nothing. Listen to `(actionError)` and say what went wrong in text beside it, and what to do next. A promise that catches its own error counts as a success, so let it reject.

Use `arrow` only for an action that sends something or goes on. Use `stable` where a change of the width would move something beside it. With an icon size, give it an `aria-label`. Leave `resetAfter` as it is, or set it to `0` for an action that is done for good.

For an action that destroys something, use `confirm-morph` or `hold-to-confirm`. For one main action with variants of it, use `split-button`.
