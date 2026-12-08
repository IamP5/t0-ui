import { Component } from '@angular/core';
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoicesMultiple,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireItem,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireSubmission,
} from '@/components/ui/questionnaire/questionnaire';
import { Toaster, createToaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'docs-questionnaire-multiple-demo',
  imports: [
    Questionnaire,
    QuestionnaireActions,
    QuestionnaireChoice,
    QuestionnaireChoicesMultiple,
    QuestionnaireDescription,
    QuestionnaireError,
    QuestionnaireItem,
    QuestionnaireSubmit,
    QuestionnaireTitle,
    Toaster,
  ],
  template: `
    <form t0Questionnaire aria-label="Agent context" class="mx-auto max-w-md" shortcuts="letters" (submitted)="save($event)">
      <fieldset t0QuestionnaireItem name="context" required>
        <legend t0QuestionnaireTitle>What context should the agent inspect?</legend>
        <p t0QuestionnaireDescription>Select every source that may affect the implementation.</p>
        <div t0QuestionnaireChoicesMultiple>
          <label t0QuestionnaireChoice value="source">Relevant source files</label>
          <label t0QuestionnaireChoice value="tests">Existing tests</label>
          <label t0QuestionnaireChoice value="docs">Architecture documentation</label>
          <label t0QuestionnaireChoice value="history">Recent commit history</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <div t0QuestionnaireActions>
        <button t0QuestionnaireSubmit>Share context</button>
      </div>
    </form>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireMultipleDemo {
  protected readonly toaster = createToaster();

  protected save({ answers }: QuestionnaireSubmission) {
    this.toaster('Context selected', {
      description: 'Context: ' + ((answers['context'] as string[]).join(', ') || 'None'),
    });
  }
}
