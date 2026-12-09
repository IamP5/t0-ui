// The tooltip example, as a person and an agent meet it. projects/registry/test-setup.ts stubs the
// popover API and layout for jsdom, so this does not cover where a tooltip is placed (the `side` of
// the Sides frame), its arrow, the top layer, the 600 ms hover delay as a person feels it, or
// painted styles.
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { agentEntries, checkAgentReady, probeBridge } from '../../testing/agent';
import { TooltipExample } from './tooltip-example';
import { scaled } from '../../testing/timeouts';

// One bridge for the file: it has no `destroy`. Outside a probe its `allow` lets every step run.
const bridge = probeBridge();

const SIDES = ['start', 'left', 'top', 'bottom', 'right', 'end'];
const LONG = 'To learn more about how this works, check out the docs. If you have any questions, please reach out to us.';
// Every trigger that takes keyboard focus, in page order, with the text of its tooltip.
const TIPS: [role: string, name: string, tip: string][] = [
  ['button', 'Show Tooltip, basic', 'Add to library'],
  ...SIDES.map((side): [string, string, string] => ['button', side, 'Add to library']),
  ['button', 'Info', 'Additional information'],
  ['button', 'Show Tooltip, long content', LONG],
  ['link', 'Learn more', 'Click to read the documentation'],
  ['button', 'Status', 'ActiveLast updated 2 hours ago'],
];
const NAMES = [...TIPS.slice(0, 9).map(([, name]) => name), 'Disabled', 'Learn more', 'Status'];

const setup = async () => {
  const user = userEvent.setup();
  const view = await render(TooltipExample);
  return { user, fixture: view.fixture, container: view.container };
};

const shown = () => screen.queryAllByRole('tooltip').map((tooltip) => tooltip.textContent?.trim());
const controls = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('button, a[href]')];

// Tabs to the element, as a person on a keyboard would. A focus from code opens no tooltip.
const focusWithKeys = async (user: ReturnType<typeof userEvent.setup>, element: HTMLElement) => {
  for (let step = 0; step < 12 && document.activeElement !== element; step++) await user.tab();
  expect(element).toHaveFocus();
  await settle();
};

describe('TooltipExample', () => {
  it('renders seven titled frames, twelve controls with names of their own, and no tooltip', async () => {
    const { container } = await setup();
    expect([...container.querySelectorAll('[data-slot="example"] > div:first-child')].map((title) => title.textContent)).toEqual([
      'Basic',
      'Sides',
      'With Icon',
      'Long Content',
      'Disabled',
      'On Link',
      'Formatted Content',
    ]);
    expect(controls(container).map((control) => control.getAttribute('aria-label') ?? control.textContent?.trim())).toEqual(NAMES);
    for (const [index, control] of controls(container).entries()) expect(control).toHaveAccessibleName(NAMES[index]);
    // The two triggers shadcn names "Show Tooltip" keep that text and take a name of their own.
    expect(controls(container).filter((control) => control.textContent?.trim() === 'Show Tooltip')).toHaveLength(2);
    for (const side of SIDES) expect(screen.getByRole('button', { name: side })).toHaveClass('capitalize');
    expect(shown()).toEqual([]);
  });

  it('is agent-ready, and an agent presses a trigger by its name', async () => {
    const { fixture } = await setup();
    expect(agentEntries(bridge.agent).map((entry) => entry.label)).toEqual(NAMES);
    const ready = await checkAgentReady(bridge, fixture, 'example');
    expect(ready.failures).toEqual([]);
    // The disabled button offers no action, so it has no probe.
    expect([ready.entries, ready.probes]).toEqual([12, 11]);

    for (const name of ['Show Tooltip, basic', 'Show Tooltip, long content', 'Status', 'Learn more']) {
      const result = await bridge.agent.act({ steps: [{ ref: name, action: 'press', args: [] }] });
      expect(result.ok, result.error?.message).toBe(true);
    }
  });

  // ui-sdk labels an open tooltip's entry with its trigger's name, so the entry and the trigger's
  // button entry answer to one label, and a press by that label closes the tooltip.
  it.fails('stays agent-ready while a tooltip is open', async () => {
    const { user, fixture } = await setup();
    await focusWithKeys(user, screen.getByRole('button', { name: 'Status' }));
    expect(shown()).toEqual(['ActiveLast updated 2 hours ago']);
    expect((await checkAgentReady(bridge, fixture, 'Status tooltip open')).failures).toEqual([]);
  });

  it.for(TIPS)('keyboard focus on the %s "%s" shows its tooltip, and Escape hides it', async ([role, name, tip]) => {
    const { user } = await setup();
    const trigger = screen.getByRole(role, { name });
    await focusWithKeys(user, trigger);
    expect(shown()).toEqual([tip]);
    expect(trigger).toHaveAccessibleDescription(tip.replace('ActiveLast', 'Active Last'));

    await user.keyboard('{Escape}');
    await settle();
    expect(shown()).toEqual([]);
    expect(trigger).toHaveFocus();
  });

  it('Tab walks the eleven triggers in page order and skips the disabled button', async () => {
    const { user } = await setup();
    for (const [role, name, tip] of TIPS) {
      await user.tab();
      await settle();
      expect(screen.getByRole(role, { name })).toHaveFocus();
      expect(shown()).toEqual([tip]);
    }
  });

  it('With Icon: the button is named by its hidden text and its icon is hidden from the name', async () => {
    await setup();
    const info = screen.getByRole('button', { name: 'Info' });
    expect(info).toHaveAttribute('data-variant', 'ghost');
    expect(info).toHaveAttribute('data-size', 'icon');
    expect(info.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('Disabled: the button is disabled, and resting the pointer on the span around it shows why', async () => {
    const { user, fixture } = await setup();
    const button = screen.getByRole('button', { name: 'Disabled' });
    expect(button).toBeDisabled();
    const wrapper = button.parentElement!;
    expect(wrapper.tagName).toBe('SPAN');
    expect(wrapper).toHaveAttribute('data-slot', 'tooltip-trigger');

    await user.hover(wrapper);
    expect(await screen.findByRole('tooltip', {}, { timeout: scaled(3000) })).toHaveTextContent('This feature is currently unavailable');
    expect((await checkAgentReady(bridge, fixture, 'Disabled tooltip open')).failures).toEqual([]);
    await user.unhover(wrapper);
  });

  it('On Link: the link keeps its href and a click does not leave the page', async () => {
    await setup();
    const link = screen.getByRole('link', { name: 'Learn more' });
    expect(link).toHaveAttribute('href', '#');
    expect(fireEvent.click(link)).toBe(false);
  });

  it('Formatted Content: the tooltip holds a bold status and a dimmed second line', async () => {
    const { user } = await setup();
    await focusWithKeys(user, screen.getByRole('button', { name: 'Status' }));
    const lines = [...screen.getByRole('tooltip').querySelectorAll('p')];
    expect(lines.map((line) => [line.textContent, line.className])).toEqual([
      ['Active', 'font-semibold'],
      ['Last updated 2 hours ago', 'text-xs opacity-80'],
    ]);
  });
});
