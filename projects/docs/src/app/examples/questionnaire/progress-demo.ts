import { Component } from '@angular/core';
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireError,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireSubmission,
} from '@/components/ui/questionnaire/questionnaire';
import { Toaster, createToaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'docs-questionnaire-progress-demo',
  imports: [
    Questionnaire,
    QuestionnaireActions,
    QuestionnaireChoice,
    QuestionnaireChoices,
    QuestionnaireError,
    QuestionnaireItem,
    QuestionnaireNext,
    QuestionnairePrevious,
    QuestionnaireProgress,
    QuestionnaireSubmit,
    QuestionnaireTitle,
    Toaster,
  ],
  template: `
    <form
      t0Questionnaire
      #questionnaire="t0Questionnaire"
      aria-label="Pull request plan"
      class="mx-auto max-w-md"
      defaultItem="scope"
      (submitted)="save($event)"
    >
      <div t0QuestionnaireProgress class="w-full">
        <div class="mb-2 flex gap-1.5" aria-hidden="true">
          @for (step of steps; track step) {
            <span
              [class]="step <= questionnaire.state().current ? 'h-1.5 flex-1 rounded-full bg-primary' : 'h-1.5 flex-1 rounded-full bg-muted'"
            ></span>
          }
        </div>
        <span>Checkpoint {{ questionnaire.state().current }} of {{ questionnaire.state().total }}</span>
      </div>

      <fieldset t0QuestionnaireItem name="scope" required>
        <legend t0QuestionnaireTitle>How large is the change?</legend>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="small">Small patch</label>
          <label t0QuestionnaireChoice value="medium">Feature-sized change</label>
          <label t0QuestionnaireChoice value="large">Cross-package change</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="strategy" required>
        <legend t0QuestionnaireTitle>How should commits be organized?</legend>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="single">Single commit</label>
          <label t0QuestionnaireChoice value="logical">Logical commits</label>
          <label t0QuestionnaireChoice value="squash">Squash before review</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="tests" required>
        <legend t0QuestionnaireTitle>Which tests should run?</legend>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="targeted">Targeted tests</label>
          <label t0QuestionnaireChoice value="package">Package suite</label>
          <label t0QuestionnaireChoice value="workspace">Full workspace</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="delivery" required>
        <legend t0QuestionnaireTitle>How should the work be delivered?</legend>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="patch">Patch only</label>
          <label t0QuestionnaireChoice value="commit">Committed locally</label>
          <label t0QuestionnaireChoice value="branch">Push a review branch</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <div t0QuestionnaireActions>
        <button t0QuestionnairePrevious></button>
        <button t0QuestionnaireNext>Next</button>
        <button t0QuestionnaireSubmit>Finish plan</button>
      </div>
    </form>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireProgressDemo {
  protected readonly toaster = createToaster();
  protected readonly steps = [1, 2, 3, 4];

  protected save({ answers }: QuestionnaireSubmission) {
    this.toaster('Pull request plan ready', {
      description: [
        'Scope: ' + (answers['scope'] ?? 'None'),
        'Commits: ' + (answers['strategy'] ?? 'None'),
        'Tests: ' + (answers['tests'] ?? 'None'),
        'Delivery: ' + (answers['delivery'] ?? 'None'),
      ].join(' · '),
    });
  }
}
