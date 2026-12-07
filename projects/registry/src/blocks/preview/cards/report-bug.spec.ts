// The registry test setup stubs the popover and layout APIs that jsdom lacks. Where a list opens
// is not covered here.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { ReportBug } from './report-bug';

const bridge = probeBridge();

describe('ReportBug', () => {
  it('shows the header, the four named fields with their defaults, and both buttons', async () => {
    await render(ReportBug);
    expect(screen.getByText('Report Bug')).toBeVisible();
    expect(screen.getByText('Help us fix issues faster.')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveAttribute('placeholder', 'Brief description of the issue');
    expect(screen.getByRole('combobox', { name: 'Severity' })).toHaveTextContent('Medium');
    expect(screen.getByRole('combobox', { name: 'Component' })).toHaveTextContent('Dashboard');
    expect(screen.getByRole('textbox', { name: 'Steps to reproduce' })).toHaveAttribute(
      'placeholder',
      '1. Go to\n2. Click on\n3. Observe...',
    );
    expect(screen.getByRole('button', { name: 'Attach File' })).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('button', { name: 'Submit Bug' })).toHaveAttribute('data-variant', 'default');
  });

  it('is agent-ready, and submitting the bug asks a person first', async () => {
    const { fixture } = await render(ReportBug);
    const ready = await checkAgentReady(bridge, fixture, 'report-bug');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([6, 14]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['confirm']])).toEqual([
      ['input', 'Title', undefined],
      ['select', 'Severity', undefined],
      ['select', 'Component', undefined],
      ['textarea', 'Steps to reproduce', undefined],
      ['button', 'Attach File', undefined],
      ['button', 'Submit Bug', 'Sends the bug report to the team'],
    ]);
  });

  it('takes a title, a severity, a component and steps from an agent', async () => {
    await render(ReportBug);
    const result = await bridge.agent.act({
      steps: [
        { ref: 'Title', action: 'setValue', args: ['Login fails'] },
        { ref: 'Severity', action: 'setValue', args: ['Critical'] },
        { ref: 'Component', action: 'setValue', args: ['Auth'] },
        { ref: 'Steps to reproduce', action: 'setValue', args: ['1. Sign in'] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('Login fails');
    expect(screen.getByRole('combobox', { name: 'Severity' })).toHaveTextContent('Critical');
    expect(screen.getByRole('combobox', { name: 'Component' })).toHaveTextContent('Auth');
    expect(screen.getByRole('textbox', { name: 'Steps to reproduce' })).toHaveValue('1. Sign in');
  });

  it('takes a title and steps that a person types', async () => {
    await render(ReportBug);
    const title = screen.getByRole('textbox', { name: 'Title' });
    const steps = screen.getByRole('textbox', { name: 'Steps to reproduce' });
    await userEvent.type(title, 'Chart is blank');
    await userEvent.type(steps, 'Open the dashboard');
    expect(title).toHaveValue('Chart is blank');
    expect(steps).toHaveValue('Open the dashboard');
  });

  it.for([
    ['Severity', ['Critical', 'High', 'Medium', 'Low'], 'Low'],
    ['Component', ['Dashboard', 'Auth', 'API', 'Billing'], 'Billing'],
  ] as const)('offers the %s options when a person opens the list, and takes the last one', async ([name, labels, last]) => {
    await render(ReportBug);
    const trigger = screen.getByRole('combobox', { name });
    await userEvent.click(trigger);
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent?.trim())).toEqual(labels);
    await userEvent.click(options.at(-1)!);
    expect(trigger).toHaveTextContent(last);
  });

  it.for(['Attach File', 'Submit Bug'])('lets an agent press %s by its text', async (label) => {
    await render(ReportBug);
    const result = await bridge.agent.act({ steps: [{ ref: label, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
