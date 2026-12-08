import { Component, signal } from '@angular/core';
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

@Component({
  selector: 'docs-questionnaire-conditional-demo',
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
    <form t0Questionnaire aria-label="Execution plan" class="mx-auto max-w-md" defaultItem="runtime" (submitted)="save($event)">
      <div t0QuestionnaireProgress></div>

      <fieldset t0QuestionnaireItem name="runtime" required>
        <legend t0QuestionnaireTitle>Where should the agent run?</legend>
        <p t0QuestionnaireDescription>Cloud runs add an environment question to this flow.</p>
        <div t0QuestionnaireChoices [value]="runtime()" (valueChange)="runtime.set($event ?? 'local')">
          <label t0QuestionnaireChoice value="local">Local workspace</label>
          <label t0QuestionnaireChoice value="cloud">Cloud workspace</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="environment" required [disabled]="runtime() !== 'cloud'">
        <legend t0QuestionnaireTitle>Which cloud environment should it use?</legend>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="preview">Preview</label>
          <label t0QuestionnaireChoice value="staging">Staging</label>
          <label t0QuestionnaireChoice value="isolated">Isolated sandbox</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="approval" required>
        <legend t0QuestionnaireTitle>When should the agent request approval?</legend>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="writes">Before writing files</label>
          <label t0QuestionnaireChoice value="commands">Before running commands</label>
          <label t0QuestionnaireChoice value="sensitive">Only for sensitive actions</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <div t0QuestionnaireActions>
        <button t0QuestionnairePrevious></button>
        <button t0QuestionnaireNext>Next</button>
        <button t0QuestionnaireSubmit>Save execution plan</button>
      </div>
    </form>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireConditionalDemo {
  protected readonly toaster = createToaster();
  protected readonly runtime = signal('local');

  protected save({ answers }: QuestionnaireSubmission) {
    this.toaster('Execution plan saved', {
      description: [
        'Runtime: ' + (answers['runtime'] ?? 'None'),
        'Environment: ' + (answers['environment'] ?? 'Not applicable'),
        'Approval: ' + (answers['approval'] ?? 'None'),
      ].join(' · '),
    });
  }
}
