// The variant demos of the tooltip page, as a reader uses them: keyboard focus opens each tooltip at once,
// the pointer opens it after ui-sdk's delay, Escape closes it, each opens on the side it names, and each
// demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { TooltipDisabledDemo } from './disabled-demo';
import { TooltipKeyboardDemo } from './keyboard-demo';
import { TooltipRtlDemo } from './rtl-demo';
import { TooltipSidesDemo } from './sides-demo';
import { scaled } from '../../../../../registry/testing/timeouts';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// Each demo, the name of the trigger the reader reaches first, and the text of its tooltip.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, trigger: string, tip: string])[] = [
  ['tooltip-sides', TooltipSidesDemo, 'left', 'Add to library'],
  ['tooltip-keyboard', TooltipKeyboardDemo, 'Save Changes S', 'Save Changes S'],
  ['tooltip-rtl', TooltipRtlDemo, 'يسار', 'إضافة إلى المكتبة'],
];

// The tooltip that names or describes `trigger`, read by the id the trigger points at.
const tooltipOf = (container: HTMLElement, trigger: Element): HTMLElement => {
  const id = trigger.getAttribute('aria-describedby') ?? trigger.getAttribute('aria-labelledby');
  const tip = container.querySelector<HTMLElement>(`[id="${id}"]`);
  expect(tip?.getAttribute('role')).toBe('tooltip');
  return tip!;
};

// For 400 ms after a tooltip closes, the next one opens at once, so each hover below waits that out and meets ui-sdk's delay.
const forget = () => new Promise((resolve) => setTimeout(resolve, 450));

describe('tooltip variant demos', () => {
  it.each(DEMOS)('%s opens on keyboard focus and closes on Escape', async (_key, demo, name, tip) => {
    const user = userEvent.setup();
    const { container } = await render(demo);
    const trigger = within(container).getByRole('button', { name });
    const tooltip = tooltipOf(container, trigger);
    expect(tooltip.hidden).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(trigger);
    await settle();
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent!.replace(/\s+/g, ' ').trim()).toBe(tip);
    await user.keyboard('{Escape}');
    await settle();
    expect(tooltip.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
  });

  it('opens the tooltip of each side demo under the pointer, on the side its trigger names', async () => {
    const user = userEvent.setup();
    const { container } = await render(TooltipSidesDemo);
    for (const side of ['left', 'top', 'bottom', 'right']) {
      await forget();
      const trigger = within(container).getByRole('button', { name: side });
      const tooltip = tooltipOf(container, trigger);
      expect(trigger.getAttribute('aria-describedby')).toBe(tooltip.id);
      expect(tooltip.textContent!.trim()).toBe('Add to library');
      await user.hover(trigger);
      await within(container).findByRole('tooltip', undefined, { timeout: scaled(3000) });
      expect(tooltip.getAttribute('data-side')).toBe(side);
      await user.unhover(trigger);
      await settle();
    }
  });

  it('names the icon button of the keyboard demo by its tooltip, which shows the key', async () => {
    const { container } = await render(TooltipKeyboardDemo);
    const trigger = within(container).getByRole('button', { name: 'Save Changes S' });
    const tooltip = tooltipOf(container, trigger);
    expect(trigger.getAttribute('aria-labelledby')).toBe(tooltip.id);
    expect(tooltip.querySelector('kbd[data-slot="kbd"]')!.textContent).toBe('S');
  });

  it('opens the tooltip of the disabled demo from the span around the disabled button', async () => {
    const user = userEvent.setup();
    const { container } = await render(TooltipDisabledDemo);
    const button = within(container).getByRole('button', { name: 'Disabled' });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    const span = button.parentElement!;
    expect(span.getAttribute('data-slot')).toBe('tooltip-trigger');
    const tooltip = tooltipOf(container, span);
    expect(tooltip.hidden).toBe(true);
    await forget();
    await user.hover(span);
    await within(container).findByRole('tooltip', undefined, { timeout: scaled(3000) });
    expect(tooltip.textContent!.trim()).toBe('This feature is currently unavailable');
    await user.unhover(span);
    await settle();
  });

  it('draws the RTL demo right to left in Arabic, the tooltip included, on the side each trigger names', async () => {
    const user = userEvent.setup();
    const { container } = await render(TooltipRtlDemo);
    expect(container.querySelector('.grid')!.getAttribute('dir')).toBe('rtl');
    expect(within(container).getAllByRole('button')).toHaveLength(6);
    const trigger = within(container).getByRole('button', { name: 'بداية السطر' });
    trigger.focus();
    await settle();
    const tooltip = tooltipOf(container, trigger);
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.getAttribute('dir')).toBe('rtl');
    // The start of a right-to-left line is its right side.
    expect(tooltip.getAttribute('data-side')).toBe('right');
    await user.keyboard('{Escape}');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(TooltipRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('.grid')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    const top = within(container).getByRole('button', { name: 'למעלה' });
    expect(tooltipOf(container as HTMLElement, top).textContent!.trim()).toBe('הוסף לספרייה');

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(within(container).getByRole('button', { name: 'Top' })).toBeTruthy();
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each([...DEMOS.map(([key, demo]) => [key, demo] as const), ['tooltip-disabled', TooltipDisabledDemo] as const])(
    '%s is agent-ready',
    async (key, demo) => {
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
    },
  );
});
