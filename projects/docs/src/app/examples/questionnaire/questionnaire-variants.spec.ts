// The variant demos of the questionnaire page, as a reader uses them: each one answers, moves, skips
// and submits the way its section says, and each is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { QuestionnaireAnimatedDemo } from './animated-demo';
import { QuestionnaireCardDemo } from './card-demo';
import { QuestionnaireConditionalDemo } from './conditional-demo';
import { QuestionnaireControlledDemo } from './controlled-demo';
import { QuestionnaireDialogDemo } from './dialog-demo';
import { QuestionnaireFreeformDemo } from './freeform-demo';
import { QuestionnaireItemsDemo } from './items-demo';
import { QuestionnaireLeadDemo } from './lead-demo';
import { QuestionnaireMultipleDemo } from './multiple-demo';
import { QuestionnaireNavigationStateDemo } from './navigation-state-demo';
import { QuestionnaireProgressDemo } from './progress-demo';
import { QuestionnaireResumeDemo } from './resume-demo';
import { QuestionnaireShortcutsDemo } from './shortcuts-demo';
import { QuestionnaireSkipDemo } from './skip-demo';
import { QuestionnaireValidationDemo } from './validation-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// Each demo with the name of its form, or null for the dialog, whose form waits for the dialog to open.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, form: string | null])[] = [
  ['questionnaire-lead', QuestionnaireLeadDemo, 'Agent plan'],
  ['questionnaire-multiple', QuestionnaireMultipleDemo, 'Agent context'],
  ['questionnaire-freeform', QuestionnaireFreeformDemo, 'Refactor plan'],
  ['questionnaire-skip', QuestionnaireSkipDemo, 'Agent brief'],
  ['questionnaire-shortcuts', QuestionnaireShortcutsDemo, 'Next action'],
  ['questionnaire-validation', QuestionnaireValidationDemo, 'Agent response'],
  ['questionnaire-controlled', QuestionnaireControlledDemo, 'Agent workflow'],
  ['questionnaire-resume', QuestionnaireResumeDemo, 'Migration draft'],
  ['questionnaire-conditional', QuestionnaireConditionalDemo, 'Execution plan'],
  ['questionnaire-navigation-state', QuestionnaireNavigationStateDemo, 'Agent permissions'],
  ['questionnaire-progress', QuestionnaireProgressDemo, 'Pull request plan'],
  ['questionnaire-animated', QuestionnaireAnimatedDemo, 'Agent run'],
  ['questionnaire-card', QuestionnaireCardDemo, 'Agent task'],
  ['questionnaire-dialog', QuestionnaireDialogDemo, null],
  ['questionnaire-items', QuestionnaireItemsDemo, 'Release plan'],
];

const text = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim();
const form = (name: string) => screen.getByRole<HTMLFormElement>('form', { name });
const active = (name: string) => form(name).querySelector<HTMLFieldSetElement>('fieldset[data-active]')!;
const title = (name: string) => active(name).querySelector('legend')!.textContent!.trim();
const action = (name: string, which: string) => form(name).querySelector<HTMLButtonElement>(`[data-questionnaire="${which}"]`)!;

async function start(demo: Type<unknown>) {
  const user = userEvent.setup();
  const view = await render(demo);
  const step = async (fn: () => Promise<void> | void) => {
    await fn();
    await view.fixture.whenStable();
    await settle();
  };
  return { user, view, step };
}

