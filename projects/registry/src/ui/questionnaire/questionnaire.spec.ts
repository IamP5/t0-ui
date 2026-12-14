import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { checkServer } from '@ui-sdk/core/testing';
import { agentEntries } from '../../../testing/agent';
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireChoicesMultiple,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireItems,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  questionnaire,
  type QuestionnaireItemChange,
  type QuestionnaireSubmission,
} from './questionnaire';

const agent = createAgent();

const PARTS = [
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireChoicesMultiple,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireItems,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
];

// Three items: one answer or a typed one, several answers that can be skipped, and one answer.
const plan = (root = '') => `
  <form t0Questionnaire aria-label="Plan" ${root}>
    <div t0QuestionnaireProgress></div>
    <fieldset t0QuestionnaireItem name="direction" required>
      <legend t0QuestionnaireTitle>What comes first?</legend>
      <p t0QuestionnaireDescription>Choose one or describe another.</p>
      <div t0QuestionnaireChoices name="direction">
        <label t0QuestionnaireChoice value="timeline">Timeline</label>
        <label t0QuestionnaireChoice value="approvals">Approvals <span t0QuestionnaireChoiceDescription>Ask first.</span></label>
        <label t0QuestionnaireChoice value="handoffs" disabled>Handoffs</label>
        <div t0QuestionnaireInput aria-label="Another feature"></div>
      </div>
      <p t0QuestionnaireError></p>
    </fieldset>
    <fieldset t0QuestionnaireItem name="signals">
      <legend t0QuestionnaireTitle>What goes in an update?</legend>
      <div t0QuestionnaireChoicesMultiple>
        <label t0QuestionnaireChoice value="progress">Progress</label>
        <label t0QuestionnaireChoice value="risks">Risks</label>
      </div>
      <p t0QuestionnaireError>Pick one or skip.</p>
    </fieldset>
    <fieldset t0QuestionnaireItem name="timing" required>
      <legend t0QuestionnaireTitle>When does it start?</legend>
      <div t0QuestionnaireChoices>
        <label t0QuestionnaireChoice value="now">Now</label>
        <label t0QuestionnaireChoice value="later">Later</label>
      </div>
      <p t0QuestionnaireError></p>
    </fieldset>
    <div t0QuestionnaireActions>
      <button t0QuestionnairePrevious></button>
      <button t0QuestionnaireSkip></button>
      <button t0QuestionnaireNext></button>
      <button t0QuestionnaireSubmit></button>
    </div>
  </form>`;

const form = () => screen.getByRole<HTMLFormElement>('form', { name: 'Plan' });
const item = (name: string) => form().querySelector<HTMLFieldSetElement>(`fieldset[name="${name}"], fieldset[data-item="${name}"]`);
const items = () => [...form().querySelectorAll<HTMLFieldSetElement>('fieldset')];
const active = () => items().filter((element) => element.hasAttribute('data-active')).map((element) => element.querySelector('legend')!.textContent);
// The name of a choice is its whole label, description included.
const radio = (name: string | RegExp) => screen.getByRole('radio', { name });
const checkbox = (name: string) => screen.getByRole('checkbox', { name });
const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Another feature' });
const action = (name: string) => form().querySelector<HTMLButtonElement>(`[data-questionnaire="${name}"]`)!;
const shown = () => ['previous', 'skip', 'next', 'submit'].filter((name) => !action(name).hidden);
const settled = (fixture: { whenStable(): Promise<unknown> }) => fixture.whenStable();

