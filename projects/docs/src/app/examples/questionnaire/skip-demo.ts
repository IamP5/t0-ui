import { Component } from '@angular/core';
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
import { Toaster, createToaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'docs-questionnaire-skip-demo',
  imports: [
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
    Toaster,
  ],
  template: `
    <form t0Questionnaire aria-label="Agent brief" class="mx-auto max-w-md" defaultItem="task" (submitted)="save($event)">
      <div t0QuestionnaireProgress></div>

      <fieldset t0QuestionnaireItem name="task" required>
        <legend t0QuestionnaireTitle>What kind of change is this?</legend>
        <p t0QuestionnaireDescription>Choose the category that best describes the work.</p>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="feature">New feature</label>
          <label t0QuestionnaireChoice value="fix">Bug fix</label>
          <label t0QuestionnaireChoice value="refactor">Refactor</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="constraints">
        <legend t0QuestionnaireTitle>Are there any implementation constraints?</legend>
        <p t0QuestionnaireDescription>Answer if needed, or intentionally skip this question.</p>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="no-dependencies">Do not add dependencies</label>
          <label t0QuestionnaireChoice value="no-migrations">Do not change the database</label>
          <label t0QuestionnaireChoice value="preserve-api">Preserve the public API</label>
          <div t0QuestionnaireInput aria-label="Another implementation constraint" placeholder="Describe another constraint…"></div>
        </div>
      </fieldset>

      <fieldset t0QuestionnaireItem name="review" required>
        <legend t0QuestionnaireTitle>How should the work be reviewed?</legend>
        <p t0QuestionnaireDescription>Choose the checks the agent should complete before handoff.</p>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="tests">Run the test suite</label>
          <label t0QuestionnaireChoice value="diff">Review the final diff</label>
          <label t0QuestionnaireChoice value="both">Tests and diff review</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <div t0QuestionnaireActions>
        <button t0QuestionnairePrevious></button>
        <button t0QuestionnaireSkip></button>
        <button t0QuestionnaireNext>Next</button>
        <button t0QuestionnaireSubmit>Submit brief</button>
      </div>
    </form>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireSkipDemo {
  protected readonly toaster = createToaster();

  protected save({ answers, statuses }: QuestionnaireSubmission) {
    const constraints = statuses['constraints'] === 'skipped' ? 'Skipped' : (answers['constraints'] ?? 'None');
    this.toaster('Agent brief submitted', {
      description: [
        'Task: ' + (answers['task'] ?? 'None'),
        'Constraints: ' + constraints,
        'Review: ' + (answers['review'] ?? 'None'),
      ].join(' · '),
    });
  }
}
