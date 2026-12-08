import { Component, signal } from '@angular/core';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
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
import { PopupLazy } from '@/lib/popup';

// Each item's legend titles the step, and one title for the dialog would name only the first step,
// so the dialog takes its name from aria-label.
@Component({
  selector: 'docs-questionnaire-dialog-demo',
  imports: [
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTrigger,
    PopupLazy,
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
    <ng-container t0Dialog [open]="open()" (openChange)="open.set($event)">
      <button t0DialogTrigger variant="outline">Open clarification</button>
      <div t0DialogBackdrop></div>
      <div t0DialogContent aria-label="Clarification">
        <ng-container *t0PopupLazy>
          <form t0Questionnaire aria-label="Clarification questions" defaultItem="scope" (submitted)="send($event)">
            <fieldset t0QuestionnaireItem name="scope" required>
              <div t0DialogHeader>
                <div t0QuestionnaireProgress></div>
                <legend t0QuestionnaireTitle>Which files are in scope?</legend>
                <p t0QuestionnaireDescription>Choose how broadly the agent can update the workspace.</p>
              </div>
              <div t0QuestionnaireChoices>
                <label t0QuestionnaireChoice value="component">Component only</label>
                <label t0QuestionnaireChoice value="feature">Complete feature directory</label>
                <label t0QuestionnaireChoice value="workspace">Any related workspace file</label>
              </div>
              <p t0QuestionnaireError></p>
            </fieldset>

            <fieldset t0QuestionnaireItem name="tests" required>
              <div t0DialogHeader>
                <div t0QuestionnaireProgress></div>
                <legend t0QuestionnaireTitle>How much verification is needed?</legend>
                <p t0QuestionnaireDescription>Choose the checks the agent should run before handoff.</p>
              </div>
              <div t0QuestionnaireChoices>
                <label t0QuestionnaireChoice value="targeted">Targeted tests</label>
                <label t0QuestionnaireChoice value="package">Package tests</label>
                <label t0QuestionnaireChoice value="full">Full workspace verification</label>
              </div>
              <p t0QuestionnaireError></p>
            </fieldset>

            <div t0DialogFooter>
              <button t0DialogClose type="button" variant="outline">Cancel</button>
              <div t0QuestionnaireActions>
                <button t0QuestionnairePrevious></button>
                <button t0QuestionnaireNext>Next</button>
                <button t0QuestionnaireSubmit>Send answer</button>
              </div>
            </div>
          </form>
        </ng-container>
      </div>
    </ng-container>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireDialogDemo {
  protected readonly toaster = createToaster();
  protected readonly open = signal(false);

  protected send({ answers }: QuestionnaireSubmission) {
    this.open.set(false);
    this.toaster('Clarification sent', {
      description: 'Scope: ' + (answers['scope'] ?? 'None') + ' · Verification: ' + (answers['tests'] ?? 'None'),
    });
  }
}
