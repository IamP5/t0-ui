// The demos of the toggle page, as a reader sees them: each toggle with its name, a press that turns it
// on and off, the disabled toggles that ignore presses, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { ToggleDemo } from '../toggle-demo';
import { ToggleDisabledDemo } from './disabled-demo';
import { ToggleOutlineDemo } from './outline-demo';
import { ToggleRtlDemo } from './rtl-demo';
import { ToggleSizesDemo } from './sizes-demo';
import { ToggleTextDemo } from './text-demo';

// Every demo with the accessible name of each of its toggles, in the order it draws them.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, toggles: readonly string[]])[] = [
  ['toggle', ToggleDemo, ['Toggle bookmark']],
  ['toggle-outline', ToggleOutlineDemo, ['Toggle italic', 'Toggle bold']],
  ['toggle-text', ToggleTextDemo, ['Toggle italic']],
  ['toggle-sizes', ToggleSizesDemo, ['Toggle small', 'Toggle default', 'Toggle large']],
  ['toggle-disabled', ToggleDisabledDemo, ['Toggle disabled default', 'Toggle disabled outline']],
  ['toggle-rtl', ToggleRtlDemo, ['Toggle bookmark']],
];

const togglesOf = (container: Element): HTMLButtonElement[] => [...container.querySelectorAll<HTMLButtonElement>('button[t0Toggle]')];
const pressed = (toggle: HTMLElement): string | null => toggle.getAttribute('aria-pressed');

describe('toggle variant demos', () => {
  it.each(DEMOS)('%s draws its toggles with their names, all off', async (_key, demo, toggles) => {
    const { container } = await render(demo);
    expect(togglesOf(container).map((toggle) => toggle.getAttribute('aria-label'))).toEqual(toggles);
    expect(togglesOf(container).map(pressed)).toEqual(toggles.map(() => 'false'));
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
    } finally {
      fixture.destroy();
    }
  });

  it.each([
    ['toggle-outline', ToggleOutlineDemo],
    ['toggle-text', ToggleTextDemo],
    ['toggle-sizes', ToggleSizesDemo],
    ['toggle-rtl', ToggleRtlDemo],
  ] as const)('%s turns a toggle on with a press and off with the next, alone', async (_key, demo) => {
    const user = userEvent.setup();
    const { container } = await render(demo);
    const [first, ...rest] = togglesOf(container);
    await user.click(first);
    expect(pressed(first)).toBe('true');
    expect(first.hasAttribute('data-pressed')).toBe(true);
    expect(rest.map(pressed)).toEqual(rest.map(() => 'false'));
    await user.click(first);
    expect(pressed(first)).toBe('false');
  });

  it('draws the outline demo with a border on each toggle', async () => {
    const { container } = await render(ToggleOutlineDemo);
    expect(togglesOf(container).every((toggle) => toggle.classList.contains('border-input'))).toBe(true);
  });

  it('draws the text demo with no border', async () => {
    const { container } = await render(ToggleTextDemo);
    expect(togglesOf(container)[0].classList).not.toContain('border');
  });

  it('draws the three sizes at their heights', async () => {
    const { container } = await render(ToggleSizesDemo);
    expect(togglesOf(container).map((toggle) => ['h-7', 'h-8', 'h-9'].find((height) => toggle.classList.contains(height)))).toEqual(['h-7', 'h-8', 'h-9']);
  });

  it('disables both toggles of the disabled demo, so a press leaves them off', async () => {
    const user = userEvent.setup();
    const { container } = await render(ToggleDisabledDemo);
    const toggles = togglesOf(container);
    expect(toggles.map((toggle) => toggle.disabled)).toEqual([true, true]);
    for (const toggle of toggles) await user.click(toggle);
    expect(toggles.map(pressed)).toEqual(['false', 'false']);
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    const { container } = await render(ToggleRtlDemo);
    const [toggle] = togglesOf(container);
    expect(toggle.getAttribute('dir')).toBe('rtl');
    expect(within(toggle).getByText('إشارة مرجعية')).toBeTruthy();
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(ToggleRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const [toggle] = togglesOf(container);
    expect(toggle.getAttribute('dir')).toBe('rtl');
    expect(toggle.textContent!.trim()).toBe('סימנייה');

    preview.language.set('en');
    fixture.detectChanges();
    expect(toggle.getAttribute('dir')).toBe('ltr');
    expect(toggle.textContent!.trim()).toBe('Bookmark');
  });
});
