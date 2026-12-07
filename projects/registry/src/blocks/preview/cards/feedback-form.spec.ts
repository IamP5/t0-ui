import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { FeedbackForm } from './feedback-form';

const bridge = probeBridge();

const topics = [
  ['', 'Select a topic'],
  ['ai', 'AI'],
  ['accounts-and-access-controls', 'Accounts and Access Controls'],
  ['billing', 'Billing'],
  ['cdn', 'CDN (Firewall, Caching)'],
  ['ci-cd', 'CI/CD (Builds, Deployments, Environment Variables)'],
  ['dashboard-interface', 'Dashboard Interface (Navigation, UI Issues)'],
  ['domains', 'Domains'],
  ['frameworks', 'Frameworks'],
  ['marketplace-and-integrations', 'Marketplace and Integrations'],
  ['observability', 'Observability (Observability, Logs, Monitoring)'],
  ['storage', 'Storage'],
];

describe('FeedbackForm', () => {
  it('shows a topic select with every topic, a feedback field, and a submit button tied to the form', async () => {
    const { container } = await render(FeedbackForm);
    const topic = screen.getByRole('combobox', { name: 'Topic' });
    expect(topic).toHaveValue('');
    expect(
      within(topic)
        .getAllByRole<HTMLOptionElement>('option')
        .map((option) => [option.value, option.text]),
    ).toEqual(topics);
    expect(screen.getByRole('textbox', { name: 'Feedback' })).toHaveAttribute(
      'placeholder',
      'Your feedback helps us improve...',
    );
    // "Submit feedback" would collide with the Feedback field, so the name says where it goes.
    const submit = screen.getByRole<HTMLButtonElement>('button', { name: 'Submit to the team' });
    expect(submit).toHaveTextContent(/^Submit$/);
    expect(submit).toHaveAttribute('type', 'submit');
    expect(submit.form).toBe(container.querySelector('form#feedback-form'));
  });

  it('is agent-ready, and the submit asks a person first', async () => {
    const { fixture } = await render(FeedbackForm);
    const ready = await checkAgentReady(bridge, fixture, 'feedback-form');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([3, 4]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['confirm']])).toEqual([
      ['native-select', 'Topic', undefined],
      ['textarea', 'Feedback', undefined],
      ['button', 'Submit to the team', 'Sends your feedback to the team'],
    ]);
  });

  it('takes a topic that an agent picks by its text', async () => {
    await render(FeedbackForm);
    const result = await bridge.agent.act({ steps: [{ ref: 'Topic', action: 'setValue', args: ['Billing'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('combobox', { name: 'Topic' })).toHaveValue('billing');
  });

  it('takes a topic that a person picks', async () => {
    await render(FeedbackForm);
    const topic = screen.getByRole('combobox', { name: 'Topic' });
    await userEvent.selectOptions(topic, 'Domains');
    expect(topic).toHaveValue('domains');
  });

  it('takes feedback from an agent and from the keyboard', async () => {
    await render(FeedbackForm);
    const feedback = screen.getByRole('textbox', { name: 'Feedback' });
    const result = await bridge.agent.act({ steps: [{ ref: 'Feedback', action: 'setValue', args: ['Love it'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(feedback).toHaveValue('Love it');
    await userEvent.type(feedback, '!');
    expect(feedback).toHaveValue('Love it!');
  });

  it('submits the form without leaving the page when the button is pressed', async () => {
    const { container } = await render(FeedbackForm);
    const events: boolean[] = [];
    container.querySelector('form')!.addEventListener('submit', (event) => events.push(event.defaultPrevented));
    const result = await bridge.agent.act({ steps: [{ ref: 'Submit to the team', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(events).toEqual([true]);
  });
});
