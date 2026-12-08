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
  type QuestionnaireItemStatus,
  type QuestionnaireSubmission,
} from '@/components/ui/questionnaire/questionnaire';
import { Toaster, createToaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'docs-questionnaire-navigation-state-demo',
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
    <form
      t0Questionnaire
      aria-label="Agent permissions"
      class="mx-auto max-w-md"
      [item]="item()"
      (itemChange)="item.set($event)"
      (submitted)="save($event)"
    >
      <div t0QuestionnaireProgress></div>

      <fieldset t0QuestionnaireItem name="permission" required (statusChange)="setStatus('permission', $event)">
        <legend t0QuestionnaireTitle>What may the agent modify?</legend>
        <p t0QuestionnaireDescription>Next is intentionally disabled until an answer is selected.</p>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="files">Project files</label>
          <label t0QuestionnaireChoice value="tests">Project files and tests</label>
          <label t0QuestionnaireChoice value="config">Files, tests, and configuration</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="verification" required (statusChange)="setStatus('verification', $event)">
        <legend t0QuestionnaireTitle>What must pass before completion?</legend>
        <div t0QuestionnaireChoices>
          <label t0QuestionnaireChoice value="tests">Tests</label>
          <label t0QuestionnaireChoice value="types">Tests and types</label>
          <label t0QuestionnaireChoice value="all">Tests, types, and visual QA</label>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <div t0QuestionnaireActions>
        <button t0QuestionnairePrevious></button>
        <button
          t0QuestionnaireNext
          class="data-[status=unanswered]:opacity-50"
          variant="secondary"
          [disabled]="unanswered()"
        >
          Next
        </button>
        <button t0QuestionnaireSubmit [disabled]="unanswered()">Save permissions</button>
      </div>
    </form>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireNavigationStateDemo {
  protected readonly toaster = createToaster();
  protected readonly item = signal('permission');
  protected readonly statuses = signal<Record<string, QuestionnaireItemStatus>>({
    permission: 'unanswered',
    verification: 'unanswered',
  });

  protected unanswered() {
    return this.statuses()[this.item()] === 'unanswered';
  }

  protected setStatus(name: string, status: QuestionnaireItemStatus) {
    this.statuses.update((current) => ({ ...current, [name]: status }));
  }

  protected save({ answers }: QuestionnaireSubmission) {
    this.toaster('Permissions saved', {
      description: 'Permission: ' + (answers['permission'] ?? 'None') + ' · Verification: ' + (answers['verification'] ?? 'None'),
    });
  }
}
