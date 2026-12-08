// The variant demos of the resizable page, as a reader uses them: each handle moves with the keys along
// its group's axis, the RTL demo follows the frame's language and direction, and each demo is clean
// through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { ResizableHandleDemo } from './handle-demo';
import { ResizableRtlDemo } from './rtl-demo';
import { ResizableVerticalDemo } from './vertical-demo';

// Each demo, the name of its first handle, where that handle starts, the key that grows the panel
// before it, and the key that shrinks it.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, handle: string, start: string, grow: string, shrink: string])[] = [
  ['resizable-vertical', ResizableVerticalDemo, 'Resize Header', '25', '{ArrowDown}', '{ArrowUp}'],
  ['resizable-handle', ResizableHandleDemo, 'Resize Sidebar', '25', '{ArrowRight}', '{ArrowLeft}'],
  ['resizable-rtl', ResizableRtlDemo, 'تغيير حجم واحد', '50', '{ArrowLeft}', '{ArrowRight}'],
];

const value = (element: HTMLElement): number => Number(element.getAttribute('aria-valuenow'));

describe('resizable variant demos', () => {
  it.each(DEMOS)('%s moves its handle with the keys along its axis', async (_key, demo, name, start, grow, shrink) => {
    const user = userEvent.setup();
    await render(demo);
    const handle = screen.getByRole('separator', { name });
    expect(handle.getAttribute('aria-valuenow')).toBe(start);
    handle.focus();
    await user.keyboard(grow);
    expect(value(handle)).toBeGreaterThan(Number(start));
    await user.keyboard(shrink);
    await user.keyboard(shrink);
    expect(value(handle)).toBeLessThan(Number(start));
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

  it('stacks the vertical demo, with a plain line between its panels', async () => {
    const { container } = await render(ResizableVerticalDemo);
    expect(container.querySelector('[data-slot="resizable"]')!.getAttribute('data-orientation')).toBe('vertical');
    const line = screen.getByRole('separator', { name: 'Resize Header' });
    expect(line.getAttribute('aria-orientation')).toBe('horizontal');
    expect(line.querySelector('[data-slot="resizable-handle-icon"]')).toBeNull();
  });

  it('draws a grip on the handle of the handle demo', async () => {
    await render(ResizableHandleDemo);
    const grip = screen.getByRole('separator', { name: 'Resize Sidebar' });
    expect(grip.getAttribute('aria-orientation')).toBe('vertical');
    expect(grip.querySelector('[data-slot="resizable-handle-icon"]')).not.toBeNull();
  });

  it('nests a vertical group in the RTL demo, both right to left in Arabic', async () => {
    const { container } = await render(ResizableRtlDemo);
    const groups = container.querySelectorAll('[data-slot="resizable"]');
    expect(groups).toHaveLength(2);
    for (const group of groups) expect(group.getAttribute('dir')).toBe('rtl');
    expect(screen.getByText('واحد')).toBeTruthy();
    const inner = screen.getByRole('separator', { name: 'تغيير حجم اثنان' });
    expect(inner.getAttribute('aria-valuenow')).toBe('25');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(ResizableRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('[data-slot="resizable"]')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('separator', { name: 'שינוי גודל אחד' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('separator', { name: 'Resize One' })).toBeTruthy();
    expect(screen.getByText('One')).toBeTruthy();
  });
});
