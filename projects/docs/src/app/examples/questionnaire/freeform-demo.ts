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
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireSubmission,
} from '@/components/ui/questionnaire/questionnaire';
import { Toaster, createToaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'docs-questionnaire-freeform-demo',
  imports: [
    Questionnaire,
    QuestionnaireActions,
    QuestionnaireChoice,
    QuestionnaireChoices,
    QuestionnaireDescription,
    QuestionnaireError,
    QuestionnaireInput,
    QuestionnaireItem,
    QuestionnaireSubmit,
    QuestionnaireTitle,
    Toaster,
  ],
  template: `
    <form t0Questionnaire aria-label="Refactor plan" class="mx-auto max-w-md" shortcuts="letters" (submitted)="save($event)">
      <fieldset t0QuestionnaireItem name="approach" required>
        <legend t0QuestionnaireTitle>How should the agent approach this refactor?</legend>
        <p t0QuestionnaireDescription>Choose a strategy or write a more specific instruction.</p>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="incremental">Make the smallest safe change</label>
          <label t0QuestionnaireChoice value="module">Refactor one module at a time</label>
          <label t0QuestionnaireChoice value="rewrite">Replace the implementation completely</label>
          <div t0QuestionnaireInput aria-label="Another refactoring approach" placeholder="Describe another approach…"></div>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <div t0QuestionnaireActions>
        <button t0QuestionnaireSubmit>Use this approach</button>
      </div>
    </form>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireFreeformDemo {
  protected readonly toaster = createToaster();

  protected save({ answers }: QuestionnaireSubmission) {
    this.toaster('Approach selected', { description: 'Approach: ' + (answers['approach'] ?? 'None') });
  }
}
