// The demos of the toggle group page, as a reader sees them: each toggle with its name and pressed
// state, a press that changes the group's value as the demo's group allows, and each demo clean through
// ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { ToggleGroupDemo } from '../toggle-group-demo';
import { ToggleGroupDisabledDemo } from './disabled-demo';
import { ToggleGroupFontWeightSelectorDemo } from './font-weight-selector-demo';
import { ToggleGroupIndicatorDemo } from './indicator-demo';
import { ToggleGroupOutlineDemo } from './outline-demo';
import { ToggleGroupRtlDemo } from './rtl-demo';
import { ToggleGroupSizesDemo } from './sizes-demo';
import { ToggleGroupSpacingDemo } from './spacing-demo';
import { ToggleGroupVerticalDemo } from './vertical-demo';

// Every demo with the name of each of its toggles, `*` after the name of one pressed at first.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, toggles: readonly string[]])[] = [
  ['toggle-group', ToggleGroupDemo, ['Toggle bold', 'Toggle italic', 'Toggle strikethrough']],
  ['toggle-group-outline', ToggleGroupOutlineDemo, ['Toggle all*', 'Toggle missed']],
  [
    'toggle-group-sizes',
    ToggleGroupSizesDemo,
    [
      'Toggle top small*',
      'Toggle bottom small',
      'Toggle left small',
      'Toggle right small',
      'Toggle top default*',
      'Toggle bottom default',
      'Toggle left default',
      'Toggle right default',
    ],
  ],
  ['toggle-group-spacing', ToggleGroupSpacingDemo, ['Toggle top*', 'Toggle bottom', 'Toggle left', 'Toggle right']],
  ['toggle-group-vertical', ToggleGroupVerticalDemo, ['Toggle bold*', 'Toggle italic*', 'Toggle underline']],
  ['toggle-group-indicator', ToggleGroupIndicatorDemo, ['All*', 'Missed', 'Voicemail', 'Align start*', 'Align center', 'Align end']],
  ['toggle-group-disabled', ToggleGroupDisabledDemo, ['Toggle bold', 'Toggle italic', 'Toggle strikethrough']],
  ['toggle-group-font-weight-selector', ToggleGroupFontWeightSelectorDemo, ['Light', 'Normal*', 'Medium', 'Bold']],
  ['toggle-group-rtl', ToggleGroupRtlDemo, ['قائمة*', 'شبكة', 'بطاقات']],
];

const togglesOf = (container: Element): HTMLButtonElement[] => [...container.querySelectorAll<HTMLButtonElement>('button[t0ToggleGroupItem]')];
const groupsOf = (container: Element): HTMLElement[] => [...container.querySelectorAll<HTMLElement>('[t0ToggleGroup]')];
const nameOf = (toggle: HTMLElement): string => toggle.getAttribute('aria-label') ?? toggle.textContent!.trim();
const shown = (toggle: HTMLElement): string => `${nameOf(toggle)}${toggle.getAttribute('aria-pressed') === 'true' ? '*' : ''}`;
const pressedNames = (container: Element): string[] =>
  togglesOf(container)
    .filter((toggle) => toggle.getAttribute('aria-pressed') === 'true')
    .map(nameOf);

