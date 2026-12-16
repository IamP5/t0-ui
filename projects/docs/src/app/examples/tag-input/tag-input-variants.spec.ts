// The demos of the tag input page, as a reader sees them: each field with its name and its tags, the
// keys that add and remove one, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { TagInputDemo } from '../tag-input-demo';
import { TagInputDisabledDemo } from './disabled-demo';
import { TagInputEmailsDemo } from './emails-demo';
import { TagInputRtlDemo } from './rtl-demo';
import { PAGE_TEXT } from '../../../../../registry/testing/announcers';

// Every demo with the name of each field and its tags.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, fields: Readonly<Record<string, readonly string[]>>])[] = [
  ['tag-input', TagInputDemo, { Topics: ['Angular', 'Design systems'] }],
  ['tag-input-emails', TagInputEmailsDemo, { 'Invite people': ['ada@example.com'] }],
  ['tag-input-disabled', TagInputDisabledDemo, { 'Disabled labels': ['Bug', 'Needs review'], 'Read-only labels': ['Bug', 'Needs review'] }],
  ['tag-input-rtl', TagInputRtlDemo, { المواضيع: ['تصميم', 'برمجة'] }],
];

const field = (name: string) => screen.getByRole('textbox', { name });
const tagsOf = (name: string) => [...field(name).querySelectorAll('[data-slot="token-input-token"]')].map((tag) => tag.textContent!.trim());

describe('tag input demos', () => {
  it.each(DEMOS)('%s draws each field with its name and its tags', async (_key, demo, fields) => {
    const { getAllByRole } = await render(demo);
    expect(getAllByRole('textbox')).toHaveLength(Object.keys(fields).length);
    for (const [name, tags] of Object.entries(fields)) expect(tagsOf(name)).toEqual(tags);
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

  it('adds a tag with Enter and with a comma, and removes the last one with Backspace', async () => {
    const user = userEvent.setup();
    await render(TagInputDemo);
    // Each Backspace takes the tag before the caret, which a click puts at the start in jsdom.
    await user.click(field('Topics'));
    await user.keyboard('One{Enter}Two,');
    expect([...tagsOf('Topics')].sort()).toEqual(['Angular', 'Design systems', 'One', 'Two']);
    const before = tagsOf('Topics').length;
    await user.keyboard('{Backspace}');
    expect(tagsOf('Topics')).toHaveLength(before - 1);
  });

  it('keeps an address that is not whole in the text, says so, and clears it as people type on', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(TagInputEmailsDemo);
    await user.click(field('Invite people'));
    await user.keyboard('bob{Enter}');
    await fixture.whenStable();
    expect(tagsOf('Invite people')).toEqual(['ada@example.com']);
    expect(field('Invite people').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Enter a full email address.')).toBeTruthy();
    await user.keyboard('@example.com');
    await fixture.whenStable();
    expect(screen.queryByText('Enter a full email address.', PAGE_TEXT)).toBeNull();
    await user.keyboard(';');
    expect(tagsOf('Invite people')).toContain('bob@example.com');
  });

  it('keeps the tags of a disabled and of a read-only field', async () => {
    const user = userEvent.setup();
    await render(TagInputDisabledDemo);
    for (const name of ['Disabled labels', 'Read-only labels']) {
      await user.click(field(name));
      await user.keyboard('x{Enter}{Backspace}');
      expect(tagsOf(name)).toEqual(['Bug', 'Needs review']);
    }
  });
});
