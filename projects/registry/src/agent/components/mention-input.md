Use it for a text field that suggests something at the caret after a typed character: `@` for people, `/` for commands, `#` for channels. The parts are named as ui-sdk's `TriggerMenu`. To choose from a list without other text use Combobox, and for commands that act on the page use Command.

Put `t0TriggerMenu` with `[triggers]` on an `ng-container` around the field and the popup. Write `t0TriggerMenuInput` beside the part that draws the field, as in `<textarea t0Textarea t0TriggerMenuInput>`. It works with `t0Input` and `t0InputGroupTextarea` too, and has no look of its own.

Name the field with a `t0Field` and a `t0FieldLabel`, or with `aria-label`. Write one `<div t0TriggerMenuStatus></div>` outside the content. It is not drawn, and it is how a screen reader hears the number of suggestions. It speaks English. For another language write the text in it, from its `state().open` and `state().count`.

Give a trigger its `items` and leave `t0TriggerMenuList` empty, and it draws them, groups and separators included. Or leave `items` out and write `t0TriggerMenuItem` rows with a `value` and a `label`. Do not filter the rows yourself: ui-sdk does. `label` is the text that is matched and inserted.

Choosing a suggestion is `(itemSelect)` on `t0TriggerMenu`. `(select)` on the field is the browser's event for selected text.

A mention in a textarea is plain text. When the app has to know who was mentioned, put the `t0TriggerMenu` inside a `t0TokenInput` of Tag Input, without `t0TriggerMenuInput`. Read the ids from the tokens of its value.

`t0TriggerMenuHighlight` goes in the content, before the list, and not in the list: a list that holds anything draws no items of its own.

For items from a server, give the trigger a function as `items`: it gets the text and `{ signal }`, and returns a promise. Add `t0TriggerMenuLoading` beside `t0TriggerMenuEmpty` for the text of the first load. ui-sdk does not show an Empty while items load. Find the rows in the function: `filter` and `keywords` do not apply to what it returns. When it rejects, `state().status` of `t0TriggerMenuStatus` is `'error'`: show another text in the Empty then.

To open the list from code, pass `[controller]="menu"` with `createTriggerMenuController()` and call `menu.open({ trigger: '@' })`. A trigger counts only at a caret and after a space. So first put the caret at the end of the selection and of the word it is in with `setSelectionRange`, and when it is after a word, call `menu.insert(' ')`. Otherwise nothing is written, or the character is written and no list opens.

A textarea that sends on Enter takes the key before the list does. Bind `[(open)]="suggesting"` on `t0TriggerMenu`, put `#status="t0TriggerMenuStatus"` on the status and `#empty="t0TriggerMenuEmpty"` on the Empty, and write `[submitShortcut]="(suggesting() && !empty.state().empty) || status.state().argument ? undefined : 'enter'"` on the `t0Textarea`. The first part gives Enter back while the list is open and says that nothing was found: it has no row to choose, and the key would do nothing. Without an Empty the list closes then, and `suggesting()` alone is enough. The second part is for a command whose argument has no list.

In the `(submit)` handler, return when `$event.event.repeat` is true. Enter that chose a suggestion and stays down repeats after the list has closed, and would send the text.
