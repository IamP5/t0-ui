// The demos of the mention input page, as a reader sees them: each field with its name, the suggestions
// a trigger lists, and what choosing one writes. ui-sdk opens the list by itself only for a key a person
// presses, which jsdom has none of, so Ctrl+Space opens it here. agent-ready.spec.ts drives each demo
// through ui-sdk's bridge (K5), and verification/motion/mention-input.test.ts opens it by typing.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { settle } from '@ui-sdk/core/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { scaled } from '../../../../../registry/testing/timeouts';
import { MentionInputDemo } from '../mention-input-demo';
import { MentionInputCommandsDemo } from './commands-demo';
import { MentionInputComposerDemo } from './composer-demo';
import { MentionInputGroupsDemo } from './groups-demo';
import { MentionInputLoadingDemo } from './loading-demo';
import { MentionInputRtlDemo } from './rtl-demo';
import { MentionInputTokensDemo } from './tokens-demo';

const CHANNELS = ['announcements', 'design', 'design-reviews', 'engineering', 'general', 'launches', 'support'];

// Every demo whose field is a textarea: the name of the field, what is typed, and the names listed.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, field: string, typed: string, rows: readonly string[]])[] = [
  ['mention-input', MentionInputDemo, 'Comment', '@des', ['Hollis Grant', 'Wren Takahashi']],
  ['mention-input-groups', MentionInputGroupsDemo, 'Announcement', '@every', ['Everyone']],
  ['mention-input-commands', MentionInputCommandsDemo, 'Reply', '/', ['status', 'remind', 'archive']],
  ['mention-input-composer', MentionInputComposerDemo, 'Chat message', '#', ['design', 'engineering', 'general', 'support']],
  ['mention-input-loading', MentionInputLoadingDemo, 'Message', '@w', ['Wren Takahashi']],
  ['mention-input-rtl', MentionInputRtlDemo, 'تعليق', '@', ['سارة حسن', 'عمر خالد', 'ليلى منصور']],
];

const field = (name: string) => screen.getByRole<HTMLTextAreaElement>('textbox', { name });
// jsdom hides every popover, so a row that does not match is told from its `hidden`.
const rowsIn = () => screen.queryAllByRole('option', { hidden: true }).filter((row) => !row.hidden && row.closest('[data-open]'));
const names = () => rowsIn().map((row) => row.textContent!.trim());
const type = async (name: string, text: string) => {
  const user = userEvent.setup();
  await user.click(field(name));
  await user.keyboard(text);
  await user.keyboard('{Control>} {/Control}');
  await settle();
  return user;
};

