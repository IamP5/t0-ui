---
title: Questionnaire
description: A multi-step questionnaire with single-choice, multiple-choice, freeform, and skippable questions.
---

::preview name="questionnaire-lead" align="end" previewClass="min-h-[560px] p-4 sm:p-8"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/questionnaire
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/auto-size @t0/button @t0/form-touch
```

::step Copy and paste the following code into your project.

::source name="questionnaire" title="components/ui/questionnaire/questionnaire.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireSubmission,
} from '@/components/ui/questionnaire/questionnaire';
```

```ts
protected readonly items = [
  {
    name: 'direction',
    required: true,
    prompt: 'What should we prototype next?',
    description: 'Choose a direction or write your own.',
    choices: [
      { value: 'delegation', label: 'Delegation', description: 'Show how work moves to a specialist.' },
      { value: 'questions', label: 'Question prompts', description: 'Show choices while the interface waits.' },
      { value: 'both', label: 'Both together' },
    ],
    input: { label: 'Another answer', placeholder: 'Type another answer…' },
  },
  {
    name: 'detail',
    required: false,
    prompt: 'How much detail should it include?',
    description: 'Skip this if you are not sure yet.',
    choices: [
      { value: 'focused', label: 'Focused' },
      { value: 'complete', label: 'Complete flow' },
    ],
  },
];
```

Define the collection once: bind it to `[items]` on the root, so the first render already knows the order, the progress, the actions and the shortcuts, then loop over it with `@for` to write the parts.

```angular-html
<form t0Questionnaire aria-label="Prototype plan" [items]="items" (submitted)="save($event)">
  <div t0QuestionnaireProgress></div>
  @for (question of items; track question.name) {
    <fieldset t0QuestionnaireItem [name]="question.name" [required]="question.required">
      <legend t0QuestionnaireTitle>{{ question.prompt }}</legend>
      <p t0QuestionnaireDescription>{{ question.description }}</p>
      <div t0QuestionnaireChoices>
        @for (choice of question.choices; track choice.value) {
          <label t0QuestionnaireChoice [value]="choice.value">
            <span class="font-medium">{{ choice.label }}</span>
            @if (choice.description) {
              <span class="text-muted-foreground">{{ choice.description }}</span>
            }
          </label>
        }
        @if (question.input; as input) {
          <div t0QuestionnaireInput [aria-label]="input.label" [placeholder]="input.placeholder"></div>
        }
      </div>
      <p t0QuestionnaireError></p>
    </fieldset>
  }
  <div t0QuestionnaireActions>
    <button t0QuestionnairePrevious></button>
    <button t0QuestionnaireSkip></button>
    <button t0QuestionnaireNext></button>
    <button t0QuestionnaireSubmit></button>
  </div>
</form>
```

```ts
protected save({ answers, statuses }: QuestionnaireSubmission) {
  // answers['direction'] is a string, or null when the item was skipped.
  // An item under t0QuestionnaireChoicesMultiple answers with a string[].
}
```

`(submitted)` emits once every enabled item is valid, so there is no `FormData` to read and no `preventDefault()` to call. The root is a real `<form>`, and the part handles its `submit` event itself.

## Composition

```text
form[t0Questionnaire]
├── [t0QuestionnaireProgress]
├── fieldset[t0QuestionnaireItem]
│   ├── legend[t0QuestionnaireTitle]
│   ├── [t0QuestionnaireDescription]
│   ├── [t0QuestionnaireChoices] or [t0QuestionnaireChoicesMultiple]
│   │   ├── label[t0QuestionnaireChoice]
│   │   │   └── [t0QuestionnaireChoiceDescription]
│   │   └── [t0QuestionnaireInput]
│   └── [t0QuestionnaireError]
└── [t0QuestionnaireActions]
    ├── button[t0QuestionnairePrevious]
    ├── button[t0QuestionnaireSkip]
    ├── button[t0QuestionnaireNext]
    └── button[t0QuestionnaireSubmit]
```

`t0Questionnaire` owns the ordered items, the active item, the answers, validation, progress and navigation. The page, card, dialog or drawer around it owns closing and cancelling, persistence, transport and branching.

## Server Rendering

t0 has no server rendering of its own for this part: the questionnaire builds its steps in the browser as each `t0QuestionnaireItem` registers. Bind `[items]` and the steps exist before the items render, so the progress, the actions and the shortcuts of the first render are already right. A definition takes `name`, `required`, `disabled` and `choices`, and other fields are ignored.

## Multiple Selection

