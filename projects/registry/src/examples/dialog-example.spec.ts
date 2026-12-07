// The dialog example, as a person and an agent meet it. projects/registry/test-setup.ts stubs the
// popover API and layout for jsdom, so this does not cover the top layer, the backdrop's blur, the
// scroll lock, the 70vh scroller or painted styles.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { agentEntries, checkAgentReady, probeBridge } from '../../testing/agent';
import { DialogExample } from './dialog-example';

// One bridge for the file: it has no `destroy`. Outside a probe its `allow` lets every step run.
const bridge = probeBridge();

const LOREM =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.';
const SCROLLABLE = 'This is a dialog with scrollable content.';

interface Case {
  readonly trigger: string;
  // The dialog's name, which is also its label for an agent while it is open.
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly paragraphs: number;
  // Every button in the open dialog, in page order. The first takes focus when it opens.
  readonly buttons: readonly string[];
}

const CASES: readonly Case[] = [
  { trigger: 'Scrollable Content', name: 'Scrollable Content', title: 'Scrollable Content', description: SCROLLABLE, paragraphs: 10, buttons: ['Close'] },
  // Its title repeats the first dialog's, so `aria-label` on the title names it after its trigger.
  { trigger: 'Sticky Footer', name: 'Sticky Footer', title: 'Scrollable Content', description: SCROLLABLE, paragraphs: 10, buttons: ['Close, footer', 'Close'] },
  {
    trigger: 'No Close Button',
    name: 'No Close Button',
    title: 'No Close Button',
    description: "This dialog doesn't have a close button in the top-right corner.",
    paragraphs: 0,
    buttons: ['Close'],
  },
];

const setup = async () => {
  const user = userEvent.setup();
  const view = await render(DialogExample);
  return { user, fixture: view.fixture, container: view.container };
};

const trigger = (name: string) => screen.getByRole('button', { name });
const act = async (ref: string, action: string, ...args: unknown[]) => {
  const result = await bridge.agent.act({ steps: [{ ref, action, args }] });
  expect(result.ok, result.error?.message).toBe(true);
  await settle();
};

describe('DialogExample', () => {
  it('renders three titled frames, each with an outline trigger named for its frame, and no dialog', async () => {
    const { container } = await setup();
    expect([...container.querySelectorAll('[data-slot="example"] > div:first-child')].map((title) => title.textContent)).toEqual([
      'Scrollable Content',
      'With Sticky Footer',
      'No Close Button',
    ]);
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(CASES.map((dialog) => dialog.trigger));
    for (const [index, button] of buttons.entries()) {
      expect(button).toHaveAccessibleName(CASES[index]!.trigger);
      expect(button).toHaveAttribute('data-variant', 'outline');
      expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    }
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is agent-ready closed and with each dialog open', async () => {
    const { fixture } = await setup();
    expect(agentEntries(bridge.agent).map((entry) => entry.label)).toEqual(CASES.map((dialog) => dialog.trigger));
    const closed = await checkAgentReady(bridge, fixture, 'closed');
    expect(closed.failures).toEqual([]);
    expect([closed.entries, closed.probes]).toEqual([3, 6]);

    for (const dialog of CASES) {
      await act(dialog.trigger, 'setOpen', true);
      expect(screen.getByRole('dialog')).toHaveAccessibleName(dialog.name);
      const opened = await checkAgentReady(bridge, fixture, `${dialog.trigger} open`);
      expect(opened.failures).toEqual([]);
      const entry = agentEntries(bridge.agent).find((candidate) => candidate['open'] === true);
      // The bridge lists a dialog's buttons by their text, so the footer's `aria-label` is not here.
      expect([entry?.label, entry?.['buttons']]).toEqual([dialog.name, dialog.buttons.map(() => 'Close')]);
      await act(dialog.name, 'setOpen', false);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    }
  });

  it.for(CASES)('$trigger: Enter opens it with its title and text, focus lands inside, and Escape gives focus back', async (dialog) => {
    const { user } = await setup();
    trigger(dialog.trigger).focus();
    await user.keyboard('{Enter}');
    await settle();

    const opened = screen.getByRole('dialog', { name: dialog.name });
    expect(within(opened).getByRole('heading')).toHaveTextContent(dialog.title);
    expect(opened).toHaveAccessibleDescription(dialog.description);
    const paragraphs = [...opened.querySelectorAll('p:not([data-slot])')];
    expect(paragraphs.map((paragraph) => paragraph.textContent)).toEqual(Array(dialog.paragraphs).fill(LOREM));
    expect(within(opened).getAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent?.trim())).toEqual(
      dialog.buttons,
    );
    expect(within(opened).getByRole('button', { name: dialog.buttons[0] })).toHaveFocus();

    await user.keyboard('{Escape}');
    await settle();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger(dialog.trigger)).toHaveFocus();
  });

  it.for(CASES.flatMap((dialog) => dialog.buttons.map((button) => [dialog.trigger, button] as const)))(
    '%s: its "%s" button closes it and focus goes back to the trigger',
    async ([name, button]) => {
      const dialog = CASES.find((candidate) => candidate.trigger === name)!;
      const { user } = await setup();
      await user.click(trigger(dialog.trigger));
      await settle();
      await user.click(within(screen.getByRole('dialog', { name: dialog.name })).getByRole('button', { name: button }));
      await settle();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger(dialog.trigger)).toHaveFocus();
    },
  );

  it('Sticky Footer: the footer button keeps the text Close and a name apart from the corner button', async () => {
    const { user } = await setup();
    await user.click(trigger('Sticky Footer'));
    await settle();
    const opened = screen.getByRole('dialog', { name: 'Sticky Footer' });
    const footer = opened.querySelector('[data-slot="dialog-footer"]')!;
    const [close] = within(footer as HTMLElement).getAllByRole('button');
    expect([close!.textContent?.trim(), close!.getAttribute('aria-label'), close!.dataset['variant']]).toEqual(['Close', 'Close, footer', 'outline']);
    // The corner button comes after the footer, as in shadcn, and names itself with hidden text.
    const corner = within(opened).getAllByRole('button').at(-1)!;
    expect(corner).toHaveAccessibleName('Close');
    expect(footer.contains(corner)).toBe(false);
  });

  it('No Close Button: it has no corner button, and an agent closes it with its one Close button', async () => {
    await setup();
    await act('No Close Button', 'press');
    const opened = screen.getByRole('dialog', { name: 'No Close Button' });
    expect(within(opened).getAllByRole('button')).toHaveLength(1);
    expect(opened.querySelector('[data-slot="dialog-footer"] [data-slot="dialog-close"]')).toHaveTextContent('Close');

    await act('No Close Button', 'press', 'Close');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('an agent opens Sticky Footer with its trigger, cannot tell its two Close buttons apart by text, and closes it', async () => {
    await setup();
    await act('Sticky Footer', 'press');
    expect(screen.getByRole('dialog', { name: 'Sticky Footer' })).toBeInTheDocument();
    const press = await bridge.agent.act({ steps: [{ ref: 'Sticky Footer', action: 'press', args: ['Close'] }] });
    expect([press.ok, press.error?.message]).toEqual([false, expect.stringContaining('"Close" names 2 buttons')]);
    expect(screen.getByRole('dialog', { name: 'Sticky Footer' })).toBeInTheDocument();

    await act('Sticky Footer', 'setOpen', false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
