import { Component } from '@angular/core';
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireItem,
  QuestionnaireItems,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireSubmission,
} from '@/components/ui/questionnaire/questionnaire';
import { Toaster, createToaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'docs-questionnaire-items-demo',
  imports: [
    Questionnaire,
    QuestionnaireActions,
    QuestionnaireChoice,
    QuestionnaireChoices,
    QuestionnaireDescription,
    QuestionnaireError,
    QuestionnaireItem,
    QuestionnaireItems,
    QuestionnaireNext,
    QuestionnairePrevious,
    QuestionnaireProgress,
    QuestionnaireSubmit,
    QuestionnaireTitle,
    Toaster,
  ],
  template: `
    <form t0Questionnaire aria-label="Release plan" class="mx-auto max-w-md" (submitted)="save($event)">
      <div t0QuestionnaireProgress></div>

      <div t0QuestionnaireItems>
        <fieldset t0QuestionnaireItem name="scope" required>
          <legend t0QuestionnaireTitle>What should the release hold?</legend>
          <div t0QuestionnaireChoices>
            <label t0QuestionnaireChoice value="fixes">Fixes only</label>
            <label t0QuestionnaireChoice value="features">Fixes and features</label>
          </div>
          <p t0QuestionnaireError></p>
        </fieldset>

        <fieldset t0QuestionnaireItem name="rollout" required>
          <legend t0QuestionnaireTitle>Who gets it first?</legend>
          <p t0QuestionnaireDescription>Everyone else gets it a day later.</p>
          <div t0QuestionnaireChoices>
            <label t0QuestionnaireChoice value="team">The team</label>
            <label t0QuestionnaireChoice value="beta">Beta customers</label>
            <label t0QuestionnaireChoice value="tenth">One customer in ten</label>
            <label t0QuestionnaireChoice value="all">Everyone at once</label>
          </div>
          <p t0QuestionnaireError></p>
        </fieldset>

        <fieldset t0QuestionnaireItem name="window" required>
          <legend t0QuestionnaireTitle>When does it ship?</legend>
          <p t0QuestionnaireDescription>The team is on call for a day after.</p>
          <div t0QuestionnaireChoices>
            <label t0QuestionnaireChoice value="today">Today</label>
            <label t0QuestionnaireChoice value="monday">Next Monday</label>
            <label t0QuestionnaireChoice value="later">After the holidays</label>
          </div>
          <p t0QuestionnaireError></p>
        </fieldset>
      </div>

      <div t0QuestionnaireActions>
        <button t0QuestionnairePrevious></button>
        <button t0QuestionnaireNext>Next</button>
        <button t0QuestionnaireSubmit>Save plan</button>
      </div>
    </form>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireItemsDemo {
  protected readonly toaster = createToaster();

  protected save({ answers }: QuestionnaireSubmission) {
    this.toaster('Release plan saved', {
      description: [
        'Scope: ' + (answers['scope'] ?? 'None'),
        'Rollout: ' + (answers['rollout'] ?? 'None'),
        'Window: ' + (answers['window'] ?? 'None'),
      ].join(' · '),
    });
  }
}