Use `t0QuestionnaireChoicesMultiple` in place of `t0QuestionnaireChoices` for an item that accepts more than one fixed answer. Each choice under it is a checkbox, and the item answers with a list.

::preview name="questionnaire-multiple" align="end" previewClass="min-h-[420px] p-4 sm:p-8"

## Freeform Answer

Compose `t0QuestionnaireInput` with fixed choices when the user can provide another answer. In an item of one answer, typing clears the chosen answer and choosing clears the text.

::preview name="questionnaire-freeform" align="end" previewClass="min-h-[480px] p-4 sm:p-8"

## Explicit Skip

Add `t0QuestionnaireSkip` when an optional item may be intentionally left unanswered. It shows only on an item without `required`, and `(submitted)` reports that item as `skipped` in `statuses`.

::preview name="questionnaire-skip" align="end" previewClass="min-h-[520px] p-4 sm:p-8"

## Shortcuts

Assign a letter or number key to each answer with `shortcuts="letters"` or `shortcuts="numbers"` on the root.

::preview name="questionnaire-shortcuts" align="end" previewClass="min-h-[480px] p-4 sm:p-8"

## Custom Validation

Combine controlled navigation with your own check of the answers to return to an invalid item and present its error. The demo checks the answers with a plain function. A schema library such as Zod fits the same place, in the `(submitted)` handler.

::preview name="questionnaire-validation" align="end" previewClass="min-h-[520px] p-4 sm:p-8"

## Controlled

Control the active item from host state with `[item]` and `(itemChange)`, such as returning to an invalid step. `(beforeItemChange)` reports the reason for each move and can cancel it.

::preview name="questionnaire-controlled" align="end" previewClass="min-h-[520px] p-4 sm:p-8"

## Resume

Restore a saved active item with `defaultItem` and saved answers with `defaultValue` on `t0QuestionnaireChoices` or `t0QuestionnaireInput`, and `defaultChecked` on a choice under `t0QuestionnaireChoicesMultiple`. A `type="reset"` button resets the answers and the step back to that saved state.

::preview name="questionnaire-resume" align="end" previewClass="min-h-[520px] p-4 sm:p-8"

## Conditional Items

Disable items that do not apply to the user's earlier answers with `disabled` on `t0QuestionnaireItem`. A disabled item drops out of the steps, the progress and the submission.

::preview name="questionnaire-conditional" align="end" previewClass="min-h-[520px] p-4 sm:p-8"

## Navigation State

Read item status to opt into disabled navigation and custom action styling. Each item emits `(statusChange)`, and each action carries the active item's status in `data-status`.

::preview name="questionnaire-navigation-state" align="end" previewClass="min-h-[480px] p-4 sm:p-8"

## Custom Progress

Project your own content into `t0QuestionnaireProgress` and read `current` and `total` from the root's `state()`, through a template reference such as `#questionnaire="t0Questionnaire"`.

::preview name="questionnaire-progress" align="end" previewClass="min-h-[520px] p-4 sm:p-8"

## Animated Items

Animate the active item while keeping progress and navigation stationary. An inactive item is hidden, so an entrance animation such as `motion-enter` plays each time an item becomes active.

::preview name="questionnaire-animated" align="end" previewClass="min-h-[520px] p-4 sm:p-8"

## Card

Compose the questionnaire with the Card parts while keeping the question title and description semantic. The title stays a `legend` inside the card header.

::preview name="questionnaire-card" align="end" previewClass="min-h-[560px] p-4 sm:p-8"

## Dialog

Compose the questionnaire inside a Dialog while keeping cancellation and dismissal host-owned. Close the dialog yourself in `(submitted)`.

::preview name="questionnaire-dialog" align="end" previewClass="min-h-[320px] p-4 sm:p-8"

## Swapped Items

Put the items in `t0QuestionnaireItems` to fade one out as the next comes in. The new item slides in from the end after Next and from the start after Previous, and the height of the form follows the item on show. shadcn/ui has no such part.

::preview name="questionnaire-items" align="end" previewClass="min-h-[520px] p-4 sm:p-8"

- Put every `t0QuestionnaireItem` straight inside it, and leave the progress and the actions outside.
- Do not also put `motion-enter` on an item inside it.
- Nothing plays when the page loads, and what you add to an item later, such as a question that depends on an answer, does not slide. The direction comes from the places of the two items, so a move with `goTo()` or `[item]` has one too.
- With reduced motion the items still fade, and the height changes at once.

