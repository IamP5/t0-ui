import { Component } from '@angular/core';
import { Card, CardAction, CardContent, CardFooter, CardHeader } from '@/components/ui/card/card';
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

// The titles sit in the card headers, not first in their fieldsets, so each fieldset names itself.
@Component({
  selector: 'docs-questionnaire-card-demo',
  imports: [
    Card,
    CardAction,
    CardContent,
    CardFooter,
    CardHeader,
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
      aria-label="Agent task"
      class="mx-auto max-w-md"
      defaultItem="task"
      shortcuts="numbers"
      (submitted)="save($event)"
    >
      <div t0Card>
        <fieldset t0QuestionnaireItem name="task" required aria-label="What should the agent work on?">
          <div t0CardHeader>
            <legend t0QuestionnaireTitle>What should the agent work on?</legend>
            <p t0QuestionnaireDescription>Choose the task that should be handled next.</p>
            <div t0CardAction>
              <div t0QuestionnaireProgress></div>
            </div>
          </div>
          <div t0CardContent>
            <div t0QuestionnaireChoices>
              <label t0QuestionnaireChoice value="fix">Fix the failing tests</label>
              <label t0QuestionnaireChoice value="refactor">Refactor the data layer</label>
              <label t0QuestionnaireChoice value="docs">Update the integration guide</label>
            </div>
            <p t0QuestionnaireError></p>
          </div>
        </fieldset>

        <fieldset t0QuestionnaireItem name="output" required aria-label="What should the final handoff include?">
          <div t0CardHeader>
            <legend t0QuestionnaireTitle>What should the final handoff include?</legend>
            <p t0QuestionnaireDescription>Pick the level of detail needed for review.</p>
            <div t0CardAction>
              <div t0QuestionnaireProgress></div>
            </div>
          </div>
          <div t0CardContent>
            <div t0QuestionnaireChoices>
              <label t0QuestionnaireChoice value="summary">Summary only</label>
              <label t0QuestionnaireChoice value="files">Summary and changed files</label>
              <label t0QuestionnaireChoice value="review">Full review handoff</label>
            </div>
            <p t0QuestionnaireError></p>
          </div>
        </fieldset>

        <div t0CardFooter>
          <div t0QuestionnaireActions class="w-full">
            <button t0QuestionnairePrevious></button>
            <button t0QuestionnaireNext>Next</button>
            <button t0QuestionnaireSubmit>Create task</button>
          </div>
        </div>
      </div>
    </form>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireCardDemo {
  protected readonly toaster = createToaster();

  protected save({ answers }: QuestionnaireSubmission) {
    this.toaster('Agent task created', {
      description: 'Task: ' + (answers['task'] ?? 'None') + ' · Handoff: ' + (answers['output'] ?? 'None'),
    });
  }
}
