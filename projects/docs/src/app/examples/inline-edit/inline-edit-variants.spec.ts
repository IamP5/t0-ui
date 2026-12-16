// The demos of the inline edit page, as a reader sees them: the text with its name, an edit that is
// saved, refused or disabled, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { InlineEditDemo } from '../inline-edit-demo';
import { InlineEditDisabledDemo } from './disabled-demo';
import { InlineEditEmptyDemo } from './empty-demo';
import { InlineEditHeadingDemo } from './heading-demo';
import { InlineEditValidationDemo } from './validation-demo';
import { PAGE_TEXT } from '../../../../../registry/testing/announcers';

// Every demo with the name of its text, which is the name of the group and the value.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, name: string])[] = [
  ['inline-edit', InlineEditDemo, 'Project name Website redesign'],
  ['inline-edit-heading', InlineEditHeadingDemo, 'Title Quarterly report'],
  ['inline-edit-empty', InlineEditEmptyDemo, 'Description Add a description'],
  ['inline-edit-validation', InlineEditValidationDemo, 'Workspace name design-team'],
  ['inline-edit-disabled', InlineEditDisabledDemo, 'Organization t0-ui'],
];

const text = () => screen.getByRole('button', { name: / / }) as HTMLButtonElement;
const field = () => screen.queryByRole('textbox') as HTMLInputElement | null;

describe('inline edit demos', () => {
  it.each(DEMOS)('%s shows its text with its name, and no field', async (_key, demo, name) => {
    await render(demo);
    expect(screen.getByRole('button', { name })).toBeTruthy();
    expect(field()).toBeNull();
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

  it('edits and saves the text of the first demo', async () => {
    const user = userEvent.setup();
    await render(InlineEditDemo);
    await user.click(text());
    expect(document.activeElement).toBe(field());
    await user.keyboard('New site');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(text().textContent).toBe('New site');
  });

  it('gives the text and the field of the heading one size', async () => {
    const { container } = await render(InlineEditHeadingDemo);
    for (const part of container.querySelectorAll('button[t0InlineEditPreview], input[t0InlineEditInput]')) {
      expect(['h-12', 'text-2xl', 'font-semibold'].every((name) => part.classList.contains(name))).toBe(true);
    }
    expect(container.querySelector('h2')!.contains(text())).toBe(true);
  });

  it('refuses the name that is taken, says why, and takes another', async () => {
    const user = userEvent.setup();
    await render(InlineEditValidationDemo);
    await user.click(text());
    await user.keyboard('admin{Enter}');
    expect(screen.getByText('Choose a name that nobody uses yet.')).toBeTruthy();
    expect([field()!.getAttribute('aria-invalid'), document.activeElement === field()]).toEqual(['true', true]);
    await user.clear(field()!);
    await user.keyboard('platform{Enter}');
    expect(screen.queryByText('Choose a name that nobody uses yet.', PAGE_TEXT)).toBeNull();
    expect(text().textContent).toBe('platform');
  });

  it('does not edit the disabled demo', async () => {
    const user = userEvent.setup();
    await render(InlineEditDisabledDemo);
    const locked = screen.getByRole('button', { name: 'Organization t0-ui' }) as HTMLButtonElement;
    expect(locked.disabled).toBe(true);
    await user.click(locked);
    expect(field()).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Team Design' }));
    expect(document.activeElement).toBe(field());
  });
});