```angular-html showLineNumbers
<form t0Questionnaire aria-label="Release plan">
  <div t0QuestionnaireItems>
    <fieldset t0QuestionnaireItem name="scope" required><!-- ... --></fieldset>
    <fieldset t0QuestionnaireItem name="rollout" required><!-- ... --></fieldset>
  </div>
  <div t0QuestionnaireActions><!-- ... --></div>
</form>
```

## Accessibility

`t0QuestionnaireItem` goes on a `fieldset`, and `t0QuestionnaireTitle` on its `legend`. The description and, when the item is invalid, the error are associated with the item through `aria-describedby`. An invalid item and its freeform field expose `aria-invalid`.

The fixed choices of one answer are a ui-sdk radio group named by the title, and the choices of several answers are ui-sdk checkboxes. Progress is a named progressbar, navigation uses real buttons, and inactive items and actions are hidden and inert. An inactive item in `t0QuestionnaireItems` is `inert` and `aria-hidden` in place of `hidden`, so it can fade out. Successful navigation focuses the newly active item, and failed validation focuses an available answer control.

Space chooses an answer. Enter on an answer, or in a filled field, moves to the next item, or submits on the last one. The Up and Down arrow keys move between the answers, the Left and Right arrow keys go back and forward between answered items, and with `shortcuts` set, each answer's key chooses it.

Always give `t0QuestionnaireInput` an accessible name with `aria-label` or `aria-labelledby`. A placeholder is not a label. Give the root an `aria-label` too, which names the questionnaire for a screen reader and for an agent.

## Unstyled

t0 ships no unstyled package. The behavior is the `questionnaire` primitive at the top of `questionnaire.ts`, built with `definePrimitive` from `@ui-sdk/core`, and each part is a directive over it. Restyle a part with `class`, and the field of `t0QuestionnaireInput` with `inputClass`, or edit the copied file.

## API Reference

Every part is an attribute on the element you write and takes `class`. The navigation buttons also take `variant` and `size` as `t0Button` does, and `disabled`. `t0QuestionnaireActions` is a layout helper.

| Part                               | Inputs                                                                                         | Outputs                                                |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `form[t0Questionnaire]`            | `items`, `item`, `defaultItem`, `shortcuts: "letters" \| "numbers"`                            | `submitted`, `itemChange`, `beforeItemChange`          |
| `[t0QuestionnaireProgress]`        | `aria-label`, default `"Questionnaire progress"`                                               | -                                                      |
| `fieldset[t0QuestionnaireItem]`    | `name` (required), `required`, `disabled`, `invalid`                                           | `statusChange`                                         |
| `[t0QuestionnaireItems]`           | -                                                                                              | -                                                      |
| `[t0QuestionnaireChoices]`         | the ui-sdk RadioGroup inputs: `value`, `defaultValue`, `name`, `disabled`, `required`, `loop`  | `valueChange`, `beforeValueChange`, `touch`            |
| `[t0QuestionnaireChoicesMultiple]` | -                                                                                              | -                                                      |
| `label[t0QuestionnaireChoice]`     | `value` (required), `disabled`, `defaultChecked` under `t0QuestionnaireChoicesMultiple`        | -                                                      |
| `[t0QuestionnaireInput]`           | `aria-label`, `aria-labelledby`, `placeholder`, `type`, `value`, `defaultValue`, `disabled`, `inputId`, `inputClass` | `valueChange`                  |
| `[t0QuestionnaireError]`           | -                                                                                              | -                                                      |
| `button[t0QuestionnairePrevious]`, `button[t0QuestionnaireSkip]`, `button[t0QuestionnaireNext]`, `button[t0QuestionnaireSubmit]` | `variant`, `size`, `disabled`, `type` | `action` |

`(submitted)` emits a `QuestionnaireSubmission`: `answers` maps each enabled item to a string, a `string[]` under `t0QuestionnaireChoicesMultiple`, or `null`, and `statuses` maps it to `"unanswered"`, `"answered"` or `"skipped"`. The root's `state()` holds `item`, `current`, `total`, `first`, `last`, `status`, `required` and `shortcuts`, and its methods `next()`, `previous()`, `skip()`, `submit()` and `goTo(item)` move the steps from code.

The parts write `data-active`, `data-status`, `data-required`, `data-multiple`, `data-disabled` and `data-invalid` on an item, `data-checked`, `data-type` and `data-shortcut` on a choice, and `data-current`, `data-total`, `data-first` and `data-last` on the root and the progress. `t0QuestionnaireItems` writes `data-direction`, `next` or `previous`, while an item comes in. `data-questionnaire` keeps shadcn's name on the parts whose `data-slot` belongs to a ui-sdk part, such as `data-questionnaire="next"` on a button with `data-slot="button"`.