describe('Questionnaire', () => {
  it('shows the first item alone, with its place, and only the actions that apply', async () => {
    await render(plan(), { imports: PARTS });
    expect(active()).toEqual(['What comes first?']);
    const [first, second, third] = items();
    expect(first).not.toHaveAttribute('hidden');
    expect(first).toHaveAttribute('data-required', '');
    expect(first).toHaveAttribute('data-status', 'unanswered');
    for (const other of [second!, third!]) {
      expect(other).toHaveAttribute('hidden');
      expect(other).toHaveAttribute('inert');
    }
    expect(second).toHaveAttribute('data-multiple', '');
    expect(form()).toHaveAttribute('novalidate');
    expect(form()).toHaveAttribute('data-current', '1');
    expect(form()).toHaveAttribute('data-total', '3');
    expect(form()).toHaveAttribute('data-first', '');
    expect(form()).not.toHaveAttribute('data-last');

    const progress = screen.getByRole('progressbar', { name: 'Questionnaire progress' });
    expect(progress).toHaveTextContent('Question 1 of 3');
    expect(progress).toHaveAttribute('aria-valuenow', '1');
    expect(progress).toHaveAttribute('aria-valuemax', '3');
    expect(progress).toHaveAttribute('aria-valuetext', 'Question 1 of 3');

    expect(screen.getByRole('radiogroup', { name: 'What comes first?' })).toHaveAttribute('data-questionnaire', 'choices');
    expect(first).toHaveAccessibleDescription('Choose one or describe another.');
    expect(radio('Handoffs')).toHaveAttribute('aria-disabled', 'true');
    expect(shown()).toEqual(['next']);
    expect(action('next')).toHaveAttribute('data-shortcut', 'Enter');
    expect(action('next')).toHaveTextContent('Next');
  });

  it('keeps a required item until it has an answer, says why, and puts focus on the first answer', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(plan(), { imports: PARTS });
    const first = items()[0]!;
    const error = first.querySelector('[role="alert"]')!;
    expect(error).toHaveAttribute('hidden');

    await user.click(action('next'));
    await settled(fixture);
    expect(active()).toEqual(['What comes first?']);
    expect(first).toHaveAttribute('aria-invalid', 'true');
    expect(first).toHaveAttribute('data-invalid', '');
    expect(error).not.toHaveAttribute('hidden');
    expect(error).toHaveTextContent('Choose an answer to continue.');
    expect(first).toHaveAccessibleDescription('Choose one or describe another. Choose an answer to continue.');
    expect(radio('Timeline').closest('label')).toHaveAttribute('data-invalid', '');
    await waitFor(() => expect(radio('Timeline')).toHaveFocus());

    await user.click(radio(/^Approvals/));
    await settled(fixture);
    expect(first).not.toHaveAttribute('aria-invalid');
    expect(error).toHaveAttribute('hidden');
    expect(first).toHaveAttribute('data-status', 'answered');
    expect(radio(/^Approvals/).closest('label')).toHaveAttribute('data-checked', '');
    expect(radio(/^Approvals/).closest('label')).toHaveAttribute('data-type', 'radio');
  });

  it('moves forward and back, reports each move, and puts focus on the item it shows', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const before = vi.fn();
    const { fixture } = await render(plan('(itemChange)="change($event)" (beforeItemChange)="before($event.value, $event.reason)"'), {
      imports: PARTS,
      componentProperties: { change, before },
    });
    await user.click(radio('Timeline'));
    await user.click(action('next'));
    await settled(fixture);
    expect(active()).toEqual(['What goes in an update?']);
    expect(shown()).toEqual(['previous', 'skip', 'next']);
    expect(form()).toHaveAttribute('data-current', '2');
    await waitFor(() => expect(items()[1]).toHaveFocus());

    await user.click(action('previous'));
    await settled(fixture);
    expect(active()).toEqual(['What comes first?']);
    await waitFor(() => expect(items()[0]).toHaveFocus());
    expect(change.mock.calls).toEqual([['signals'], ['direction']]);
    expect(before.mock.calls).toEqual([
      ['signals', 'next-press'],
      ['direction', 'previous-press'],
    ]);
  });

  it('follows a bound item and stays when the app cancels a move', async () => {
    const user = userEvent.setup();
    const { fixture, rerender } = await render(
      plan('[item]="at" (beforeItemChange)="$event.reason === \'skip-press\' && $event.cancel()"'),
      { imports: PARTS, componentProperties: { at: 'signals' } },
    );
    expect(active()).toEqual(['What goes in an update?']);
    await user.click(action('next'));
    await settled(fixture);
    // The app did not move `item`, so the questionnaire stays.
    expect(active()).toEqual(['What goes in an update?']);
    await user.click(action('skip'));
    await settled(fixture);
    expect(active()).toEqual(['What goes in an update?']);
    await rerender({ componentProperties: { at: 'timing' }, partialUpdate: true });
    await settled(fixture);
    expect(active()).toEqual(['When does it start?']);
    expect(shown()).toEqual(['previous', 'submit']);
  });

  it('skips an optional item, and an answer takes the skip back', async () => {
    const user = userEvent.setup();
    const status = vi.fn();
    const { fixture } = await render(
      plan('defaultItem="signals"').replace('name="signals"', 'name="signals" (statusChange)="status($event)"'),
      { imports: PARTS, componentProperties: { status } },
    );
    const second = items()[1]!;
    await user.click(action('next'));
    await settled(fixture);
    expect(active()).toEqual(['What goes in an update?']);
    expect(second.querySelector('[role="alert"]')).toHaveTextContent('Pick one or skip.');
    expect(second).toHaveAttribute('aria-invalid', 'true');

    await user.click(action('skip'));
    await settled(fixture);
    expect(active()).toEqual(['When does it start?']);
    expect(second).toHaveAttribute('data-status', 'skipped');
    expect(second).not.toHaveAttribute('aria-invalid');
    expect(shown()).toEqual(['previous', 'submit']);

    await user.click(action('previous'));
    await settled(fixture);
    await user.click(checkbox('Risks'));
    await settled(fixture);
    expect(second).toHaveAttribute('data-status', 'answered');
    expect(checkbox('Risks').closest('label')).toHaveAttribute('data-type', 'checkbox');
    expect(status.mock.calls).toEqual([['skipped'], ['answered']]);
  });

  it('keeps one answer in a single item: typing clears the choice, and a choice clears the text', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(plan(), { imports: PARTS });
    await user.click(radio('Timeline'));
    await user.type(field(), 'Replay');
    await settled(fixture);
    expect(radio('Timeline')).toHaveAttribute('aria-checked', 'false');
    expect(field()).toHaveValue('Replay');
    expect(field()).toHaveAttribute('data-filled', '');
    expect(items()[0]).toHaveAttribute('data-status', 'answered');

    await user.click(radio(/^Approvals/));
    await settled(fixture);
    expect(field()).toHaveValue('');
    expect(field()).toHaveAttribute('data-empty', '');
    expect(radio(/^Approvals/)).toHaveAttribute('aria-checked', 'true');
  });

  it('submits once every item is valid, and goes to the first one that is not', async () => {
    const user = userEvent.setup();
    const save = vi.fn<(submission: QuestionnaireSubmission) => void>();
    const { fixture } = await render(plan('defaultItem="timing" (submitted)="save($event)"'), {
      imports: PARTS,
      componentProperties: { save },
    });
    await user.click(radio('Now'));
    await user.click(action('submit'));
    await settled(fixture);
    expect(save).not.toHaveBeenCalled();
    expect(active()).toEqual(['What comes first?']);
    expect(items()[0]).toHaveAttribute('aria-invalid', 'true');
    expect(items()[1]).toHaveAttribute('data-invalid', '');
    await waitFor(() => expect(radio('Timeline')).toHaveFocus());

    await user.type(field(), 'Replay');
    await user.click(action('next'));
    await user.click(checkbox('Risks'));
    await user.click(checkbox('Progress'));
    await user.click(action('next'));
    await user.click(action('submit'));
    await settled(fixture);
    expect(save).toHaveBeenCalledExactlyOnceWith({
      answers: { direction: 'Replay', signals: ['progress', 'risks'], timing: 'now' },
      statuses: { direction: 'answered', signals: 'answered', timing: 'answered' },
    });
    const data = new FormData(form());
    expect(data.get('direction')).toBe('Replay');
    expect(data.getAll('signals')).toEqual(['progress', 'risks']);
  });

  it('submits a skipped item as no answer, and leaves a disabled item out', async () => {
    const user = userEvent.setup();
    const save = vi.fn<(submission: QuestionnaireSubmission) => void>();
    const { fixture } = await render(
      plan('(submitted)="save($event)"').replace('name="timing" required', 'name="timing" required disabled'),
      { imports: PARTS, componentProperties: { save } },
    );
    expect(form()).toHaveAttribute('data-total', '2');
    expect(items()[2]).toHaveAttribute('data-disabled', '');
    expect(items()[2]).toBeDisabled();
    await user.click(radio(/^Approvals/));
    await user.click(action('next'));
    await settled(fixture);
    expect(shown()).toEqual(['previous', 'skip', 'submit']);
    await user.click(action('skip'));
    await user.click(action('submit'));
    await settled(fixture);
    expect(save).toHaveBeenCalledExactlyOnceWith({
      answers: { direction: 'approvals', signals: [] },
      statuses: { direction: 'answered', signals: 'skipped' },
    });
  });

  describe('keys', () => {
    it('chooses by shortcut, and Enter on a chosen answer moves on', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(plan('shortcuts="letters"'), { imports: PARTS });
      expect(form()).toHaveAttribute('data-shortcuts', 'letters');
      const label = (name: string | RegExp) => radio(name).closest('label')!;
      expect(label('Timeline')).toHaveAttribute('data-shortcut', 'A');
      expect(label(/^Approvals/)).toHaveAttribute('data-shortcut', 'B');
      // A disabled choice takes no letter.
      expect(label('Handoffs')).not.toHaveAttribute('data-shortcut');
      expect(radio(/^Approvals/)).toHaveAttribute('aria-keyshortcuts', 'B');
      expect(label(/^Approvals/).querySelector('[data-slot="questionnaire-choice-shortcut"]')).toHaveTextContent('B');

      await user.tab();
      expect(radio('Timeline')).toHaveFocus();
      await user.keyboard('b');
      await settled(fixture);
      expect(radio(/^Approvals/)).toHaveAttribute('aria-checked', 'true');
      // A letter typed into the field is text, not a shortcut.
      await user.type(field(), 'a');
      await settled(fixture);
      expect(field()).toHaveValue('a');
      expect(radio('Timeline')).toHaveAttribute('aria-checked', 'false');

      await user.keyboard('{Enter}');
      await settled(fixture);
      expect(active()).toEqual(['What goes in an update?']);
      await waitFor(() => expect(items()[1]).toHaveFocus());
      await user.keyboard('a');
      await settled(fixture);
      expect(checkbox('Progress')).toHaveAttribute('aria-checked', 'true');
      checkbox('Progress').focus();
      await user.keyboard('{Enter}');
      await settled(fixture);
      // Enter moved on and did not uncheck the box.
      expect(active()).toEqual(['When does it start?']);
      expect(items()[1]).toHaveAttribute('data-status', 'answered');
    });

    it('refuses Enter on a choice while the item has no answer, and marks no other item', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(plan(), { imports: PARTS });
      await user.tab();
      await user.keyboard('{Enter}');
      await settled(fixture);
      expect(active()).toEqual(['What comes first?']);
      expect(radio('Timeline')).toHaveAttribute('aria-checked', 'false');
      expect(items().map((element) => element.hasAttribute('data-invalid'))).toEqual([true, false, false]);
    });

    // A form with two text fields gets no implicit submit from Enter, as in a browser.
    it.each([
      ['one text field', plan()],
      ['two text fields', plan().replace('<label t0QuestionnaireChoice value="now">', '<div t0QuestionnaireInput aria-label="A date"></div>$&')],
    ])('continues once with Enter on a chosen answer, in a form with %s', async (_fields, template) => {
      const user = userEvent.setup();
      const { fixture } = await render(template, { imports: PARTS });
      await user.tab();
      await user.keyboard(' {Enter}');
      await settled(fixture);
      expect(active()).toEqual(['What goes in an update?']);
    });

    it('treats a submit of the form on an item before the last as Next', async () => {
      const user = userEvent.setup();
      const save = vi.fn();
      const { fixture } = await render(plan('(submitted)="save($event)"'), { imports: PARTS, componentProperties: { save } });
      await user.click(radio('Timeline'));
      form().requestSubmit();
      await settled(fixture);
      expect(active()).toEqual(['What goes in an update?']);
      expect(save).not.toHaveBeenCalled();
    });

    it('numbers the choices with `shortcuts="numbers"`', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(plan('shortcuts="numbers"'), { imports: PARTS });
      await user.tab();
      await user.keyboard('2');
      await settled(fixture);
      expect(radio(/^Approvals/)).toHaveAttribute('aria-checked', 'true');
      expect(radio(/^Approvals/).closest('label')).toHaveAttribute('data-shortcut', '2');
    });

    it('moves between items with the horizontal arrows, forward only past an answer or a skip', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(plan('defaultItem="signals"'), { imports: PARTS });
      checkbox('Progress').focus();
      await user.keyboard('{ArrowRight}');
      await settled(fixture);
      expect(active()).toEqual(['What goes in an update?']);
      await user.keyboard(' ');
      await user.keyboard('{ArrowRight}');
      await settled(fixture);
      expect(active()).toEqual(['When does it start?']);
      await waitFor(() => expect(items()[2]).toHaveFocus());
      await user.keyboard('{ArrowLeft}');
      await settled(fixture);
      expect(active()).toEqual(['What goes in an update?']);
    });

    it('swaps the horizontal arrows right to left', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(plan('dir="rtl" defaultItem="signals"'), { imports: PARTS });
      checkbox('Progress').focus();
      await user.keyboard('{ArrowRight}');
      await settled(fixture);
      expect(active()).toEqual(['What comes first?']);
    });

    it('moves between the answers of an item with the vertical arrows', async () => {
      const user = userEvent.setup();
      await render(plan('defaultItem="signals"'), { imports: PARTS });
      checkbox('Progress').focus();
      await user.keyboard('{ArrowDown}');
      expect(checkbox('Risks')).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      expect(checkbox('Risks')).toHaveFocus();
      await user.keyboard('{ArrowUp}');
      expect(checkbox('Progress')).toHaveFocus();
    });

    it('moves on with Control+Enter from anywhere in the form, and Enter in a filled field does not submit the page', async () => {
      const user = userEvent.setup();
      const native = vi.fn();
      const { fixture } = await render(plan('(submit)="native()"'), { imports: PARTS, componentProperties: { native } });
      await user.click(field());
      await user.keyboard('{Enter}');
      await settled(fixture);
      expect(active()).toEqual(['What comes first?']);
      await user.keyboard('Replay{Enter}');
      await settled(fixture);
      expect(active()).toEqual(['What goes in an update?']);
      await user.click(checkbox('Risks'));
      action('previous').focus();
      await user.keyboard('{Control>}{Enter}{/Control}');
      await settled(fixture);
      expect(active()).toEqual(['When does it start?']);
      expect(native).not.toHaveBeenCalled();
    });
  });

  it('goes back to the first item and clears every status on reset', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(plan(), { imports: PARTS });
    await user.click(radio('Timeline'));
    await user.click(action('next'));
    await user.click(action('skip'));
    await settled(fixture);
    expect(active()).toEqual(['When does it start?']);
    form().reset();
    await settled(fixture);
    await waitFor(() => expect(active()).toEqual(['What comes first?']));
    await waitFor(() =>
      expect(items().map((element) => element.getAttribute('data-status'))).toEqual(['unanswered', 'unanswered', 'unanswered']),
    );
    expect(radio('Timeline')).toHaveAttribute('aria-checked', 'false');
  });

  it('starts from `defaultValue` and `defaultChecked`, and code can move it', async () => {
    const { fixture } = await render(
      plan()
        .replace('<div t0QuestionnaireChoices name="direction">', '<div t0QuestionnaireChoices name="direction" defaultValue="approvals">')
        .replace('value="risks"', 'value="risks" defaultChecked'),
      { imports: PARTS },
    );
    await settled(fixture);
    expect(items().map((element) => element.getAttribute('data-status'))).toEqual(['answered', 'answered', 'unanswered']);
    const root = fixture.debugElement.children[0]!.injector.get(Questionnaire);
    expect(root.submission()).toEqual({
      answers: { direction: 'approvals', signals: ['risks'], timing: null },
      statuses: { direction: 'answered', signals: 'answered', timing: 'unanswered' },
    });
    root.goTo('timing');
    await settled(fixture);
    expect(active()).toEqual(['When does it start?']);
    expect(root.state().last).toBe(true);
    expect(() => root.goTo('nope')).toThrow('No item "nope". Items: direction, signals, timing.');
    expect(() => root.skip()).toThrow('"timing" is required and cannot be skipped.');
  });

  it('lets a user class win on each part, and takes the button variants', async () => {
    await render(
      `<form t0Questionnaire aria-label="Plan" class="gap-8">
        <div t0QuestionnaireProgress class="text-sm"></div>
        <fieldset t0QuestionnaireItem name="only" class="gap-2">
          <legend t0QuestionnaireTitle class="text-lg">Only?</legend>
          <p t0QuestionnaireDescription class="text-xs">One.</p>
          <div t0QuestionnaireChoices class="gap-4">
            <label t0QuestionnaireChoice value="yes" class="px-6">Yes</label>
            <div t0QuestionnaireInput aria-label="Other" class="max-w-xs" inputClass="h-10"></div>
          </div>
          <p t0QuestionnaireError class="mt-4">Choose.</p>
        </fieldset>
        <div t0QuestionnaireActions class="gap-4">
          <button t0QuestionnaireSubmit variant="secondary" size="sm" class="px-6">Send</button>
        </div>
      </form>`,
      { imports: PARTS },
    );
    expect(form()).toHaveClass('gap-8');
    expect(form()).not.toHaveClass('gap-4');
    expect(screen.getByRole('progressbar').parentElement).toHaveClass('text-sm');
    expect(screen.getByRole('progressbar').parentElement).not.toHaveClass('text-xs');
    expect(items()[0]).toHaveClass('gap-2');
    expect(screen.getByText('Only?')).toHaveClass('text-lg');
    expect(screen.getByText('One.')).toHaveClass('text-xs');
    expect(screen.getByRole('radiogroup')).toHaveClass('gap-4');
    expect(radio('Yes').closest('label')).toHaveClass('px-6');
    expect(radio('Yes').closest('label')).not.toHaveClass('px-3');
    const other = screen.getByRole('textbox', { name: 'Other' });
    expect(other).toHaveClass('h-10');
    expect(other).not.toHaveClass('h-8');
    expect(other.parentElement).toHaveClass('max-w-xs');
    expect(other.parentElement).toHaveAttribute('data-slot', 'questionnaire-input-wrapper');
    expect(other.parentElement).not.toHaveAttribute('aria-label');
    expect(form().querySelector('[role="alert"]')).toHaveClass('mt-4');
    expect(action('submit').parentElement).toHaveClass('gap-4');
    expect(action('submit')).toHaveClass('bg-secondary', 'h-7', 'px-6');
    expect(action('submit')).toHaveAttribute('data-variant', 'secondary');
    expect(action('submit')).toHaveAttribute('data-size', 'sm');
  });

  it('shows an agent every control by name, and an agent can answer, move, skip and submit', async () => {
    const save = vi.fn<(submission: QuestionnaireSubmission) => void>();
    const moves = vi.fn<(change: QuestionnaireItemChange) => void>();
    const { fixture } = await render(plan('(submitted)="save($event)" (beforeItemChange)="moves($event)"'), {
      imports: PARTS,
      componentProperties: { save, moves },
    });
    await settled(fixture);
    const entries = agentEntries(agent);
    for (const entry of entries) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    const usable = entries.filter((entry) => entry.actions.length > 0).map((entry) => [entry.component, entry.label, entry.actions]);
    expect(usable).toEqual([
      ['questionnaire', 'Plan', ['goTo', 'next', 'previous', 'skip', 'submit']],
      ['radio', 'What comes first?', ['setValue']],
      ['input', 'Another feature', ['setValue', 'clear']],
      // jsdom has no layout, so the bridge also lists the three actions that are hidden now.
      ['button', 'Previous', ['press']],
      ['button', 'Skip', ['press']],
      ['button', 'Next', ['press']],
      ['button', 'Submit', ['press']],
    ]);

    const act = async (ref: string, name: string, args: unknown[] = []) => {
      const result = await agent.act({ steps: [{ ref, action: name, args }] });
      await settled(fixture);
      return result;
    };
    const ok = async (ref: string, name: string, args: unknown[] = []) => {
      const result = await act(ref, name, args);
      expect(result.ok, result.error?.message).toBe(true);
    };

    // The questionnaire saw what the agent did on a ui-sdk radio group and input.
    await ok('What comes first?', 'setValue', ['Approvals Ask first.']);
    expect(radio(/^Approvals/)).toHaveAttribute('aria-checked', 'true');
    expect(items()[0]).toHaveAttribute('data-status', 'answered');
    await ok('Another feature', 'setValue', ['Replay']);
    expect(field()).toHaveValue('Replay');
    expect(radio(/^Approvals/)).toHaveAttribute('aria-checked', 'false');
    await ok('Another feature', 'clear');
    expect(items()[0]).toHaveAttribute('data-status', 'unanswered');

    await ok('Next', 'press');
    expect(active()).toEqual(['What comes first?']);
    expect(items()[0]).toHaveAttribute('aria-invalid', 'true');
    await ok('What comes first?', 'setValue', ['Timeline']);
    await ok('Plan', 'next');
    expect(active()).toEqual(['What goes in an update?']);
    expect(moves.mock.lastCall?.[0]).toMatchObject({ value: 'signals', source: 'agent' });

    await ok('Risks', 'setChecked', [true]);
    expect(checkbox('Risks')).toHaveAttribute('aria-checked', 'true');
    expect(items()[1]).toHaveAttribute('data-status', 'answered');
    await ok('Risks', 'setChecked', [false]);
    await ok('Skip', 'press');
    expect(active()).toEqual(['When does it start?']);
    expect(items()[1]).toHaveAttribute('data-status', 'skipped');

    await ok('Previous', 'press');
    expect(active()).toEqual(['What goes in an update?']);
    await ok('Plan', 'previous');
    expect(active()).toEqual(['What comes first?']);
    await ok('Plan', 'goTo', ['signals']);
    expect(active()).toEqual(['What goes in an update?']);
    await ok('Plan', 'skip');
    expect(active()).toEqual(['When does it start?']);

    const required = await act('Plan', 'skip');
    expect(required.ok).toBe(false);
    expect(required.error?.message).toContain('"timing" is required and cannot be skipped.');
    const unknown = await act('Plan', 'goTo', ['nope']);
    expect(unknown.ok).toBe(false);

    await ok('Submit', 'press');
    expect(save).not.toHaveBeenCalled();
    expect(items()[2]).toHaveAttribute('aria-invalid', 'true');
    await ok('When does it start?', 'setValue', ['Later']);
    await ok('Plan', 'submit');
    expect(save).toHaveBeenCalledExactlyOnceWith({
      answers: { direction: 'timeline', signals: [], timing: 'later' },
      statuses: { direction: 'answered', signals: 'skipped', timing: 'answered' },
    });
  });

  it('says which way the items in `t0QuestionnaireItems` move, from the place of each and not from the button', async () => {
    const user = userEvent.setup();
    const template = plan('defaultItem="signals" #root="t0Questionnaire"')
      .replace('<fieldset', '<div t0QuestionnaireItems><fieldset')
      .replace('<div t0QuestionnaireActions>', '</div><button type="button" (click)="root.goTo(\'direction\')">First</button><div t0QuestionnaireActions>');
    const { fixture } = await render(template, { imports: PARTS });
    const direction = () => form().querySelector('[data-slot="questionnaire-items"]')!.getAttribute('data-direction');
    expect(direction()).toBeNull();

    await user.click(checkbox('Risks'));
    expect(direction()).toBeNull();
    await user.click(action('next'));
    await settled(fixture);
    expect(active()).toEqual(['When does it start?']);
    expect(direction()).toBe('next');
    const [first, second] = items();
    for (const other of [first!, second!]) {
      expect(other).not.toHaveAttribute('hidden');
      expect(other).toHaveAttribute('inert');
      expect(other).toHaveAttribute('aria-hidden', 'true');
    }

    await user.click(action('previous'));
    await settled(fixture);
    expect(active()).toEqual(['What goes in an update?']);
    expect(direction()).toBe('previous');
    await waitFor(() => expect(second).toHaveFocus());
    expect(second).not.toHaveAttribute('aria-hidden');

    await user.click(action('next'));
    await settled(fixture);
    expect(direction()).toBe('next');
    await user.click(screen.getByRole('button', { name: 'First' }));
    await settled(fixture);
    expect(active()).toEqual(['What comes first?']);
    expect(direction()).toBe('previous');
  });

  it('renders the same attributes on a server', () => {
    const html = checkServer(
      questionnaire,
      { defaultItem: 'a', shortcuts: 'letters' },
      `<root><progress></progress><item value="a" required><title item="a">A</title><description item="a">One</description><choices item="a"><choice value="a/x" item="a" choice="x" multiple>X</choice></choices><error item="a">E</error></item><item value="b"><title item="b">B</title></item></root>`,
    );
    expect(html).toContain('data-slot="questionnaire"');
    expect(html).toContain('data-slot="questionnaire-item"');
    expect(html).toContain('novalidate');
    expect(html).toContain('data-shortcuts="letters"');
  });
});
