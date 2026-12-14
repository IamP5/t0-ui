// The demos of the stepper page, as a reader sees them: each step with its name and its state, the
// way through each flow, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { StepperDemo } from '../stepper-demo';
import { StepperLinearDemo } from './linear-demo';
import { StepperStatusDemo } from './status-demo';
import { StepperVerticalDemo } from './vertical-demo';

// Every demo with the title of each step: `*` is the current one, `+` a complete one, `!` an invalid
// one and `-` one out of reach.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, steps: readonly string[]])[] = [
  ['stepper', StepperDemo, ['Cart+', 'Delivery*', 'Payment', 'Review']],
  ['stepper-linear', StepperLinearDemo, ['Details*', 'Link-', 'Team-']],
  ['stepper-vertical', StepperVerticalDemo, ['Import+', 'Domain*', 'Launch']],
  ['stepper-status', StepperStatusDemo, ['Person+', 'Income!', 'Files*', 'Terms+', 'Result-']],
];

const triggersOf = (container: Element) => [...container.querySelectorAll<HTMLElement>('button[t0StepperTrigger]')];
const shown = (trigger: HTMLElement): string =>
  [
    trigger.querySelector('[t0StepperTitle]')!.textContent,
    trigger.getAttribute('aria-current') === 'step' && '*',
    trigger.hasAttribute('data-complete') && '+',
    trigger.hasAttribute('data-invalid') && '!',
    trigger.getAttribute('aria-disabled') === 'true' && '-',
  ]
    .filter(Boolean)
    .join('');

describe('stepper demos', () => {
  it.each(DEMOS)('%s draws its steps with their state', async (_key, demo, steps) => {
    const { container } = await render(demo);
    expect(triggersOf(container).map(shown)).toEqual(steps);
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

  it('goes through the linear flow once each form is filled in', async () => {
    const user = userEvent.setup();
    const { container } = await render(StepperLinearDemo);
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(triggersOf(container).map(shown)).toEqual(['Details+', 'Link*', 'Team-']);
    // The address is required, so the browser keeps the step.
    await user.click(screen.getByRole('button', { name: 'Invite people' }));
    expect(triggersOf(container).map(shown)).toEqual(['Details+', 'Link*', 'Team-']);
    await user.type(screen.getByRole('textbox', { name: 'Web address' }), 'analytics');
    await user.click(screen.getByRole('button', { name: 'Invite people' }));
    await user.click(screen.getByRole('button', { name: 'Create project' }));
    expect(triggersOf(container).map(shown)).toEqual(['Details+', 'Link+', 'Team+']);
    expect(screen.getByRole('group', { name: 'Project created' }).textContent).toContain('Analytics is ready.');
  });

  it('ends the vertical flow, and starts it again', async () => {
    const user = userEvent.setup();
    const { container } = await render(StepperVerticalDemo);
    await user.click(screen.getByRole('button', { name: 'Save domain' }));
    await user.click(screen.getByRole('button', { name: 'Launch site' }));
    expect(triggersOf(container).map(shown)).toEqual(['Import+', 'Domain+', 'Launch+']);
    await user.click(screen.getByRole('button', { name: 'Start again' }));
    expect(triggersOf(container).map(shown)).toEqual(['Import*', 'Domain', 'Launch']);
  });
});
