import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireItems,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from '@/components/ui/questionnaire/questionnaire';

@Component({
  selector: 'app-root',
  imports: [
    Questionnaire,
    QuestionnaireActions,
    QuestionnaireChoice,
    QuestionnaireChoices,
    QuestionnaireError,
    QuestionnaireInput,
    QuestionnaireItem,
    QuestionnaireItems,
    QuestionnaireNext,
    QuestionnairePrevious,
    QuestionnaireSubmit,
    QuestionnaireTitle,
  ],
  template: `
    <div class="w-96 p-10">
      <form t0Questionnaire aria-label="Run" [item]="item()" (itemChange)="item.set($event)">
        <div id="items" t0QuestionnaireItems>
          <fieldset id="short" t0QuestionnaireItem name="short" required>
            <legend t0QuestionnaireTitle>What should the agent do?</legend>
            <div id="choices" t0QuestionnaireChoices defaultValue="a">
              <label id="first" t0QuestionnaireChoice value="a">Implement</label>
              <label t0QuestionnaireChoice value="b">Review</label>
            </div>
          </fieldset>
          <fieldset id="long" t0QuestionnaireItem name="long" required>
            <legend t0QuestionnaireTitle>How should the work be checked?</legend>
            <div t0QuestionnaireChoices>
              <label t0QuestionnaireChoice value="a">Targeted checks</label>
              <label t0QuestionnaireChoice value="b">The whole suite</label>
              <label t0QuestionnaireChoice value="c">By hand</label>
              <label t0QuestionnaireChoice value="d">Not at all</label>
            </div>
            @if (more()) {
              <p id="more">Name the checks.</p>
            }
            <p id="error" t0QuestionnaireError>Choose one.</p>
          </fieldset>
          <fieldset id="text" t0QuestionnaireItem name="text" required>
            <legend t0QuestionnaireTitle>Anything else?</legend>
            <div t0QuestionnaireInput aria-label="Note"></div>
          </fieldset>
        </div>
        <div t0QuestionnaireActions>
          <button id="previous" t0QuestionnairePrevious></button>
          <button id="next" t0QuestionnaireNext></button>
          <button t0QuestionnaireSubmit></button>
        </div>
      </form>
      @if (later()) {
        <form t0Questionnaire aria-label="Later">
          <div id="later" t0QuestionnaireItems>
            <fieldset t0QuestionnaireItem name="a"><legend t0QuestionnaireTitle>Which one?</legend></fieldset>
            <fieldset t0QuestionnaireItem name="b"><legend t0QuestionnaireTitle>Anything else?</legend></fieldset>
          </div>
        </form>
      }
    </div>
  `,
})
export class App {
  readonly item = signal('short');
  /** Draws a paragraph in the second item. */
  readonly more = signal(false);

  /** Adds a second questionnaire while the page is open. */
  readonly later = signal(false);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