describe('toggle group variant demos', () => {
  it.each(DEMOS)('%s draws its toggles with their names and pressed state', async (_key, demo, toggles) => {
    const { container } = await render(demo);
    expect(togglesOf(container).map(shown)).toEqual(toggles);
    for (const group of groupsOf(container)) expect(group.getAttribute('aria-label')).toBeTruthy();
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

  it.each([
    ['toggle-group-outline', ToggleGroupOutlineDemo, 'Toggle missed', ['Toggle missed']],
    ['toggle-group-spacing', ToggleGroupSpacingDemo, 'Toggle left', ['Toggle left']],
    ['toggle-group-rtl', ToggleGroupRtlDemo, 'شبكة', ['شبكة']],
  ] as const)('%s presses one toggle at a time', async (_key, demo, press, after) => {
    const user = userEvent.setup();
    const { container } = await render(demo);
    await user.click(screen.getByRole('button', { name: press }));
    expect(pressedNames(container)).toEqual(after);
  });

  it('presses the toggles of each group of the sizes demo apart from the other group', async () => {
    const user = userEvent.setup();
    const { container } = await render(ToggleGroupSizesDemo);
    await user.click(screen.getByRole('button', { name: 'Toggle right small' }));
    expect(pressedNames(container)).toEqual(['Toggle right small', 'Toggle top default']);
    const [small, normal] = groupsOf(container);
    expect(small.getAttribute('data-size')).toBe('sm');
    expect(normal.hasAttribute('data-size')).toBe(false);
    expect(togglesOf(small).every((toggle) => toggle.classList.contains('h-7'))).toBe(true);
    expect(togglesOf(normal).every((toggle) => toggle.classList.contains('h-8'))).toBe(true);
  });

  it('presses several toggles at once in the lead demo', async () => {
    const user = userEvent.setup();
    const { container } = await render(ToggleGroupDemo);
    await user.click(screen.getByRole('button', { name: 'Toggle bold' }));
    await user.click(screen.getByRole('button', { name: 'Toggle italic' }));
    expect(pressedNames(container)).toEqual(['Toggle bold', 'Toggle italic']);
  });

  it('presses and unpresses toggles of the vertical demo on their own, one above the other', async () => {
    const user = userEvent.setup();
    const { container } = await render(ToggleGroupVerticalDemo);
    await user.click(screen.getByRole('button', { name: 'Toggle underline' }));
    await user.click(screen.getByRole('button', { name: 'Toggle bold' }));
    expect(pressedNames(container)).toEqual(['Toggle italic', 'Toggle underline']);
    const [group] = groupsOf(container);
    expect(group.getAttribute('data-orientation')).toBe('vertical');
    expect(group.getAttribute('data-spacing')).toBe('1');
  });

  it('keeps the indicator of each group of the indicator demo behind the pressed toggle, from the keyboard too', async () => {
    const user = userEvent.setup();
    const { container } = await render(ToggleGroupIndicatorDemo);
    const behind = () => [...container.querySelectorAll<HTMLElement>('[data-highlight-target]')].map(nameOf);
    expect(container.querySelectorAll('[t0ToggleGroupIndicator][data-visible]')).toHaveLength(2);
    expect(behind()).toEqual(['All', 'Align start']);
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(behind()).toEqual(['All', 'Align start']);
    await user.keyboard(' ');
    expect(pressedNames(container)).toEqual(['Missed', 'Align start']);
    expect(behind()).toEqual(['Missed', 'Align start']);
    await user.keyboard(' ');
    expect(behind()).toEqual(['Missed', 'Align start']);
  });

  it('moves focus with the down arrow in the vertical demo', async () => {
    const user = userEvent.setup();
    await render(ToggleGroupVerticalDemo);
    screen.getByRole('button', { name: 'Toggle bold' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Toggle italic' }));
  });

  it('draws the spacing of the spacing demo on the group as its gap', async () => {
    const { container } = await render(ToggleGroupSpacingDemo);
    const [group] = groupsOf(container);
    expect(group.getAttribute('data-spacing')).toBe('2');
    expect(group.style.getPropertyValue('--gap')).toBe('2');
  });

  it('keeps every toggle of the disabled demo unpressed and focusable', async () => {
    const user = userEvent.setup();
    const { container } = await render(ToggleGroupDisabledDemo);
    const toggles = togglesOf(container);
    for (const toggle of toggles) await user.click(toggle);
    expect(pressedNames(container)).toEqual([]);
    expect(toggles.map((toggle) => toggle.getAttribute('aria-disabled'))).toEqual(['true', 'true', 'true']);
  });

  it('names the chosen weight in the font weight demo and keeps one weight pressed', async () => {
    const user = userEvent.setup();
    const { container } = await render(ToggleGroupFontWeightSelectorDemo);
    expect(container.querySelector('code')!.textContent).toBe('font-normal');
    await user.click(screen.getByRole('button', { name: 'Bold' }));
    expect(container.querySelector('code')!.textContent).toBe('font-bold');
    expect(pressedNames(container)).toEqual(['Bold']);
    await user.click(screen.getByRole('button', { name: 'Bold' }));
    expect(pressedNames(container)).toEqual(['Bold']);
    expect(container.querySelector('code')!.textContent).toBe('font-bold');
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    const { container } = await render(ToggleGroupRtlDemo);
    const [group] = groupsOf(container);
    expect(group.getAttribute('dir')).toBe('rtl');
    expect(group.getAttribute('aria-label')).toBe('العرض');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(ToggleGroupRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const [group] = groupsOf(container);
    expect(group.getAttribute('dir')).toBe('rtl');
    expect(togglesOf(container).map((toggle) => toggle.textContent!.trim())).toEqual(['רשימה', 'רשת', 'כרטיסים']);

    preview.language.set('en');
    fixture.detectChanges();
    expect(group.getAttribute('dir')).toBe('ltr');
    expect(togglesOf(container).map(shown)).toEqual(['List*', 'Grid', 'Cards']);
  });
});
