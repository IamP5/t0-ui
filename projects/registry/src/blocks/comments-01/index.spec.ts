// The comments-01 block: a comment and a reply go to their places in the thread, and a reaction counts you.
// Not covered: the cut of a long comment and the height a new one opens, which need a layout.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Comments01 } from './index';

const bridge = probeBridge();

const open = async () => {
  const { container, fixture } = await render(Comments01);
  await fixture.whenStable();
  const thread = () => [...container.querySelectorAll('ol > li')].map((row) => row.querySelector('[data-slot=collapsible] p')!.textContent);
  return { fixture, thread };
};

describe('Comments01', () => {
  it('adds a comment at the end, empties the field and keeps focus in it', async () => {
    const { fixture, thread } = await open();
    const before = thread();
    const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Comment' });
    await userEvent.type(field, '  Looks good to me. ');
    await userEvent.click(screen.getByRole('button', { name: 'Comment' }));
    await fixture.whenStable();
    expect(thread()).toEqual([...before, 'Looks good to me.']);
    expect(field.value).toBe('');
    expect(document.activeElement).toBe(field);
    expect(screen.getByRole('status').textContent).toBe('4 comments');
  });

  it('posts no empty comment', async () => {
    const { fixture, thread } = await open();
    const before = thread();
    expect(screen.getByRole('button', { name: 'Comment' }).getAttribute('aria-disabled')).toBe('true');
    await userEvent.type(screen.getByRole('textbox', { name: 'Comment' }), '   {Control>}{Enter}{/Control}');
    await fixture.whenStable();
    expect(thread()).toEqual(before);
  });

  it('puts a reply under the comment it answers, also a reply to a reply', async () => {
    const { fixture, thread } = await open();
    for (const [author, text] of [
      ['Maya Chen', 'First'],
      ['Leo Martin', 'Second'],
    ] as const) {
      await userEvent.click(screen.getByRole('button', { name: 'Reply to ' + author }));
      await fixture.whenStable();
      const field = screen.getByRole('textbox', { name: 'Reply to ' + author });
      expect(document.activeElement).toBe(field);
      await userEvent.type(field, text + '{Control>}{Enter}{/Control}');
      await fixture.whenStable();
    }
    expect(thread().slice(2, 4)).toEqual(['First', 'Second']);
    expect(screen.getByRole('textbox', { name: 'Comment' })).toBeTruthy();
  });

  it('counts your reaction, and adds one from the picker', async () => {
    const { fixture } = await open();
    const reactions = within(screen.getByRole('group', { name: 'Reactions to Nora Haddad' }));
    await userEvent.click(reactions.getByRole('button', { name: 'Add a reaction to Nora Haddad' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Party' }));
    await fixture.whenStable();
    const party = await reactions.findByRole('button', { name: /^Party/ });
    expect(party.getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(party);
    await vi.waitFor(() => expect(reactions.queryByRole('button', { name: /^Party/ })).toBeNull());
  });

  it('is agent-ready', async () => {
    const { fixture } = await open();
    expect((await checkAgentReady(bridge, fixture, 'comments-01')).failures).toEqual([]);
  });
});
