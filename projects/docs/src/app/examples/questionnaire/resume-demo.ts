import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireChoicesMultiple,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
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
  selector: 'docs-questionnaire-resume-demo',
  imports: [
    Button,
    Questionnaire,
    QuestionnaireActions,
    QuestionnaireChoice,
    QuestionnaireChoices,
    QuestionnaireChoicesMultiple,
    QuestionnaireDescription,
    QuestionnaireError,
    QuestionnaireInput,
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
      aria-label="Migration draft"
      class="mx-auto max-w-md"
      defaultItem="verification"
      (reset)="toaster('Saved answers restored')"
      (submitted)="save($event)"
    >
      <div t0QuestionnaireProgress></div>

      <fieldset t0QuestionnaireItem name="change" required>
        <legend t0QuestionnaireTitle>What kind of migration is this?</legend>
        <p t0QuestionnaireDescription>This answer was saved during the previous session.</p>
        <div t0QuestionnaireChoices defaultValue="incremental">
          <label t0QuestionnaireChoice value="incremental">Incremental migration</label>
          <label t0QuestionnaireChoice value="cutover">Single cutover</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="verification" required>
        <legend t0QuestionnaireTitle>How should the migration be verified?</legend>
        <p t0QuestionnaireDescription>These checks were selected during the previous session.</p>
        <div t0QuestionnaireChoicesMultiple>
          <label t0QuestionnaireChoice value="tests" defaultChecked>Run migration tests</label>
          <label t0QuestionnaireChoice value="typecheck" defaultChecked>Run the typecheck</label>
          <label t0QuestionnaireChoice value="manual">Perform a manual smoke test</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="notes">
        <legend t0QuestionnaireTitle>Anything else the agent should remember?</legend>
        <p t0QuestionnaireDescription>This note was saved with the draft.</p>
        <div t0QuestionnaireInput aria-label="Saved migration note" defaultValue="Keep the existing public API stable."></div>
      </fieldset>

      <div t0QuestionnaireActions>
        <button t0Button type="reset" variant="outline">Reset changes</button>
        <button t0QuestionnairePrevious></button>
        <button t0QuestionnaireNext>Next</button>
        <button t0QuestionnaireSubmit>Update draft</button>
      </div>
    </form>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireResumeDemo {
  protected readonly toaster = createToaster();

  protected save({ answers }: QuestionnaireSubmission) {
    const verification = (answers['verification'] as string[]).join(', ') || 'None';
    this.toaster('Draft updated', {
      description: [
        'Migration: ' + (answers['change'] ?? 'None'),
        'Verification: ' + verification,
        'Notes: ' + (answers['notes'] || 'None'),
      ].join(' · '),
    });
  }
}
