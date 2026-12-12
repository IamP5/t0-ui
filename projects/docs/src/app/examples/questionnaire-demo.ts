import { Component } from '@angular/core';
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
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireSubmission,
} from '@/components/ui/questionnaire/questionnaire';
import { toast } from '@/components/ui/toast/toast';

// The toast shows in the page's toaster, the one `<div t0Toaster>` near the root of the app.
@Component({
  selector: 'docs-questionnaire-demo',
  imports: [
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
    QuestionnaireSkip,
    QuestionnaireSubmit,
    QuestionnaireTitle,
  ],
  template: `
    <form
      t0Questionnaire
      aria-label="Agent plan"
      class="mx-auto max-w-md"
      defaultItem="direction"
      shortcuts="letters"
      (submitted)="save($event)"
    >
      <div t0QuestionnaireProgress aria-label="Question count"></div>

      <fieldset t0QuestionnaireItem name="direction" required>
        <legend t0QuestionnaireTitle>What should the agent build next?</legend>
        <p t0QuestionnaireDescription>Choose a direction or describe another task.</p>
        <div t0QuestionnaireChoices>
          @for (choice of directions; track choice.value) {
            <label t0QuestionnaireChoice [value]="choice.value">
              <span class="font-medium">{{ choice.label }}</span>
              <span class="text-muted-foreground">{{ choice.description }}</span>
            </label>
          }
          <div t0QuestionnaireInput aria-label="Another agent feature" placeholder="Describe another feature…"></div>
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="signals">
        <legend t0QuestionnaireTitle>What should every progress update include?</legend>
        <p t0QuestionnaireDescription>Select all that apply, or skip this question.</p>
        <div t0QuestionnaireChoicesMultiple>
          @for (choice of signals; track choice.value) {
            <label t0QuestionnaireChoice [value]="choice.value">
              <span class="font-medium">{{ choice.label }}</span>
            </label>
          }
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <fieldset t0QuestionnaireItem name="timing" required>
        <legend t0QuestionnaireTitle>When should work begin?</legend>
        <p t0QuestionnaireDescription>Choose when the agent should begin the work.</p>
        <div t0QuestionnaireChoices>
          @for (choice of timings; track choice.value) {
            <label t0QuestionnaireChoice [value]="choice.value">
              <span class="font-medium">{{ choice.label }}</span>
            </label>
          }
        </div>
        <p t0QuestionnaireError></p>
      </fieldset>

      <div t0QuestionnaireActions>
        <button t0QuestionnairePrevious></button>
        <button t0QuestionnaireSkip></button>
        <button t0QuestionnaireNext>Continue</button>
        <button t0QuestionnaireSubmit>Save plan</button>
      </div>
    </form>
  `,
})
export class QuestionnaireDemo {
  protected readonly directions = [
    { value: 'tool-calls', label: 'Tool call timeline', description: 'Show what the agent ran and what came back.' },
    { value: 'approvals', label: 'Approval checkpoints', description: 'Ask before sensitive or destructive actions.' },
    { value: 'handoffs', label: 'Sub-agent handoffs', description: 'Make delegated work and results easier to follow.' },
  ];

  protected readonly signals = [
    { value: 'progress', label: 'Progress' },
    { value: 'decisions', label: 'Decisions' },
    { value: 'risks', label: 'Risks' },
    { value: 'next-step', label: 'Next step' },
  ];

  protected readonly timings = [
    { value: 'now', label: 'Start now' },
    { value: 'next-cycle', label: 'Next development cycle' },
    { value: 'backlog', label: 'Add it to the backlog' },
  ];

  protected save({ answers }: QuestionnaireSubmission) {
    const direction = answers['direction'] ?? 'None';
    const signals = (answers['signals'] as string[]).join(', ') || 'None';
    const timing = answers['timing'] ?? 'None';
    toast('Agent plan saved', {
      description: ['Direction: ' + direction, 'Progress signals: ' + signals, 'Timing: ' + timing].join(' · '),
    });
  }
}
