Use it on a settings page where people choose the keys of an action. To show a shortcut that cannot change, use Kbd.

Write `<button t0ShortcutRecorder [(value)]="shortcut"><span t0ShortcutRecorderKeys></span></button>`. The `span` is needed: the button draws nothing without it. Put nothing else in the button. A clear button goes beside it and calls `recorder.clear()` of `#recorder="t0ShortcutRecorder"`. If you disable it while there is no shortcut, write `focusableWhenDisabled` too, so that its own press does not lose the focus.

Name it with `t0FieldLabel` in a `t0Field`, or with `aria-label`. Name the action and not the keys, such as `Open search`. The keys are added to the name.

The value is a string such as `mod+shift+k`, or `''` for none. Write `mod` for Command on Apple devices and Control elsewhere, and never `cmd` or `ctrl` for it. Save the string as it is. Run it with `useShortcut(shortcut, handler)` of `@ui-sdk/angular/shortcuts`, which takes the signal, and show it elsewhere with `t0Kbd`. Do not write a `keydown` listener for it.

Refuse keys that another action has in `(beforeValueChange)` with `change.cancel()`, and say why in a `t0FieldError`. The field goes on recording. Compare `change.value` with the saved strings. The modifiers are always in the order `mod`, `ctrl`, `meta`, `alt`, `shift`.

Leave `requireModifier` on unless the keys work in a place without text inputs. Escape, Backspace and Tab have a meaning while it records, so they cannot be recorded alone.

It has no `name` and sends nothing with a form. Save the value yourself. An agent sets it with `setValue`, as in `setValue('mod+shift+k')`, and empties it with `clear`.
