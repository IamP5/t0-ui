Use it wherever a person types a password. The item is `password-field` and its parts are named `PasswordInput*`. For a one-time code use Input OTP.

Write an `input t0PasswordInputControl` and an empty `<button t0PasswordInputToggle></button>` inside `t0PasswordInput`, which is the box. Do not put it in a `t0InputGroup`. A `t0InputGroupAddon` fits inside it.

Put `name`, `required`, `disabled`, `readOnly` and `autoComplete` on `t0PasswordInput`, and `placeholder` on the control. Set no `type`. Set `autoComplete="new-password"` where a person makes or changes a password. It is `current-password` unless you do.

Name the field: put it in a `t0Field` with a `t0FieldLabel`, or set `aria-label` on the control. The button is named `Show password` in both states, and `aria-pressed` says which one it is. Set `aria-label` to translate it, and do not swap the name. An agent can fill the password and never reads it.

Bind `[(value)]` to check rules as the person types. Draw them as a list under the field, and say in text which ones are met. To show a strength, put a `t0Meter` of the item `usage-meter` under the field, with `[format]` giving a word. Do not log the value.

Password field does not support `[formControl]` or `ngModel`. Use Signal Forms with `[formField]` on `t0PasswordInput`, or bind `[value]` and `(valueChange)`. `readonly()` of the form is not passed on: write `[readOnly]="login.password().readonly()"` beside `[formField]`.
