import { Component } from '@angular/core';
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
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

// An inactive item is hidden, so the entrance animation plays each time an item becomes active.
// The motion tokens shorten it to a fade under reduced motion.
@Component({
  selector: 'docs-questionnaire-animated-demo',
  imports: [
    Questionnaire,
    QuestionnaireActions,
    QuestionnaireChoice,
    QuestionnaireChoices,
    QuestionnaireDescription,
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
    <form t0Questionnaire aria-label="Agent run" class="mx-auto max-w-md" defaultItem="task" (submitted)="save($event)">
      <div t0QuestionnaireProgress></div>

      <fieldset t0QuestionnaireItem name="task" required class="motion-enter motion-fade motion-slide">
        <legend t0QuestionnaireTitle>What should the agent do?</legend>
        <p t0QuestionnaireDescription>Choose the task for this run.</p>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="implement">Implement the requested change</label>
          <label t0QuestionnaireChoice value="debug">Debug the current behavior</label>
          <label t0QuestionnaireChoice value="review">Review the implementation</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="review" required class="motion-enter motion-fade motion-slide">
        <legend t0QuestionnaireTitle>How should the work be reviewed?</legend>
        <p t0QuestionnaireDescription>Select the verification depth.</p>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="targeted">Targeted checks</label>
          <label t0QuestionnaireChoice value="complete">Complete test suite</label>
          <label t0QuestionnaireChoice value="manual">Tests and manual QA</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="delivery" required class="motion-enter motion-fade motion-slide">
        <legend t0QuestionnaireTitle>How should the result be delivered?</legend>
        <p t0QuestionnaireDescription>Choose the final handoff format.</p>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="summary">Concise summary</label>
          <label t0QuestionnaireChoice value="diff">Summary and changed files</label>
          <label t0QuestionnaireChoice value="handoff">Detailed review handoff</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <div t0QuestionnaireActions>
        <button t0QuestionnairePrevious></button>
        <button t0QuestionnaireNext>Next</button>
        <button t0QuestionnaireSubmit>Save workflow</button>
      </div>
    </form>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireAnimatedDemo {
  protected readonly toaster = createToaster();

  protected save({ answers }: QuestionnaireSubmission) {
    this.toaster('Agent workflow saved', {
      description: [
        'Task: ' + (answers['task'] ?? 'None'),
        'Review: ' + (answers['review'] ?? 'None'),
        'Delivery: ' + (answers['delivery'] ?? 'None'),
      ].join(' · '),
    });
  }
}
