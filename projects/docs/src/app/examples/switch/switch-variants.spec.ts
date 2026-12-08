// The variant demos of the switch page, as a reader sees them: each switch with its name and state,
// the behaviour each demo shows, and each demo usable by an agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { SwitchChoiceCardDemo } from './choice-card-demo';
import { SwitchDescriptionDemo } from './description-demo';
import { SwitchDisabledDemo } from './disabled-demo';
import { SwitchInvalidDemo } from './invalid-demo';
import { SwitchRtlDemo } from './rtl-demo';
import { SwitchSizesDemo } from './sizes-demo';

interface Drawn {
  readonly name: string | RegExp;
  readonly checked: string;
}

// Every switch of each demo in document order, with its accessible name and aria-checked.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, switches: readonly Drawn[]])[] = [
  ['switch-description', SwitchDescriptionDemo, [{ name: 'Share across devices', checked: 'false' }]],
  [
    'switch-choice-card',
    SwitchChoiceCardDemo,
    [
      { name: /^Share across devices/, checked: 'false' },
      { name: /^Enable notifications/, checked: 'true' },
    ],
  ],
  ['switch-disabled', SwitchDisabledDemo, [{ name: 'Disabled', checked: 'false' }]],
  ['switch-invalid', SwitchInvalidDemo, [{ name: 'Accept terms and conditions', checked: 'false' }]],
  [
    'switch-sizes',
    SwitchSizesDemo,
    [
      { name: 'Small', checked: 'false' },
      { name: 'Default', checked: 'false' },
    ],
  ],
  ['switch-rtl', SwitchRtlDemo, [{ name: 'المشاركة عبر الأجهزة', checked: 'false' }]],
];

describe('switch variant demos', () => {
  it.each(DEMOS)('%s draws its switches with their names and states', async (_key, demo, switches) => {
    await render(demo);
    const all = screen.getAllByRole('switch');
    expect(all).toHaveLength(switches.length);
    for (const [i, sw] of all.entries()) {
      expect(screen.getAllByRole('switch', { name: switches[i].name }), `switch ${i}`).toContain(sw);
      expect(sw.getAttribute('aria-checked'), `switch ${i}`).toBe(switches[i].checked);
    }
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
      expect(result.entries > 0).toBe(true);
    } finally {
      fixture.destroy();
    }
  });

  it('toggles the description switch from a click on its label and describes it', async () => {
    await render(SwitchDescriptionDemo);
    const sw = screen.getByRole('switch', { name: 'Share across devices' });
    expect(sw.getAttribute('aria-describedby')).toBeTruthy();
    expect(document.getElementById(sw.getAttribute('aria-describedby')!)?.textContent).toContain('Focus is shared');
    await userEvent.click(screen.getByText('Share across devices'));
    expect(sw.getAttribute('aria-checked')).toBe('true');
    await userEvent.click(sw);
    expect(sw.getAttribute('aria-checked')).toBe('false');
  });

  it('toggles with Space but not with Enter, as ui-sdk does', async () => {
    await render(SwitchDescriptionDemo);
    const sw = screen.getByRole('switch');
    sw.focus();
    await userEvent.keyboard('{Enter}');
    expect(sw.getAttribute('aria-checked')).toBe('false');
    await userEvent.keyboard(' ');
    expect(sw.getAttribute('aria-checked')).toBe('true');
  });

  it('toggles a choice card from a click anywhere on the card', async () => {
    await render(SwitchChoiceCardDemo);
    const share = screen.getByRole('switch', { name: /^Share across devices/ });
    const notify = screen.getByRole('switch', { name: /^Enable notifications/ });
    await userEvent.click(screen.getByText('Focus is shared across devices, and turns off when you leave the app.'));
    expect(share.getAttribute('aria-checked')).toBe('true');
    await userEvent.click(screen.getByText('Enable notifications'));
    expect(notify.getAttribute('aria-checked')).toBe('false');
  });

  it('keeps the disabled switch off and marks its field disabled', async () => {
    const { container } = await render(SwitchDisabledDemo);
    const sw = screen.getByRole('switch');
    expect(sw.hasAttribute('data-disabled')).toBe(true);
    expect(container.querySelector('[t0Field]')!.hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(sw);
    await userEvent.click(screen.getByText('Disabled'));
    expect(sw.getAttribute('aria-checked')).toBe('false');
  });

  it('marks the invalid switch and its field invalid', async () => {
    const { container } = await render(SwitchInvalidDemo);
    expect(screen.getByRole('switch').getAttribute('aria-invalid')).toBe('true');
    expect(container.querySelector('[t0Field]')!.hasAttribute('data-invalid')).toBe(true);
  });

  it('draws a small and a default switch', async () => {
    await render(SwitchSizesDemo);
    expect(screen.getByRole('switch', { name: 'Small' }).getAttribute('data-size')).toBe('sm');
    expect(screen.getByRole('switch', { name: 'Default' }).getAttribute('data-size')).toBe('default');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(SwitchRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const field = container.querySelector('[t0Field]')!;
    expect(field.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('switch', { name: 'שיתוף בין מכשירים' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(field.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('switch', { name: 'Share across devices' })).toBeTruthy();
  });
});
