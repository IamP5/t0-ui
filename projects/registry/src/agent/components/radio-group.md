Give the group a name: put it in a `t0Field` with a `t0FieldLabel`, or set `aria-label`. An agent finds the group by that name and picks a radio by the text of its label.

Name each radio with a `<label>` around it, a `<label for>`, or its own `t0Field` with a `t0FieldLabel`.

Radio group does not support `[formControl]` or `ngModel`. Use Signal Forms with `[formField]` on the group, or bind `[value]` and `(valueChange)`.

An invalid `t0Field` around the group marks the group, and the radios keep their normal border. To draw a radio as invalid, put that radio in its own invalid `t0Field`.

For a ring that glides to the chosen card, write one `<span t0RadioGroupIndicator></span>` as the first child of a group of choice cards. Each card is a `<label t0FieldLabel class="motion-effects">` around its `t0Field` and its radio. The ring finds the card by the label around the radio, so it stays hidden when the labels are beside the radios. The cards keep their own chosen look, so a page without scripts still shows the choice.
