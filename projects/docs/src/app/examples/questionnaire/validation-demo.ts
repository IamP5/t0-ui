import { Component, signal } from '@angular/core';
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

type ItemName = 'detail' | 'audience';
type Errors = Partial<Record<ItemName, string>>;

// A schema library would do the same: check the answers together and name the item each issue is about.
function check(answers: QuestionnaireSubmission['answers']): Errors {
  if (answers['audience'] === 'public' && answers['detail'] === 'summary') {
    return { detail: 'Public answers need enough context. Choose a complete answer.' };
  }
  return {};
}

@Component({
  selector: 'docs-questionnaire-validation-demo',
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
      #questionnaire="t0Questionnaire"
      aria-label="Agent response"
      class="mx-auto max-w-md"
      [item]="item()"
      (itemChange)="item.set($event)"
      (submitted)="save($event)"
    >
      <div t0Card class="w-full">
        <fieldset t0QuestionnaireItem name="detail" required [invalid]="!!errors().detail">
          <div t0CardHeader>
            <legend t0QuestionnaireTitle>How much detail should the answer include?</legend>
            <p t0QuestionnaireDescription>Choose the response depth.</p>
            <div t0CardAction>
              <div t0QuestionnaireProgress class="min-w-0">
                {{ questionnaire.state().current }} / {{ questionnaire.state().total }}
              </div>
            </div>
          </div>
          <div t0CardContent>
            <div t0QuestionnaireChoices (valueChange)="clear('detail')">
              <label t0QuestionnaireChoice value="summary">Concise summary</label>
              <label t0QuestionnaireChoice value="complete">Complete answer</label>
            </div>
            <p t0QuestionnaireError>{{ errors().detail ?? 'Choose an answer to continue.' }}</p>
          </div>
        </fieldset>

        <fieldset t0QuestionnaireItem name="audience" required [invalid]="!!errors().audience">
          <div t0CardHeader>
            <legend t0QuestionnaireTitle>Who will read the answer?</legend>
            <p t0QuestionnaireDescription>Public answers require complete context.</p>
            <div t0CardAction>
              <div t0QuestionnaireProgress class="min-w-0">
                {{ questionnaire.state().current }} / {{ questionnaire.state().total }}
              </div>
            </div>
          </div>
          <div t0CardContent>
            <div t0QuestionnaireChoices (valueChange)="clear('audience')">
              <label t0QuestionnaireChoice value="team">My team</label>
              <label t0QuestionnaireChoice value="public">Public audience</label>
            </div>
            <p t0QuestionnaireError>{{ errors().audience ?? 'Choose an answer to continue.' }}</p>
          </div>
        </fieldset>

        <div t0CardFooter>
          <div t0QuestionnaireActions>
            <button t0QuestionnairePrevious></button>
            <button t0QuestionnaireNext>Next</button>
            <button t0QuestionnaireSubmit>Validate answers</button>
          </div>
        </div>
      </div>
    </form>
    <div t0Toaster [toaster]="toaster"></div>
  `,
})
export class QuestionnaireValidationDemo {
  protected readonly toaster = createToaster();
  protected readonly item = signal<string>('detail');
  protected readonly errors = signal<Errors>({});

  protected clear(name: ItemName) {
    if (!this.errors()[name]) return;
    const { [name]: _cleared, ...rest } = this.errors();
    this.errors.set(rest);
  }

  protected save({ answers }: QuestionnaireSubmission) {
    const errors = check(answers);
    this.errors.set(errors);
    const first = (Object.keys(errors) as ItemName[])[0];
    if (first) {
      this.item.set(first);
      return;
    }
    this.toaster('Agent response configured', {
      description: 'Detail: ' + answers['detail'] + ' · Audience: ' + answers['audience'],
    });
  }
}
