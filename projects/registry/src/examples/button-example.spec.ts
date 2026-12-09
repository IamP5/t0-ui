import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../testing/agent';
import { ButtonExample } from './button-example';
import { scaled } from '../../testing/timeouts';

// The probes and queries of K5 take a few seconds when other suites run beside this one.
const TIMEOUT_MS = scaled(30_000);

// One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
const bridge = probeBridge();

const TITLES = ['Variants & Sizes', 'Icon Right', 'Icon Left', 'Icon Only', 'Invalid States', 'Examples'];
const VARIANTS = ['Default', 'Secondary', 'Outline', 'Ghost', 'Destructive', 'Link'];
const SIZES = ['xs', 'sm', 'md', 'lg'];
const KINDS = ['text only', 'icon right', 'icon left', 'icon only', 'invalid'];
const DELETE = 'Presses Delete in the button example. It deletes nothing.';

const frame = (title: string) => screen.getByText(title).parentElement!;
const controls = (root: HTMLElement) => [...within(root).queryAllByRole('button'), ...within(root).queryAllByRole('link')];
const name = (control: HTMLElement) => control.getAttribute('aria-label') ?? control.textContent!.trim();

describe('ButtonExample', () => {
  it('draws the six frames in shadcn order, each row with the six variants as visible text', async () => {
    await render(ButtonExample);
    expect(screen.getAllByText((_, element) => element?.nextElementSibling?.getAttribute('data-slot') === 'example-content').map((title) => title.textContent)).toEqual(TITLES);

    for (const title of ['Variants & Sizes', 'Icon Right', 'Icon Left', 'Invalid States']) {
      const rows = [...frame(title).querySelectorAll('[data-slot="example-content"] > div')];
      expect(rows).toHaveLength(4);
      for (const row of rows) {
        expect([...row.querySelectorAll('button')].map((button) => button.textContent!.trim())).toEqual(VARIANTS);
      }
    }
    expect(controls(frame('Icon Only')).map((control) => control.textContent!.trim())).toEqual(Array(24).fill(''));
    expect(controls(frame('Examples')).map((control) => control.textContent!.trim())).toEqual(['Cancel', 'Submit', 'Delete', '', 'Link']);
  });

  it('gives every control a name that no other control has', async () => {
    const { container } = await render(ButtonExample);
    const names = controls(container).map(name);
    const matrix = KINDS.flatMap((kind) => SIZES.flatMap((size) => VARIANTS.map((variant) => `${variant}, ${size}, ${kind}`)));
    expect(names).toEqual([...matrix, 'Cancel', 'Submit', 'Delete', 'Next', 'Link, anchor']);
    expect(new Set(names).size).toBe(125);
    for (const control of controls(container)) expect(control).toHaveAccessibleName(name(control));
  });

  it('draws each size and variant, marks the invalid frame, and hides every icon from the name', async () => {
    const { container } = await render(ButtonExample);
    const sized = (title: string) => controls(frame(title)).map((control) => `${control.dataset['size']} ${control.dataset['variant']}`);
    const variants = VARIANTS.map((variant) => variant.toLowerCase());
    const product = (sizes: string[]) => sizes.flatMap((size) => variants.map((variant) => `${size} ${variant}`));
    expect(sized('Variants & Sizes')).toEqual(product(['xs', 'sm', 'default', 'lg']));
    expect(sized('Icon Only')).toEqual(product(['icon-xs', 'icon-sm', 'icon', 'icon-lg']));
    expect(sized('Examples')).toEqual(['default outline', 'default default', 'default destructive', 'icon default', 'default default']);

    for (const control of controls(container)) {
      expect(control.getAttribute('aria-invalid')).toBe(frame('Invalid States').contains(control) ? 'true' : null);
      expect(control).not.toHaveAttribute('aria-disabled');
    }
    const icons = [...container.querySelectorAll('svg')];
    expect(icons).toHaveLength(24 * 3 + 2);
    for (const icon of icons) expect(icon).toHaveAttribute('aria-hidden', 'true');
    // shadcn's one icon with no data-icon, kept as it is.
    expect(frame('Icon Right').querySelectorAll('svg:not([data-icon])')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Outline, sm, icon right' }).querySelector('svg')).not.toHaveAttribute('data-icon');
    expect(screen.getByRole('link', { name: 'Link, anchor' })).toHaveAttribute('href', '#');
  });

  // A snapshot lists 100 components and then says how many more `query` can find. K5 reads the
  // snapshot, so every name is also asked of the bridge here, with a query and a refused press.
  it('passes K5: an agent finds every control by a name that means it alone', { timeout: TIMEOUT_MS }, async () => {
    const { fixture, container } = await render(ButtonExample);
    const result = await checkAgentReady(bridge, fixture, 'button-example');
    expect(result.failures).toEqual([]);
    expect(result.entries).toBe(125);
    expect(result.probes).toBeGreaterThanOrEqual(100);
    expect(result.natives).toBe(125);

    for (const label of controls(container).map(name)) {
      const found = await bridge.agent.query({ text: label });
      const matches = 'error' in found ? [] : found.filter((entry) => !entry.offPage && entry.component !== 'more');
      expect(matches.map((entry) => entry.label), `"${label}" must name one control`).toEqual([label]);
      expect(await bridge.resolve(matches[0]!, 'press'), `a press sent to "${label}"`).toEqual({ to: 'one' });
    }
  });

  it('lets an agent press a button and the link by name, and tells it that Delete needs a person', async () => {
    await render(ButtonExample);
    const found = await bridge.agent.query({ text: 'Delete' });
    const marked = 'error' in found ? [] : found.filter((entry) => !entry.offPage);
    expect(marked.map((entry) => entry['confirm'])).toEqual([DELETE]);

    const result = await bridge.agent.act({
      steps: [
        { ref: 'Submit', action: 'press' },
        { ref: 'Ghost, lg, icon only', action: 'press' },
        { ref: 'Link, anchor', action: 'press' },
        { ref: 'Delete', action: 'press' },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
  });

  it('puts every control in the tab order, from the first button to the link', async () => {
    const { container } = await render(ButtonExample);
    const user = userEvent.setup();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Default, xs, text only' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Secondary, xs, text only' })).toHaveFocus();
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    expect(document.body).toHaveFocus();
    for (const control of controls(container)) {
      expect(control).not.toHaveAttribute('tabindex', '-1');
      expect(control).not.toBeDisabled();
    }
    screen.getByRole('link', { name: 'Link, anchor' }).focus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });
});
