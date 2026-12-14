Use it for a flow that a person goes through in order and that has content for each step, such as a checkout or a setup. For progress that nobody presses, use Timeline. For a list of questions, use Questionnaire. For views with no order, use Tabs.

Put a `t0StepperList` on an `ol`, a `t0StepperItem` on each `li` with a `value`, and in it a `button` with `t0StepperTrigger`, then a `span` with `t0StepperSeparator`. The trigger holds `<span t0StepperIndicator></span>`, a `t0StepperTitle` and, if there is more to say, a `t0StepperDescription`. Write a separator in the last item too, because it hides by itself. Leave the indicator empty: it draws the number, the check and the `!`. An icon in it stands in for the number.

Put the contents in one `t0StepperContents`, each a `t0StepperContent` with the `value` of its step. They all stay on the page, so a form keeps what was typed. Put one form in each content, and not one around the stepper.

Give `t0Stepper` an `aria-label`. An agent finds it by that name and shows a step with `setValue`, which stops where a person would. It also finds each step as a button by its title, so do not use a title again as the name of a field or a button in the contents.

Call `next()` and `previous()` of `#stepper="t0Stepper"` from your own buttons. With `[(value)]`, set the signal instead. `next()` does nothing on the last step.

Set `linear` when a step needs the ones before it. It holds back the steps and not your buttons, so check the form first: put `(submit)` on the form, where the browser has checked it already, and then set `value`. To end the flow, set `value` to one that no step has, such as `done`, and add a `t0StepperContent` with that value and an `aria-label`.

A step is complete once the flow is past it. Set `[complete]` on the item when your data knows better, and `[invalid]` with the reason in the description when a step has to be looked at again. Do not set `disabled` to keep a person from a later step. That is what `linear` does.

Keep titles to one or two words, and use at most five steps in a row. For more steps or longer titles, set `orientation="vertical"` and give the list a width.