describe('mention input demos', () => {
  it.each(DEMOS)('%s names its field and lists what matches', async (_key, demo, name, typed, rows) => {
    await render(demo);
    expect(names()).toEqual([]);
    await type(name, typed);
    const seen = names();
    expect(seen).toHaveLength(rows.length);
    for (const [at, row] of rows.entries()) expect(seen[at]).toContain(row);
  });

  it('writes the label and a space, and finds a person by the team', async () => {
    await render(MentionInputDemo);
    const user = await type('Comment', 'Thanks @legal');
    await user.keyboard('{Enter}');
    await settle();
    expect(field('Comment').value).toBe('Thanks @Tomasz Wójcik ');
    expect(names()).toEqual([]);
  });

  it('says which command was chosen, with its arguments', async () => {
    const { fixture } = await render(MentionInputCommandsDemo);
    const user = await type('Reply', '/arch');
    await user.keyboard('{Enter}');
    await settle();
    await fixture.whenStable();
    expect(screen.getByText('Command: /archive')).toBeTruthy();
  });

  it('types the trigger and opens the list from a button, and keeps the focus in the field', async () => {
    const user = userEvent.setup();
    await render(MentionInputComposerDemo);
    await user.click(field('Chat message'));
    await user.click(screen.getByRole('button', { name: 'Mention a person' }));
    await settle();
    expect(field('Chat message').value).toBe('@');
    expect(names()).toEqual(['Hollis Grant', 'Inès Moreau', 'Kofi Mensah', 'Wren Takahashi']);
    expect(document.activeElement).toBe(field('Chat message'));
  });

  it.each([
    ['Thanks', 'Mention a person', 'Thanks @'],
    ['Thanks ', 'Mention a person', 'Thanks @'],
    ['Thanks @ho', 'Mention a person', 'Thanks @ho'],
    ['Thanks @ho', 'Link a channel', 'Thanks @ho #'],
  ])('opens the list from a button after "%s": %s', async (text, button, value) => {
    const user = userEvent.setup();
    await render(MentionInputComposerDemo);
    await user.click(field('Chat message'));
    await user.keyboard(text);
    await user.click(screen.getByRole('button', { name: button }));
    await settle();
    expect(field('Chat message').value).toBe(value);
    expect(names().length).toBeGreaterThan(0);
  });

  it.each([
    ['one two', 4, 7, 'Mention a person', 'one two @'],
    ['Hello world', 8, 8, 'Link a channel', 'Hello world #'],
  ])('writes the trigger after what is selected and after the word the caret is in: "%s" from %i to %i', async (text, from, to, button, value) => {
    const user = userEvent.setup();
    await render(MentionInputComposerDemo);
    await user.click(field('Chat message'));
    await user.keyboard(text);
    field('Chat message').setSelectionRange(from, to);
    await user.click(screen.getByRole('button', { name: button }));
    await settle();
    expect(field('Chat message').value).toBe(value);
    expect(names().length).toBeGreaterThan(0);
  });

  // The recipe of the docs page for a field that sends on Enter.
  it('keeps Enter for the list, also while the key stays down, and sends on the next press', async () => {
    const { fixture } = await render(MentionInputComposerDemo);
    const user = await type('Chat message', 'Ask @kof');
    expect(names()).toEqual(['Kofi Mensah']);
    // Held down, the key repeats after it chose the person and closed the list.
    await user.keyboard('{Enter>}');
    await settle();
    await fixture.whenStable();
    expect(names()).toEqual([]);
    for (let repeat = 0; repeat < 3; repeat++) fireEvent.keyDown(field('Chat message'), { key: 'Enter', repeat: true });
    await user.keyboard('{/Enter}');
    await fixture.whenStable();
    expect(field('Chat message').value).toBe('Ask @Kofi Mensah ');
    expect(screen.getByText('Nothing sent yet.')).toBeTruthy();

    await user.keyboard('{Enter}');
    await fixture.whenStable();
    expect(screen.getByText('Sent: Ask @Kofi Mensah')).toBeTruthy();
    expect(field('Chat message').value).toBe('');
  });

  it('sends on Enter while the list is open and says that nothing was found', async () => {
    const { fixture } = await render(MentionInputComposerDemo);
    const user = await type('Chat message', 'Meet me @5pm');
    await fixture.whenStable();
    expect(screen.getByText('Nothing found').hasAttribute('data-empty')).toBe(true);
    expect(names()).toEqual([]);
    await user.keyboard('{Enter}');
    await fixture.whenStable();
    expect(screen.getByText('Sent: Meet me @5pm')).toBeTruthy();
    expect(field('Chat message').value).toBe('');
  });

  it('sends from the button, and nothing while the field is empty', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(MentionInputComposerDemo);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('Nothing sent yet.')).toBeTruthy();
    await user.click(field('Chat message'));
    await user.keyboard('On my way');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await fixture.whenStable();
    expect(screen.getByText('Sent: On my way')).toBeTruthy();
  });

  it('says the number of suggestions in the language of the page', async () => {
    await render(MentionInputRtlDemo);
    await type('تعليق', '@');
    expect(document.querySelector('[data-slot="trigger-menu-status"]')!.textContent!.trim()).toBe('عدد الاقتراحات: 3');
  });

  it('shows the channels once they are there, and a text until then', async () => {
    await render(MentionInputLoadingDemo);
    await type('Message', '#');
    expect(screen.getByText('Loading channels').hasAttribute('data-empty')).toBe(true);
    await vi.waitFor(() => expect(names()).toEqual(CHANNELS), { timeout: scaled(3000) });
    expect(screen.getByText('Loading channels').hasAttribute('data-empty')).toBe(false);
  });

  it('holds a mention as a token and names who it notifies', async () => {
    await render(MentionInputTokensDemo);
    expect(document.querySelector('[data-slot="token-input-token"]')!.textContent!.trim()).toBe('@Kofi Mensah');
    expect(screen.getByText('Notifies: kofi')).toBeTruthy();
  });
});
