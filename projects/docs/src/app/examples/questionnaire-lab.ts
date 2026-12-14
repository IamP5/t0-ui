import { Component } from '@angular/core';
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireChoicesMultiple,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireItems,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from '@/components/ui/questionnaire/questionnaire';

@Component({
  selector: 'docs-questionnaire-lab',
  imports: [
    Questionnaire,
    QuestionnaireActions,
    QuestionnaireChoice,
    QuestionnaireChoiceDescription,
    QuestionnaireChoices,
    QuestionnaireChoicesMultiple,
    QuestionnaireDescription,
    QuestionnaireError,
    QuestionnaireInput,
    QuestionnaireItem,
    QuestionnaireItems,
    QuestionnaireNext,
    QuestionnairePrevious,
    QuestionnaireProgress,
    QuestionnaireSkip,
    QuestionnaireSubmit,
    QuestionnaireTitle,
  ],
  template: `
    <div class="flex flex-col gap-16">
      <form t0Questionnaire aria-label="Review setup" class="mx-auto max-w-md" defaultItem="checks" shortcuts="numbers">
        <div t0QuestionnaireProgress #position="t0QuestionnaireProgress" aria-label="Review checkpoint">
          Checkpoint {{ position.state().current }} of {{ position.state().total }}
        </div>

        <fieldset t0QuestionnaireItem name="scope" required>
          <legend t0QuestionnaireTitle>Which files are in scope?</legend>
          <div t0QuestionnaireChoices defaultValue="component">
            <label t0QuestionnaireChoice value="component">
              <span class="font-medium">Component only</span>
              <span t0QuestionnaireChoiceDescription>The file and its spec.</span>
            </label>
            <label t0QuestionnaireChoice value="package">
              <span class="font-medium">Whole package</span>
              <span t0QuestionnaireChoiceDescription>Every file that imports it.</span>
            </label>
            <label t0QuestionnaireChoice value="monorepo" disabled>
              <span class="font-medium">Entire monorepo</span>
              <span t0QuestionnaireChoiceDescription>Needs an owner's approval.</span>
            </label>
          </div>
          <p t0QuestionnaireError></p>
        </fieldset>

        <fieldset t0QuestionnaireItem name="checks" invalid>
          <legend t0QuestionnaireTitle>Which checks must pass?</legend>
          <p t0QuestionnaireDescription>Select all that apply.</p>
          <div t0QuestionnaireChoicesMultiple>
            <label t0QuestionnaireChoice value="unit" defaultChecked>Unit tests</label>
            <label t0QuestionnaireChoice value="types">Type check</label>
            <label t0QuestionnaireChoice value="lint" disabled>Lint</label>
          </div>
          <p t0QuestionnaireError>Pick the checks your team agreed on.</p>
        </fieldset>

        <fieldset t0QuestionnaireItem name="region" disabled>
          <legend t0QuestionnaireTitle>Where should it run?</legend>
          <div t0QuestionnaireChoices>
            <label t0QuestionnaireChoice value="europe">Europe</label>
            <label t0QuestionnaireChoice value="asia">Asia</label>
          </div>
        </fieldset>

        <div t0QuestionnaireActions>
          <button t0QuestionnairePrevious variant="ghost" size="sm">Back</button>
          <button t0QuestionnaireSkip variant="ghost" size="sm">Pass</button>
          <button t0QuestionnaireNext variant="secondary" size="sm">Continue</button>
          <button t0QuestionnaireSubmit size="sm">Finish review</button>
        </div>
      </form>

      <form t0Questionnaire aria-label="Contact intake" class="mx-auto max-w-md">
        <fieldset t0QuestionnaireItem name="contact">
          <legend t0QuestionnaireTitle>Where can we reach you?</legend>
          <p t0QuestionnaireDescription>Skip this to stay anonymous.</p>
          <div t0QuestionnaireInput type="email" aria-label="Email address" placeholder="you@example.com"></div>
          <p t0QuestionnaireError></p>
        </fieldset>

        <div t0QuestionnaireActions>
          <button t0QuestionnairePrevious></button>
          <button t0QuestionnaireSkip></button>
          <button t0QuestionnaireNext></button>
          <button t0QuestionnaireSubmit></button>
        </div>
      </form>

      <form t0Questionnaire aria-label="Items that swap" class="mx-auto max-w-md" shortcuts="letters">
        <div t0QuestionnaireItems>
          <fieldset t0QuestionnaireItem name="height" required>
            <legend t0QuestionnaireTitle>How tall is this item?</legend>
            <div t0QuestionnaireChoices defaultValue="short">
              <label t0QuestionnaireChoice value="short">Two answers</label>
              <label t0QuestionnaireChoice value="tall">More than two</label>
            </div>
            <p t0QuestionnaireError></p>
          </fieldset>
          <fieldset t0QuestionnaireItem name="notes">
            <legend t0QuestionnaireTitle>What else should it hold?</legend>
            <p t0QuestionnaireDescription>The box takes the height of this item.</p>
            <div t0QuestionnaireChoicesMultiple>
              <label t0QuestionnaireChoice value="motion">A slide from the side of the move</label>
              <label t0QuestionnaireChoice value="fade">A fade</label>
              <label t0QuestionnaireChoice value="focus">The whole focus ring</label>
            </div>
            <div t0QuestionnaireInput aria-label="Another thing it should hold"></div>
            <p t0QuestionnaireError></p>
          </fieldset>
        </div>

        <div t0QuestionnaireActions>
          <button t0QuestionnairePrevious variant="ghost">Return</button>
          <button t0QuestionnaireSkip variant="ghost">Leave out</button>
          <button t0QuestionnaireNext>Go on</button>
          <button t0QuestionnaireSubmit>Send the items</button>
        </div>
      </form>
    </div>
  `,
})
export class QuestionnaireLab {}
