// The variant demos of the kbd page, as a reader sees them: the keys of each demo in order, the key
// inside the button and the input group, the tooltips that show their keys on focus, and each demo
// clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { KbdButtonDemo } from './button-demo';
import { KbdGroupDemo } from './group-demo';
import { KbdInputGroupDemo } from './input-group-demo';
import { KbdPressedDemo } from './pressed-demo';
import { KbdRtlDemo } from './rtl-demo';
import { KbdTooltipDemo } from './tooltip-demo';

// The text of every key each demo draws, in order, and whether the demo has a control an agent can use.
// The tooltip demo's keys sit in its closed tooltips, which stay in the page while hidden.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, keys: readonly string[], usable: boolean])[] = [
  ['kbd-group', KbdGroupDemo, ['Ctrl + B', 'Ctrl + K'], false],
  ['kbd-button', KbdButtonDemo, ['⏎'], true],
  ['kbd-tooltip', KbdTooltipDemo, ['S', 'Ctrl', 'P'], true],
  ['kbd-input-group', KbdInputGroupDemo, ['⌘', 'K'], true],
  ['kbd-pressed', KbdPressedDemo, ['Shift', 'K'], false],
  ['kbd-rtl', KbdRtlDemo, ['⌘', '⇧', '⌥', '⌃', 'Ctrl', 'B'], false],
];

const keysOf = (container: Element): string[] =>
  [...container.querySelectorAll<HTMLElement>('kbd[t0Kbd]')].map((key) => key.textContent!.trim());

// The one open tooltip, once its text starts with `text`. jsdom hides any `popover` element, open or
// not, so this finds it by ui-sdk's `data-open` rather than by role.
const openTooltip = (text: string): Promise<HTMLElement> =>
  waitFor(() => {
    const open = [...document.querySelectorAll<HTMLElement>('[data-slot=tooltip-content][data-open]')];
    expect(open).toHaveLength(1);
    expect(open[0].getAttribute('role')).toBe('tooltip');
    expect(open[0].textContent!.trim().startsWith(text)).toBe(true);
    return open[0];
  });

describe('kbd variant demos', () => {
  it.each(DEMOS)('%s draws its keys in order, each on a kbd element', async (_key, demo, keys) => {
    const { container } = await render(demo);
    expect(keysOf(container)).toEqual(keys);
    for (const key of container.querySelectorAll('kbd[t0Kbd]')) expect(key.getAttribute('data-slot')).toBe('kbd');
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo, _keys, usable) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries > 0).toBe(usable);
    } finally {
      fixture.destroy();
    }
  });

  it('groups the two shortcuts of the group demo inside the sentence', async () => {
    const { container } = await render(KbdGroupDemo);
    const group = container.querySelector('kbd[t0KbdGroup]')!;
    expect(group.getAttribute('data-slot')).toBe('kbd-group');
    expect(keysOf(group)).toEqual(['Ctrl + B', 'Ctrl + K']);
    const sentence = group.closest('p')!.textContent!.replace(/\s+/g, ' ').trim();
    expect(sentence.startsWith('Use Ctrl + B')).toBe(true);
    expect(sentence.endsWith('Ctrl + K to open the command palette')).toBe(true);
  });

  it('puts the key at the end of the button, where a click on it still presses the button', async () => {
    const user = userEvent.setup();
    const { container } = await render(KbdButtonDemo);
    const button = screen.getByRole('button', { name: 'Accept ⏎' });
    const key = container.querySelector('kbd[t0Kbd]')!;
    expect(button.lastElementChild).toBe(key);
    expect(key.getAttribute('data-icon')).toBe('inline-end');
    expect(key.classList).toContain('pointer-events-none');
    expect(key.classList).toContain('translate-x-0.5');
    let pressed = 0;
    button.addEventListener('click', () => pressed++);
    await user.click(key);
    expect(pressed).toBe(1);
  });

  it('opens each tooltip on focus with its keys in the tooltip colors', async () => {
    const user = userEvent.setup();
    await render(KbdTooltipDemo);
    expect(screen.getByRole('group', { name: 'Document actions' })).toBeTruthy();
    expect(document.querySelector('[data-slot=tooltip-content][data-open]')).toBeNull();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Save' })).toBe(document.activeElement);
    const save = await openTooltip('Save Changes');
    expect(keysOf(save)).toEqual(['S']);
    expect(save.querySelector('kbd[t0Kbd]')!.classList).toContain('in-data-[slot=tooltip-content]:text-background');

    await user.tab();
    expect(screen.getByRole('button', { name: 'Print' })).toBe(document.activeElement);
    const print = await openTooltip('Print Document');
    expect(keysOf(print)).toEqual(['Ctrl', 'P']);
    expect(print.querySelector('kbd[t0KbdGroup]')).not.toBeNull();
  });

  it('draws the keys of the input group in the addon at the end of the input', async () => {
    const { container } = await render(KbdInputGroupDemo);
    const addon = container.querySelector('[data-align="inline-end"]')!;
    expect(keysOf(addon)).toEqual(['⌘', 'K']);
    expect(screen.getByRole('textbox', { name: 'Search' }).getAttribute('placeholder')).toBe('Search...');
  });

  it('draws each key of the pressed demo as held while it is down, and lets go when the window loses focus', async () => {
    const user = userEvent.setup();
    const { container, fixture } = await render(KbdPressedDemo);
    const held = async () => {
      await fixture.whenStable();
      return [...container.querySelectorAll('kbd[data-pressed]')].map((key) => key.textContent!.trim());
    };
    expect(await held()).toEqual([]);
    await user.keyboard('{Shift>}');
    expect(await held()).toEqual(['Shift']);
    await user.keyboard('{K>}');
    expect(await held()).toEqual(['Shift', 'K']);
    await user.keyboard('{/K}');
    expect(await held()).toEqual(['Shift']);
    window.dispatchEvent(new Event('blur'));
    expect(await held()).toEqual([]);
  });

  it('lets go of every key with Command, and takes an event with no key', async () => {
    const { container, fixture } = await render(KbdPressedDemo);
    const after = async (type: string, key: string | undefined) => {
      const event = new Event(type, { bubbles: true });
      Object.assign(event, { key });
      document.dispatchEvent(event);
      await fixture.whenStable();
      return container.querySelectorAll('kbd[data-pressed]').length;
    };
    expect(await after('keydown', 'Meta')).toBe(0);
    expect(await after('keydown', 'k')).toBe(1);
    expect(await after('keydown', undefined)).toBe(1);
    expect(await after('keyup', 'Meta')).toBe(0);
  });

  it('draws the RTL demo right to left by default, and follows the language of the frame', async () => {
    const preview = new PreviewLanguage();
    const { container, fixture } = await render(KbdRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('div')!;
    expect(root.getAttribute('dir')).toBe('rtl');

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');

    preview.language.set('he');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('rtl');
  });
});
