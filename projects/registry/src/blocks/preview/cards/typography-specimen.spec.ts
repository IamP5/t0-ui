import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { DEFAULT_PREVIEW_CONTEXT, PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { TypographySpecimen } from './typography-specimen';
import { PAGE_TEXT } from '../../../../testing/announcers';

// jsdom has no top layer and no layout, so where the dialog and the list are placed is not covered.
const bridge = probeBridge();

async function act(fixture: ComponentFixture<unknown>, ...steps: { ref: string; action: string; args?: unknown[] }[]) {
  const result = await bridge.agent.act({ steps });
  fixture.detectChanges();
  await fixture.whenStable();
  return result;
}

async function open() {
  const view = await render(TypographySpecimen);
  const result = await act(view.fixture, { ref: 'Share Feedback', action: 'setOpen', args: [true] });
  expect(result.ok, result.error?.message).toBe(true);
  return view;
}

describe('TypographySpecimen', () => {
  it('shows the default fonts, the specimen text and the feedback button, with the dialog closed', async () => {
    await render(TypographySpecimen);
    expect(screen.getByText('Inherit - Geist')).toHaveClass('uppercase');
    expect(screen.getByText('Designing with rhythm and hierarchy.')).toHaveClass('font-heading');
    expect(
      screen.getByText(
        'A strong body style keeps long-form content readable and balances the visual weight of headings.',
      ),
    ).toBeVisible();
    expect(
      screen.getByText('Thoughtful spacing and cadence help paragraphs scan quickly without feeling dense.'),
    ).toBeVisible();
    const trigger = screen.getByRole('button', { name: 'Share Feedback' });
    expect(trigger).toHaveAttribute('data-variant', 'outline');
    expect(trigger).not.toHaveAttribute('data-open');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the heading font and the body font of the page that hosts it', async () => {
    await render(TypographySpecimen, {
      providers: [
        {
          provide: PREVIEW_CONTEXT,
          useValue: signal({ ...DEFAULT_PREVIEW_CONTEXT, font: 'Inter', fontHeading: 'Playfair Display' }),
        },
      ],
    });
    expect(screen.getByText('Playfair Display - Inter')).toBeVisible();
    expect(screen.queryByText('Inherit - Geist', PAGE_TEXT)).toBeNull();
  });

  it('shows Inherit when the heading font is the body font, as shadcn does', async () => {
    await render(TypographySpecimen, {
      providers: [
        { provide: PREVIEW_CONTEXT, useValue: signal({ ...DEFAULT_PREVIEW_CONTEXT, font: 'Inter', fontHeading: 'Inter' }) },
      ],
    });
    expect(screen.getByText('Inherit - Inter')).toBeVisible();
  });

  it('is agent-ready closed, with the dialog named by its trigger', async () => {
    const { fixture } = await render(TypographySpecimen);
    const ready = await checkAgentReady(bridge, fixture, 'typography-specimen');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 2]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['dialog', 'Share Feedback'],
    ]);
  });

  it('is agent-ready open, with every field named and sending marked for a person', async () => {
    const { fixture } = await open();
    const ready = await checkAgentReady(bridge, fixture, 'typography-specimen open');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([6, 13]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['confirm']])).toEqual([
      ['input', 'Name', undefined],
      ['input', 'Email', undefined],
      ['select', 'Category', undefined],
      ['textarea', 'Message', undefined],
      ['button', 'Submit', 'Sends the feedback'],
      ['dialog', 'Share Feedback', undefined],
    ]);
  });

  it('opens the dialog with its title, description, four fields and both buttons', async () => {
    await open();
    const dialog = screen.getByRole('dialog', { name: 'Share Feedback' });
    expect(dialog).toHaveAccessibleDescription('Let us know how we can improve your experience.');
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute('placeholder', 'Your name');
    const email = screen.getByRole('textbox', { name: 'Email' });
    expect(email).toHaveAttribute('placeholder', 'you@example.com');
    expect(email).toHaveAttribute('type', 'email');
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('General');
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveAttribute(
      'placeholder',
      "Tell us what's on your mind...",
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('button', { name: 'Submit' })).toHaveAttribute('data-variant', 'default');
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('takes a name, an email and a message that an agent types', async () => {
    const { fixture } = await open();
    const result = await act(
      fixture,
      { ref: 'Name', action: 'setValue', args: ['Ada Lovelace'] },
      { ref: 'Email', action: 'setValue', args: ['ada@example.com'] },
      { ref: 'Message', action: 'setValue', args: ['More fonts, please.'] },
    );
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Ada Lovelace');
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveValue('ada@example.com');
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('More fonts, please.');
  });

  it('offers the four categories and shows the one an agent picks by its label', async () => {
    const { fixture } = await open();
    const category = agentEntries(bridge.agent).find((entry) => entry.label === 'Category');
    expect(category?.['items']).toEqual([
      { value: 'general', label: 'General' },
      { value: 'bug', label: 'Bug Report' },
      { value: 'feature', label: 'Feature Request' },
      { value: 'improvement', label: 'Improvement' },
    ]);
    const result = await act(fixture, { ref: 'Category', action: 'setValue', args: ['Feature Request'] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Feature Request');
  });

  it('closes when an agent presses Cancel', async () => {
    const { fixture } = await open();
    const result = await act(fixture, { ref: 'Share Feedback', action: 'press', args: ['Cancel'] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Share Feedback' })).not.toHaveAttribute('data-open');
  });

  it('lets an agent press Submit, which stays open as in shadcn', async () => {
    const { fixture } = await open();
    const result = await act(fixture, { ref: 'Submit', action: 'press' });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('dialog', { name: 'Share Feedback' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Share Feedback' })).toHaveAttribute('data-open');
  });
});
