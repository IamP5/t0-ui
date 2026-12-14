// The variant demos of the progress page, as a reader sees them: each bar by name with its value,
// the slider that moves the controlled bar, the RTL bar in the frame's language, and each demo clean
// through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { ProgressCompleteDemo } from './complete-demo';
import { ProgressControlledDemo } from './controlled-demo';
import { ProgressLabelDemo } from './label-demo';
import { ProgressRtlDemo } from './rtl-demo';

// Each demo's bar: its name, its value, and the text its Value part shows, if it has one.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, name: string, value: string, shown: string | null])[] = [
  ['progress-label', ProgressLabelDemo, 'Upload progress', '56', '56%'],
  ['progress-controlled', ProgressControlledDemo, 'Task progress', '50', null],
  ['progress-complete', ProgressCompleteDemo, 'Uploading photos', '60', '60%'],
  ['progress-rtl', ProgressRtlDemo, 'تقدم الرفع', '56', '٥٦٪؜'],
];

const shownValue = (bar: HTMLElement): string | null => bar.querySelector('[data-slot="progress-value"]')?.textContent?.trim() ?? null;

describe('progress variant demos', () => {
  it.each(DEMOS)('%s draws a bar named by its label, with its value', async (_key, demo, name, value, shown) => {
    await render(demo);
    const bar = screen.getByRole('progressbar', { name });
    expect(bar.getAttribute('aria-valuenow')).toBe(value);
    expect(shownValue(bar)).toBe(shown);
    expect(bar.querySelector<HTMLElement>('[data-slot="progress-indicator"]')?.style.width).toBe(`${value}%`);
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

  it('moves the controlled bar with its slider', async () => {
    const { fixture } = await render(ProgressControlledDemo);
    const result = await bridge.agent.act({ steps: [{ ref: 'Set value', action: 'setValue', args: [80] }] });
    expect(result.ok).toBe(true);
    fixture.detectChanges();
    const bar = screen.getByRole('progressbar', { name: 'Task progress' });
    expect(bar.getAttribute('aria-valuenow')).toBe('80');
    expect(bar.querySelector<HTMLElement>('[data-slot="progress-indicator"]')?.style.width).toBe('80%');
  });

  it('fills the completion demo in steps, then says that it is done', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    try {
      const { fixture } = await render(ProgressCompleteDemo);
      const bar = () => screen.getByRole('progressbar');
      await bridge.agent.act({ steps: [{ ref: 'Upload again', action: 'press' }] });
      fixture.detectChanges();
      expect(bar().getAttribute('aria-valuenow')).toBe('0');
      vi.advanceTimersByTime(5000);
      fixture.detectChanges();
      expect(screen.getByRole('progressbar', { name: 'Photos uploaded' })).toBe(bar());
      expect(bar().getAttribute('aria-valuenow')).toBe('100');
      expect(bar().querySelector('[data-slot="progress-track"]')?.hasAttribute('data-complete')).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { fixture } = await render(ProgressRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    let bar = screen.getByRole('progressbar', { name: 'התקדמות העלאה' });
    expect(bar.getAttribute('dir')).toBe('rtl');
    expect(shownValue(bar)).toBe('56%');

    preview.language.set('en');
    fixture.detectChanges();
    await fixture.whenStable();
    bar = screen.getByRole('progressbar', { name: 'Upload progress' });
    expect(bar.getAttribute('dir')).toBe('ltr');
    expect(shownValue(bar)).toBe('56%');
  });
});