describe('questionnaire variant demos', () => {
  it.each(DEMOS.filter(([, , name]) => name !== null))('%s shows one item of its form', async (_key, demo, name) => {
    await render(demo);
    expect(form(name!).querySelectorAll('fieldset[data-active]')).toHaveLength(1);
    expect(active(name!).hidden).toBe(false);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('walks the lead demo through one answer, several answers and a submit', async () => {
    const { user, step } = await start(QuestionnaireLeadDemo);
    const plan = 'Agent plan';
    expect(text(screen.getByRole('progressbar', { name: 'Questionnaire progress' }))).toContain('Question 1 of 3');

    await step(() => user.click(action(plan, 'next')));
    expect(title(plan)).toBe('What should the agent build next?');
    expect(text(within(active(plan)).getByRole('alert'))).toContain('Choose an answer to continue.');

    await step(() => user.click(screen.getByRole('radio', { name: /^Approval checkpoints/ })));
    await step(() => user.click(action(plan, 'next')));
    expect(title(plan)).toBe('What should every progress update include?');
    expect(action(plan, 'skip').hidden).toBe(false);

    await step(() => user.click(screen.getByRole('checkbox', { name: 'Risks' })));
    await step(() => user.click(screen.getByRole('checkbox', { name: 'Progress' })));
    await step(() => user.click(action(plan, 'next')));
    await step(() => user.click(action(plan, 'previous')));
    expect(title(plan)).toBe('What should every progress update include?');
    await step(() => user.click(action(plan, 'next')));

    expect(text(action(plan, 'submit'))).toContain('Save plan');
    await step(() => user.click(screen.getByRole('radio', { name: 'Start now' })));
    await step(() => user.click(action(plan, 'submit')));
    expect(await screen.findByText('Agent plan saved')).toBeTruthy();
    expect(screen.getByText('Direction: approvals · Progress signals: progress, risks · Timing: now')).toBeTruthy();
  });

  it('keeps the multiple demo until a source is checked, then reports every checked one', async () => {
    const { user, step } = await start(QuestionnaireMultipleDemo);
    const name = 'Agent context';
    await step(() => user.click(action(name, 'submit')));
    expect((within(active(name)).getByRole('alert')).hasAttribute('hidden')).toBe(false);
    await step(() => user.click(screen.getByRole('checkbox', { name: 'Existing tests' })));
    await step(() => user.click(screen.getByRole('checkbox', { name: 'Relevant source files' })));
    await step(() => user.click(action(name, 'submit')));
    expect(await screen.findByText('Context: source, tests')).toBeTruthy();
  });

  it('takes a typed answer in the freeform demo and clears the chosen one', async () => {
    const { user, step } = await start(QuestionnaireFreeformDemo);
    const name = 'Refactor plan';
    const strategy = screen.getByRole('radio', { name: 'Refactor one module at a time' });
    await step(() => user.click(strategy));
    expect((strategy).getAttribute('aria-checked')).toBe('true');
    await step(() => user.type(screen.getByRole('textbox', { name: 'Another refactoring approach' }), 'Split the store'));
    expect((strategy).getAttribute('aria-checked')).toBe('false');
    await step(() => user.click(action(name, 'submit')));
    expect(await screen.findByText('Approach: Split the store')).toBeTruthy();
  });

  it('skips the optional item of the skip demo and reports it skipped', async () => {
    const { user, step } = await start(QuestionnaireSkipDemo);
    const name = 'Agent brief';
    expect(action(name, 'skip').hidden).toBe(true);
    await step(() => user.click(screen.getByRole('radio', { name: 'Bug fix' })));
    await step(() => user.click(action(name, 'next')));
    expect(title(name)).toBe('Are there any implementation constraints?');
    await step(() => user.click(action(name, 'skip')));
    expect(title(name)).toBe('How should the work be reviewed?');
    expect(action(name, 'skip').hidden).toBe(true);
    await step(() => user.click(screen.getByRole('radio', { name: 'Review the final diff' })));
    await step(() => user.click(action(name, 'submit')));
    expect(await screen.findByText('Task: fix · Constraints: Skipped · Review: diff')).toBeTruthy();
  });

  it('chooses by key in the shortcuts demo, and the select changes or removes the keys', async () => {
    const { user, step } = await start(QuestionnaireShortcutsDemo);
    const name = 'Next action';
    const shortcut = (label: string) => screen.getByRole('radio', { name: label }).closest('label')!.getAttribute('data-shortcut');
    expect(shortcut('Run the relevant tests')).toBe('B');

    active(name).focus();
    await step(() => user.keyboard('b'));
    expect((screen.getByRole('radio', { name: 'Run the relevant tests' })).getAttribute('aria-checked')).toBe('true');

    await step(() => user.selectOptions(screen.getByRole('combobox', { name: 'Shortcut style' }), 'numbers'));
    expect(shortcut('Run the relevant tests')).toBe('2');
    await step(() => user.selectOptions(screen.getByRole('combobox', { name: 'Shortcut style' }), 'none'));
    expect(shortcut('Run the relevant tests')).toBeNull();

    await step(() => user.click(action(name, 'submit')));
    expect(await screen.findByText('Action: tests · Shortcuts: none')).toBeTruthy();
  });

  it('returns the validation demo to the item its check rejects, with the message, until it is fixed', async () => {
    const { user, step } = await start(QuestionnaireValidationDemo);
    const name = 'Agent response';
    expect(text(within(active(name)).getByRole('progressbar'))).toContain('1 / 2');
    await step(() => user.click(screen.getByRole('radio', { name: 'Concise summary' })));
    await step(() => user.click(action(name, 'next')));
    expect(title(name)).toBe('Who will read the answer?');
    expect(text(within(active(name)).getByRole('progressbar'))).toContain('2 / 2');
    await step(() => user.click(screen.getByRole('radio', { name: 'Public audience' })));
    await step(() => user.click(action(name, 'submit')));

    expect(title(name)).toBe('How much detail should the answer include?');
    expect((active(name)).getAttribute('aria-invalid')).toBe('true');
    expect(text(within(active(name)).getByRole('alert'))).toContain('Public answers need enough context. Choose a complete answer.');

    await step(() => user.click(screen.getByRole('radio', { name: 'Complete answer' })));
    expect((active(name)).hasAttribute('aria-invalid')).toBe(false);
    await step(() => user.click(action(name, 'next')));
    await step(() => user.click(action(name, 'submit')));
    expect(await screen.findByText('Detail: complete · Audience: public')).toBeTruthy();
  });

  it('names the checkpoint of the controlled demo from host state', async () => {
    const { user, step } = await start(QuestionnaireControlledDemo);
    const name = 'Agent workflow';
    const status = () => screen.getByText(/Current checkpoint/);
    expect(text(status())).toContain('Current checkpoint: Change scope');
    await step(() => user.click(screen.getByRole('radio', { name: 'Component and related tests' })));
    await step(() => user.click(action(name, 'next')));
    expect(text(status())).toContain('Current checkpoint: Verification');
    await step(() => user.click(action(name, 'previous')));
    expect(text(status())).toContain('Current checkpoint: Change scope');
  });

  it('resumes the saved step and answers of the resume demo, and Reset changes puts them back', async () => {
    const { user, step } = await start(QuestionnaireResumeDemo);
    const name = 'Migration draft';
    expect(title(name)).toBe('How should the migration be verified?');
    const manual = screen.getByRole('checkbox', { name: 'Perform a manual smoke test' });
    expect((screen.getByRole('checkbox', { name: 'Run migration tests' })).getAttribute('aria-checked')).toBe('true');
    expect((screen.getByRole('checkbox', { name: 'Run the typecheck' })).getAttribute('aria-checked')).toBe('true');

    await step(() => user.click(manual));
    expect((manual).getAttribute('aria-checked')).toBe('true');
    await step(() => user.click(action(name, 'previous')));
    expect((screen.getByRole('radio', { name: 'Incremental migration' })).getAttribute('aria-checked')).toBe('true');

    await step(() => user.click(screen.getByRole('button', { name: 'Reset changes' })));
    expect(title(name)).toBe('How should the migration be verified?');
    expect((manual).getAttribute('aria-checked')).toBe('false');
    expect(await screen.findByText('Saved answers restored')).toBeTruthy();

    await step(() => user.click(action(name, 'next')));
    expect((screen.getByRole('textbox', { name: 'Saved migration note' }) as HTMLInputElement).value).toBe('Keep the existing public API stable.');
    await step(() => user.click(action(name, 'submit')));
    expect(await screen.findByText('Migration: incremental · Verification: tests, typecheck · Notes: Keep the existing public API stable.')).toBeTruthy();
  });

  it('adds the environment item of the conditional demo only for a cloud run', async () => {
    const { user, step } = await start(QuestionnaireConditionalDemo);
    const name = 'Execution plan';
    const progress = () => screen.getByRole('progressbar', { name: 'Questionnaire progress' });
    expect(text(progress())).toContain('Question 1 of 2');
    await step(() => user.click(screen.getByRole('radio', { name: 'Cloud workspace' })));
    expect(text(progress())).toContain('Question 1 of 3');
    await step(() => user.click(action(name, 'next')));
    expect(title(name)).toBe('Which cloud environment should it use?');
    await step(() => user.click(action(name, 'previous')));
    await step(() => user.click(screen.getByRole('radio', { name: 'Local workspace' })));
    await step(() => user.click(action(name, 'next')));
    expect(title(name)).toBe('When should the agent request approval?');
    await step(() => user.click(screen.getByRole('radio', { name: 'Before running commands' })));
    await step(() => user.click(action(name, 'submit')));
    expect(await screen.findByText('Runtime: local · Environment: Not applicable · Approval: commands')).toBeTruthy();
  });

  it('disables Next and Save of the navigation state demo until the item is answered', async () => {
    const { user, step } = await start(QuestionnaireNavigationStateDemo);
    const name = 'Agent permissions';
    const next = action(name, 'next');
    expect((next).getAttribute('data-status')).toBe('unanswered');
    expect(next.disabled || next.getAttribute('aria-disabled') === 'true').toBe(true);
    await step(() => user.click(screen.getByRole('radio', { name: 'Project files' })));
    expect((next).getAttribute('data-status')).toBe('answered');
    expect(next.disabled).toBe(false);
    await step(() => user.click(next));
    const submit = action(name, 'submit');
    expect(submit.disabled || submit.getAttribute('aria-disabled') === 'true').toBe(true);
    await step(() => user.click(screen.getByRole('radio', { name: 'Tests and types' })));
    expect(submit.disabled).toBe(false);
    await step(() => user.click(submit));
    expect(await screen.findByText('Permission: files · Verification: types')).toBeTruthy();
  });

  it('fills one bar per checkpoint in the custom progress demo', async () => {
    const { user, step } = await start(QuestionnaireProgressDemo);
    const name = 'Pull request plan';
    const progress = screen.getByRole('progressbar', { name: 'Questionnaire progress' });
    const filled = () => progress.querySelectorAll('.bg-primary').length;
    expect(text(progress)).toContain('Checkpoint 1 of 4');
    expect(filled()).toBe(1);
    await step(() => user.click(screen.getByRole('radio', { name: 'Small patch' })));
    await step(() => user.click(action(name, 'next')));
    expect(text(progress)).toContain('Checkpoint 2 of 4');
    expect(filled()).toBe(2);
  });

  it('animates each item of the animated demo as it becomes active', async () => {
    const { user, step } = await start(QuestionnaireAnimatedDemo);
    const name = 'Agent run';
    expect(active(name).classList).toContain('motion-enter');
    await step(() => user.click(screen.getByRole('radio', { name: 'Debug the current behavior' })));
    await step(() => user.click(action(name, 'next')));
    expect(title(name)).toBe('How should the work be reviewed?');
    expect(active(name).classList).toContain('motion-enter');
  });

  it('moves the items demo forward and back, and tells the items which way', async () => {
    const { user, step } = await start(QuestionnaireItemsDemo);
    const name = 'Release plan';
    const box = form(name).querySelector('[data-slot=questionnaire-items]')!;
    expect(box.getAttribute('data-direction')).toBe(null);
    await step(() => user.click(screen.getByRole('radio', { name: 'Fixes only' })));
    await step(() => user.click(action(name, 'next')));
    expect(title(name)).toBe('Who gets it first?');
    expect(box.getAttribute('data-direction')).toBe('next');
    await step(() => user.click(action(name, 'previous')));
    expect(title(name)).toBe('What should the release hold?');
    expect(box.getAttribute('data-direction')).toBe('previous');
    // The items that are not shown stay out of reach.
    expect(screen.queryByRole('radio', { name: 'Beta customers' })).toBe(null);
  });

  it('draws the card demo in a card, with numbered shortcuts and its progress in the header', async () => {
    const { user, step } = await start(QuestionnaireCardDemo);
    const name = 'Agent task';
    expect(form(name).querySelector('[data-slot=card] [data-slot=card-header] legend')).toBe(active(name).querySelector('legend'));
    expect(text(within(active(name)).getByRole('progressbar'))).toContain('Question 1 of 2');
    expect(screen.getByRole('group', { name: 'What should the agent work on?' })).toBe(active(name));
    active(name).focus();
    await step(() => user.keyboard('3'));
    expect((screen.getByRole('radio', { name: 'Update the integration guide' })).getAttribute('aria-checked')).toBe('true');
    await step(() => user.click(action(name, 'next')));
    await step(() => user.click(screen.getByRole('radio', { name: 'Full review handoff' })));
    await step(() => user.click(action(name, 'submit')));
    expect(await screen.findByText('Task: docs · Handoff: review')).toBeTruthy();
  });

  it('asks in the dialog demo, and the host closes the dialog on submit or Cancel', async () => {
    const { user, step } = await start(QuestionnaireDialogDemo);
    const trigger = screen.getByRole('button', { name: 'Open clarification' });
    await step(() => user.click(trigger));
    const dialog = await screen.findByRole('dialog', { name: 'Clarification' });
    const name = 'Clarification questions';
    expect(title(name)).toBe('Which files are in scope?');

    await step(() => user.click(within(dialog).getByRole('button', { name: 'Cancel' })));
    expect((trigger).hasAttribute('data-closed')).toBe(true);

    await step(() => user.click(trigger));
    await step(() => user.click(screen.getByRole('radio', { name: 'Complete feature directory' })));
    await step(() => user.click(action(name, 'next')));
    await step(() => user.click(screen.getByRole('radio', { name: 'Package tests' })));
    await step(() => user.click(action(name, 'submit')));
    await waitFor(() => expect((trigger).hasAttribute('data-closed')).toBe(true));
    expect(await screen.findByText('Scope: feature · Verification: package')).toBeTruthy();
  });
});
