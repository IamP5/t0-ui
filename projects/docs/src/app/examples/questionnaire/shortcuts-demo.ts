import { Component, signal } from '@angular/core';
import { NativeSelect, NativeSelectOption, NativeSelectWrapper } from '@/components/ui/native-select/native-select';
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireItem,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireShortcuts,
  type QuestionnaireSubmission,
} from '@/components/ui/questionnaire/questionnaire';
import { Toaster, createToaster } from '@/components/ui/toast/toast';

@Component({
  selector: 'docs-questionnaire-shortcuts-demo',
  imports: [
    NativeSelect,
    NativeSelectOption,
    NativeSelectWrapper,
    Questionnaire,
    QuestionnaireActions,
    QuestionnaireChoice,
    QuestionnaireChoices,
    QuestionnaireDescription,
    QuestionnaireError,
    QuestionnaireItem,
    QuestionnaireSubmit,
    QuestionnaireTitle,
    Toaster,
  ],
  template: `
    <div class="relative mx-auto flex h-full w-full max-w-md flex-col">
      <div t0NativeSelectWrapper class="absolute end-0 top-0">
        <select t0NativeSelect aria-label="Shortcut style" [value]="shortcuts() ?? 'none'" (valueChange)="choose($event)">
          <option t0NativeSelectOption value="none">No shortcuts</option>
          <option t0NativeSelectOption value="letters">Letters</option>
          <option t0NativeSelectOption value="numbers">Numbers</option>
        </select>
      </div>

      <form t0Questionnaire aria-label="Next action" class="mt-auto" [shortcuts]="shortcuts()" (submitted)="save($event)">
        <fieldset t0QuestionnaireItem name="action" required>
          <legend t0QuestionnaireTitle>What should the agent do next?</legend>
          <p t0QuestionnaireDescription>Use the displayed shortcut or navigate with the keyboard.</p>
          <div t0QuestionnaireChoices>
            <label t0QuestionnaireChoice value="inspect">Inspect the implementation</label>
            <label t0QuestionnaireChoice value="tests">Run the relevant tests</label>
            <label t0QuestionnaireChoice value="patch">Prepare the patch</label>
          </div>
          <p t0QuestionnaireError></p>
        </fieldset>

        <div t0QuestionnaireActions>
          <button t0QuestionnaireSubmit>Confirm action</button>
        </div>
      </form>
    </div>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireShortcutsDemo {
  protected readonly toaster = createToaster();
  protected readonly shortcuts = signal<QuestionnaireShortcuts | undefined>('letters');

  protected choose(value: string) {
    this.shortcuts.set(value === 'letters' || value === 'numbers' ? value : undefined);
  }

  protected save({ answers }: QuestionnaireSubmission) {
    this.toaster('Next action selected', {
      description: 'Action: ' + (answers['action'] ?? 'None') + ' · Shortcuts: ' + (this.shortcuts() ?? 'none'),
    });
  }
}
