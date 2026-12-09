// jsdom lays nothing out, so no test here covers where a list opens: the six sides of the Sides
// frame, the list over its trigger in Item Aligned, and the top layer. Those need a real browser.
import { isInaccessible, render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../testing/agent';
import { SelectExample } from './select-example';
import { scaled } from '../../testing/timeouts';

// The probes of K5 take a few seconds when other suites run beside this one.
const TIMEOUT_MS = scaled(30_000);

// One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
const bridge = probeBridge();

const TITLES = [
  'Basic',
  'Sides',
  'With Icons',
  'With Groups & Labels',
  'Large List',
  'Multiple Selection',
  'Sizes',
  'With Button',
  'Item Aligned',
  'Disabled',
  'In Dialog',
];
const SIDES = ['start', 'left', 'top', 'bottom', 'right', 'end'];
// Every control of the page in document order, with the text it shows before anyone uses it.
const CONTROLS: [name: string, text: string][] = [
  ['Basic', 'Select a fruit'],
  ...SIDES.map((side): [string, string] => [`Side ${side}`, side]),
  ['Chart type, sm', 'Chart Type'],
  ['Chart type, default', 'Chart Type'],
  ['Groups and labels', 'Select a fruit'],
  ['Large list', 'Select an item'],
  ['Multiple selection', 'Select fruits'],
  ['Size sm', 'Select a fruit'],
  ['Size default', 'Select a fruit'],
  ['With button, sm', 'Select a fruit'],
  ['Submit, sm', 'Submit'],
  ['With button, default', 'Select a fruit'],
  ['Submit, default', 'Submit'],
  ['Item aligned', 'Select a fruit'],
  ['Disabled', 'Select a fruit'],
  ['Open Dialog', 'Open Dialog'],
];
const FRUITS = ['Select a fruit', 'Apple', 'Banana', 'Blueberry', 'Grapes', 'Pineapple'];

const frame = (title: string) => screen.getByText(title, { selector: '[data-slot="example"] > div:first-child' }).parentElement!;
// Each select also keeps a hidden input for a form, and the closed dialog keeps its Close button.
const controls = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea')].filter((control) => !isInaccessible(control));
const select = (name: string) => screen.getByRole('combobox', { name });
const options = () => screen.getAllByRole('option').map((option) => option.textContent!.trim());

async function setup() {
  const view = await render(SelectExample);
  return { ...view, user: userEvent.setup() };
}

type User = ReturnType<typeof userEvent.setup>;

async function open(user: User, name: string) {
  await user.click(select(name));
  await settle();
}

async function choose(user: User, name: string, option: string) {
  await open(user, name);
  await user.click(screen.getByRole('option', { name: option }));
  await settle();
}

async function act(...steps: { ref: string; action: string; args?: unknown[] }[]) {
  const result = await bridge.agent.act({ steps });
  await settle();
  return result;
}

describe('SelectExample', () => {
  it('draws the eleven frames in shadcn order, and every control shows its text with its list closed', async () => {
    const { container } = await setup();
    expect([...container.querySelectorAll('[data-slot="example"] > div:first-child')].map((title) => title.textContent)).toEqual(TITLES);
    expect(frame('Sides')).toHaveClass('col-span-2');

    expect(controls(container).map((control) => [control.getAttribute('aria-label') ?? control.textContent!.trim(), control.textContent!.trim()])).toEqual(CONTROLS);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    for (const trigger of screen.getAllByRole('combobox')) {
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveAttribute('data-placeholder');
      expect(trigger).not.toHaveAttribute('aria-invalid');
    }
  });

  it('gives every control a name that no other control has, and hides every icon from the name', async () => {
    const { container } = await setup();
    // The name option of a role query is called with the name it computed for each element.
    const computed = new Map<Element, string>();
    for (const role of ['combobox', 'button']) {
      screen.queryAllByRole(role, { name: (name, element) => (computed.set(element, name), true) });
    }
    const names = controls(container).map((control) => computed.get(control));
    expect(names).toHaveLength(21);
    expect(new Set(names).size).toBe(21);
    expect(names).toEqual(CONTROLS.map(([name]) => name));
    for (const icon of container.querySelectorAll('svg')) expect(icon).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws the small and the default size, and an outline button of the same size beside each select', async () => {
    const { container } = await setup();
    const sizes = (title: string) => controls(container).filter((control) => frame(title).contains(control)).map((control) => control.dataset['size']);
    expect(sizes('With Icons')).toEqual(['sm', 'default']);
    expect(sizes('Sizes')).toEqual(['sm', 'default']);
    expect(sizes('With Button')).toEqual(['sm', 'sm', 'default', 'default']);
    expect(sizes('Basic')).toEqual(['default']);
    for (const submit of screen.getAllByRole('button', { name: /^Submit/ })) expect(submit).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('button', { name: 'Open Dialog' })).toHaveAttribute('data-variant', 'outline');
  });

  it('passes K5 with the dialog closed and with it open', { timeout: TIMEOUT_MS }, async () => {
    const { fixture } = await setup();
    const closed = await checkAgentReady(bridge, fixture, 'select-example');
    expect(closed.failures).toEqual([]);
    expect(closed.entries).toBe(21);
    expect(closed.probes).toBe(72);
    expect(closed.natives).toBe(22);

    expect((await act({ ref: 'Open Dialog', action: 'setOpen', args: [true] })).ok).toBe(true);
    await fixture.whenStable();
    expect(screen.getByRole('dialog', { name: 'Select Example' })).toBeInTheDocument();
    const opened = await checkAgentReady(bridge, fixture, 'select-example, dialog open');
    expect(opened.failures).toEqual([]);
    expect(opened.entries).toBeGreaterThan(closed.entries);
  });

  it('Basic: a click opens the six options, a choice shows in the trigger, and the null option empties it again', async () => {
    const { user } = await setup();
    const basic = select('Basic');
    await open(user, 'Basic');
    expect(basic).toHaveAttribute('aria-expanded', 'true');
    expect(options()).toEqual(FRUITS);

    await user.click(screen.getByRole('option', { name: 'Banana' }));
    await settle();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(basic).toHaveTextContent('Banana');
    expect(basic).not.toHaveAttribute('data-placeholder');
    expect(basic).toHaveFocus();

    await open(user, 'Basic');
    expect(screen.getByRole('option', { name: 'Banana' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('option', { name: 'Select a fruit' }));
    await settle();
    expect(basic).toHaveTextContent('Select a fruit');
    expect(basic).toHaveAttribute('data-placeholder');
  });

  it('Sides: each trigger shows its side until the keyboard chooses a fruit in it', async () => {
    const { user } = await setup();
    for (const side of SIDES) {
      const trigger = select(`Side ${side}`);
      expect(trigger).toHaveClass('w-28', 'capitalize');
      trigger.focus();
      await user.keyboard('{Enter}');
      await settle();
      expect(options()).toEqual(['Select', 'Apple', 'Banana', 'Blueberry']);
      await user.keyboard('{ArrowDown}{Enter}');
      await settle();
      expect(trigger).toHaveTextContent('Apple');
      expect(trigger).toHaveFocus();
    }
    await user.keyboard('{Enter}');
    await settle();
    await user.keyboard('{Escape}');
    await settle();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(select('Side end')).toHaveTextContent('Apple');
  });

  it('With Icons: an agent sets a chart by its label, and the trigger draws the icon of that chart before the label', async () => {
    const { user } = await setup();
    const result = await act(
      { ref: 'Chart type, sm', action: 'setValue', args: ['Bar'] },
      { ref: 'Chart type, default', action: 'setValue', args: ['Pie'] },
    );
    expect(result.ok, result.error?.message).toBe(true);
    const drawn = (name: string) => {
      const value = select(name).querySelector('[data-slot="select-value"]')!;
      return [value.textContent!.trim(), value.firstElementChild?.getAttribute('class')];
    };
    expect(drawn('Chart type, sm')).toEqual(['Bar', expect.stringContaining('lucide-chart-bar')]);
    expect(drawn('Chart type, default')).toEqual(['Pie', expect.stringContaining('lucide-chart-pie')]);

    await open(user, 'Chart type, sm');
    expect(options()).toEqual(['Line', 'Bar', 'Pie']);
    expect(screen.getAllByRole('option').map((option) => option.querySelector('svg')!.getAttribute('class')!.match(/lucide-chart-\w+/)![0])).toEqual([
      'lucide-chart-line',
      'lucide-chart-bar',
      'lucide-chart-pie',
    ]);
    await user.click(screen.getByRole('option', { name: 'Line' }));
    await settle();
    expect(drawn('Chart type, sm')).toEqual(['Line', expect.stringContaining('lucide-chart-line')]);
    expect(drawn('Chart type, default')[0]).toBe('Pie');
  });

  it('With Groups & Labels: the list holds two named groups with a separator between, and a vegetable can be chosen', async () => {
    const { user } = await setup();
    await open(user, 'Groups and labels');
    const texts = (group: string) => within(screen.getByRole('group', { name: group })).getAllByRole('option').map((option) => option.textContent!.trim());
    expect(texts('Fruits')).toEqual(['Apple', 'Banana', 'Blueberry']);
    expect(texts('Vegetables')).toEqual(['Carrot', 'Broccoli', 'Spinach']);
    expect(screen.getByRole('listbox').querySelectorAll('[data-slot="select-separator"]')).toHaveLength(1);
    await user.click(screen.getByRole('option', { name: 'Spinach' }));
    await settle();
    expect(select('Groups and labels')).toHaveTextContent('Spinach');
  });

  it('Large List: the list holds the empty option and Item 0 to Item 99, and an agent finds one by its label', async () => {
    const { user } = await setup();
    const result = await act({ ref: 'Large list', action: 'setValue', args: ['Item 57'] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(select('Large list')).toHaveTextContent('Item 57');

    await open(user, 'Large list');
    expect(options()).toEqual(['Select an item', ...Array.from({ length: 100 }, (_, i) => `Item ${i}`)]);
    expect(screen.getByRole('option', { name: 'Item 57' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('option', { name: 'Item 99' }));
    await settle();
    expect(select('Large list')).toHaveTextContent('Item 99');
  });

  it('Multiple Selection: the trigger shows the one fruit, then how many, and the list stays open', async () => {
    const { user } = await setup();
    const many = select('Multiple selection');
    expect(many).toHaveClass('w-72');
    await open(user, 'Multiple selection');
    expect(options()).toEqual(['Apple', 'Banana', 'Blueberry', 'Grapes', 'Pineapple', 'Strawberry', 'Watermelon']);

    const toggle = async (fruit: string) => {
      await user.click(screen.getByRole('option', { name: fruit }));
      await settle();
    };
    await toggle('Grapes');
    expect(many).toHaveTextContent('Grapes');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await toggle('Watermelon');
    expect(many).toHaveTextContent('2 fruits selected');
    await toggle('Apple');
    expect(many).toHaveTextContent('3 fruits selected');
    expect(screen.getAllByRole('option', { selected: true }).map((option) => option.textContent!.trim())).toEqual(['Apple', 'Grapes', 'Watermelon']);
    await toggle('Grapes');
    await toggle('Apple');
    expect(many).toHaveTextContent('Watermelon');
    await toggle('Watermelon');
    expect(many).toHaveTextContent('Select fruits');
    expect(many).toHaveAttribute('data-placeholder');
  });

  it('Sizes and With Button: each of the four selects keeps its own fruit, and an agent presses each Submit', async () => {
    const { user } = await setup();
    await choose(user, 'Size sm', 'Apple');
    await choose(user, 'Size default', 'Banana');
    await choose(user, 'With button, sm', 'Blueberry');
    await open(user, 'With button, default');
    expect(options()).toEqual(['Select a fruit', 'Apple', 'Banana', 'Blueberry']);
    await user.keyboard('{Escape}');
    await settle();
    expect(['Size sm', 'Size default', 'With button, sm', 'With button, default'].map((name) => select(name).textContent!.trim())).toEqual([
      'Apple',
      'Banana',
      'Blueberry',
      'Select a fruit',
    ]);

    const result = await act({ ref: 'Submit, sm', action: 'press' }, { ref: 'Submit, default', action: 'press' });
    expect(result.ok, result.error?.message).toBe(true);
  });

  it('Item Aligned: Grapes is disabled, the keyboard passes over it, and the list is marked to open over its trigger', async () => {
    const { user } = await setup();
    const aligned = select('Item aligned');
    aligned.focus();
    await user.keyboard('{Enter}');
    await settle();
    expect(options()).toEqual(FRUITS);
    expect(screen.getByRole('listbox').closest('[data-slot="select-content"]')).toHaveAttribute('data-align-trigger', 'true');
    expect(screen.getAllByRole('option').filter((option) => option.getAttribute('aria-disabled') === 'true').map((option) => option.textContent!.trim())).toEqual(['Grapes']);

    await user.keyboard('{End}');
    expect(screen.getByRole('option', { name: 'Pineapple' })).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('option', { name: 'Blueberry' })).toHaveFocus();
    await user.keyboard('{Enter}');
    await settle();
    expect(aligned).toHaveTextContent('Blueberry');
  });

  it('Disabled: the trigger is disabled and neither a click nor an agent opens or changes it', async () => {
    const { user } = await setup();
    const disabled = select('Disabled');
    expect(disabled).toBeDisabled();
    await open(user, 'Disabled');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    for (const trigger of screen.getAllByRole('combobox')) if (trigger !== disabled) expect(trigger).toBeEnabled();

    const result = await act({ ref: 'Disabled', action: 'setValue', args: ['Apple'] });
    expect(result.ok).toBe(false);
    expect(disabled).toHaveTextContent('Select a fruit');
  });

  it('In Dialog: the button opens a named dialog, its select takes a fruit, and Escape gives focus back to the button', async () => {
    const { user } = await setup();
    const button = screen.getByRole('button', { name: 'Open Dialog' });
    await user.click(button);
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'Select Example' });
    expect(dialog).toHaveAccessibleDescription('Use the select below to choose a fruit.');
    const inside = within(dialog).getByRole('combobox', { name: 'Fruit in the dialog' });
    expect(inside).toHaveTextContent('Select a fruit');
    expect(within(dialog).getAllByRole('button').map((control) => control.textContent!.trim())).toEqual(['Close']);

    await user.click(inside);
    await settle();
    expect(options()).toEqual(FRUITS);
    await user.click(screen.getByRole('option', { name: 'Pineapple' }));
    await settle();
    expect(inside).toHaveTextContent('Pineapple');
    expect(screen.getByRole('dialog', { name: 'Select Example' })).toBeInTheDocument();
    expect(select('Basic')).toHaveTextContent('Select a fruit');

    await user.keyboard('{Escape}');
    await settle();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });
});
