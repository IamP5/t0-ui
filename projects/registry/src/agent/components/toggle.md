Toggle is not a form control: `[formField]` throws on it and it submits no value. Bind `[(pressed)]`, or `[pressed]` and `(pressedChange)`. Use Checkbox or Switch for a value a form owns.

Keep the name the same in both states. `aria-pressed` says whether it is on. An icon-only toggle needs `aria-label`.
