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
  selector: 'docs-questionnaire-controlled-demo',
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
    <div class="relative mx-auto flex h-full w-full max-w-md flex-col">
      <p class="absolute end-0 top-0 text-sm text-muted-foreground" role="status">
        Current checkpoint: {{ labels[item()] }}
      </p>

      <form
        t0Questionnaire
        aria-label="Agent workflow"
        class="mt-auto"
        [item]="item()"
        (itemChange)="item.set($event)"
        (submitted)="save($event)"
      >
        <div t0QuestionnaireProgress></div>

        <fieldset t0QuestionnaireItem name="scope" required>
          <legend t0QuestionnaireTitle>What may the agent change?</legend>
          <p t0QuestionnaireDescription>The host stores the active checkpoint while Questionnaire navigates.</p>
          <div t0QuestionnaireChoices>
            <label t0QuestionnaireChoice value="component">Only the target component</label>
            <label t0QuestionnaireChoice value="tests">Component and related tests</label>
            <label t0QuestionnaireChoice value="feature">The complete feature area</label>
          </div>
          <p t0QuestionnaireError></p>
        </fieldset>

        <fieldset t0QuestionnaireItem name="checks" required>
          <legend t0QuestionnaireTitle>Which verification level should it use?</legend>
          <div t0QuestionnaireChoices>
            <label t0QuestionnaireChoice value="targeted">Targeted tests</label>
            <label t0QuestionnaireChoice value="package">Package tests and typecheck</label>
            <label t0QuestionnaireChoice value="full">Full workspace verification</label>
          </div>
          <p t0QuestionnaireError></p>
        </fieldset>

        <fieldset t0QuestionnaireItem name="output" required>
          <legend t0QuestionnaireTitle>What should the agent return when finished?</legend>
          <div t0QuestionnaireChoices>
            <label t0QuestionnaireChoice value="summary">Concise summary</label>
            <label t0QuestionnaireChoice value="diff">Summary with changed files</label>
            <label t0QuestionnaireChoice value="handoff">Detailed implementation handoff</label>
          </div>
          <p t0QuestionnaireError></p>
        </fieldset>

        <div t0QuestionnaireActions>
          <button t0QuestionnairePrevious></button>
          <button t0QuestionnaireNext>Next</button>
          <button t0QuestionnaireSubmit>Save workflow</button>
        </div>
      </form>
    </div>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireControlledDemo {
  protected readonly toaster = createToaster();
  protected readonly item = signal('scope');
  protected readonly labels: Record<string, string> = {
    scope: 'Change scope',
    checks: 'Verification',
    output: 'Final output',
  };

  protected save({ answers }: QuestionnaireSubmission) {
    this.toaster('Agent workflow configured', {
      description: [
        'Scope: ' + (answers['scope'] ?? 'None'),
        'Verification: ' + (answers['checks'] ?? 'None'),
        'Output: ' + (answers['output'] ?? 'None'),
      ].join(' · '),
    });
  }
}
