// projects/registry/test-setup.ts stubs the layout APIs that jsdom lacks, and jsdom applies no
// stylesheet. Not covered: the height animation of a panel, the sliding tab indicator, and painted
// styles.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { Faq } from './faq';

const bridge = probeBridge();

const TOPICS = {
  General: [
    'How secure is my financial data with Ledger?',
    'How do I connect my bank or investment accounts?',
    'Can I export my data for tax purposes?',
  ],
  Billing: [
    'What is the difference between Basic and Pro pricing tiers?',
    'How do I cancel my subscription?',
    'Do you offer a free trial?',
  ],
  Goals: [
    'How do I set up a custom financial goal?',
    'Can I track multiple goals at once?',
    'How are monthly contributions calculated?',
  ],
};

const text = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, ' ').trim();

const tabs = () =>
  within(screen.getByRole('tablist', { name: 'Question topic' }))
    .getAllByRole('tab')
    .map((tab) => [text(tab), tab.getAttribute('aria-selected')]);

/** The questions of the panel a person sees, each with whether it is open. A closed answer is not mounted. */
const questions = () => {
  const [panel, ...rest] = screen.getAllByRole('tabpanel');
  expect(rest).toEqual([]);
  return within(panel!)
    .getAllByRole('button')
    .map((trigger) => [text(trigger), trigger.getAttribute('aria-expanded')]);
};

const answer = (question: string) => {
  const trigger = screen.getByRole('button', { name: question });
  return document.getElementById(trigger.getAttribute('aria-controls')!);
};

const act = async (ref: string, action: string, ...args: unknown[]) => {
  const result = await bridge.agent.act({ steps: [{ ref, action, args }] });
  expect(result.ok, result.error?.message).toBe(true);
  await settle();
};

describe('Faq', () => {
  it('opens on General with its first question open, and has two footer buttons', async () => {
    await render(Faq);
    await settle();
    expect(tabs()).toEqual([
      ['General', 'true'],
      ['Billing', 'false'],
      ['Goals', 'false'],
    ]);
    expect(questions()).toEqual([
      [TOPICS.General[0], 'true'],
      [TOPICS.General[1], 'false'],
      [TOPICS.General[2], 'false'],
    ]);
    expect(answer(TOPICS.General[0]!)).toBeVisible();
    expect(text(answer(TOPICS.General[0]!))).toBe(
      'We use bank-level AES-256 encryption, SOC 2 Type II certified infrastructure, and never store your credentials. All connections use read-only access tokens. We are a SEC registered investment advisor.',
    );
    expect(answer(TOPICS.General[1]!)).toBeNull();
    expect(screen.getByRole('button', { name: 'Contact Support' })).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('button', { name: 'Learn More' })).toHaveAttribute('data-variant', 'link');
  });

  it('is agent-ready: the topic tabs, one named accordion per topic, and the two buttons', async () => {
    const { fixture } = await render(Faq);
    const ready = await checkAgentReady(bridge, fixture, 'faq');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([6, 21]);
    const entries = agentEntries(bridge.agent);
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([
      ['tabs', 'Question topic'],
      ['accordion', 'General questions'],
      ['accordion', 'Billing questions'],
      ['accordion', 'Goals questions'],
      ['button', 'Contact Support'],
      ['button', 'Learn More'],
    ]);
    expect(
      entries
        .filter((entry) => entry.component === 'accordion')
        .map((entry) => (entry['items'] as { label: string }[]).map((item) => item.label)),
    ).toEqual(Object.values(TOPICS));
  });

  it('shows the Billing questions when an agent picks the tab, with the first one open', async () => {
    await render(Faq);
    await act('Question topic', 'setValue', 'Billing');
    expect(tabs()).toEqual([
      ['General', 'false'],
      ['Billing', 'true'],
      ['Goals', 'false'],
    ]);
    expect(questions()).toEqual([
      [TOPICS.Billing[0], 'true'],
      [TOPICS.Billing[1], 'false'],
      [TOPICS.Billing[2], 'false'],
    ]);
    expect(text(answer(TOPICS.Billing[0]!))).toBe(
      'Basic includes budgeting, goal tracking, and up to 3 linked accounts. Pro adds unlimited accounts, dividend tracking, portfolio analysis, and priority support.',
    );
  });

  it('moves between the topics with the arrow keys', async () => {
    const user = userEvent.setup();
    await render(Faq);
    screen.getByRole('tab', { name: 'General' }).focus();
    await user.keyboard('{ArrowLeft}');
    await settle();
    expect(screen.getByRole('tab', { name: 'Goals' })).toHaveFocus();
    expect(questions().map(([question]) => question)).toEqual(TOPICS.Goals);
    await user.keyboard('{ArrowLeft}');
    await settle();
    expect(questions().map(([question]) => question)).toEqual(TOPICS.Billing);
  });

  it('opens a question an agent names, and closes the one that was open', async () => {
    await render(Faq);
    const items = agentEntries(bridge.agent).find((entry) => entry.label === 'General questions')?.['items'] as {
      value: string;
      label: string;
    }[];
    await act('General questions', 'open', items.find((item) => item.label === TOPICS.General[2])!.value);
    expect(questions()).toEqual([
      [TOPICS.General[0], 'false'],
      [TOPICS.General[1], 'false'],
      [TOPICS.General[2], 'true'],
    ]);
    expect(text(answer(TOPICS.General[2]!))).toBe(
      'Yes. Navigate to Reports > Tax Export to download a CSV or PDF summary of your transactions, dividends, and capital gains for any tax year.',
    );
    expect(answer(TOPICS.General[0]!)).toBeNull();
  });

  it('opens a question on a click and closes it on Enter', async () => {
    const user = userEvent.setup();
    await render(Faq);
    await user.click(screen.getByRole('button', { name: TOPICS.General[1] }));
    await settle();
    expect(questions()).toEqual([
      [TOPICS.General[0], 'false'],
      [TOPICS.General[1], 'true'],
      [TOPICS.General[2], 'false'],
    ]);
    expect(text(answer(TOPICS.General[1]!))).toBe(
      'Go to Settings > Linked Accounts and search for your institution. We support over 12,000 banks and brokerages via Plaid and MX.',
    );
    await user.keyboard('{Enter}');
    await settle();
    expect(questions().every(([, open]) => open === 'false')).toBe(true);
  });

  it.for(['Contact Support', 'Learn More'])('lets an agent press %s by its name', async (name) => {
    await render(Faq);
    await act(name, 'press');
  });
});
