// The variant demos of the popover page, as a reader uses them: each trigger opens its popover, named by
// its title, Escape closes it and gives focus back to the trigger, and each demo is clean through ui-sdk's
// bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { PopoverAlignmentsDemo } from './alignments-demo';
import { PopoverBasicDemo } from './basic-demo';
import { PopoverFormDemo } from './form-demo';
import { PopoverRtlDemo } from './rtl-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// Each demo, the name of a trigger, and the name of the popover it opens.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, trigger: string, title: string])[] = [
  ['popover-basic', PopoverBasicDemo, 'Open Popover', 'Dimensions'],
  ['popover-alignments', PopoverAlignmentsDemo, 'End', 'Aligned to end'],
  ['popover-form', PopoverFormDemo, 'Open Popover', 'Dimensions'],
  ['popover-rtl', PopoverRtlDemo, 'أعلى', 'الأبعاد'],
];

describe('popover variant demos', () => {
  it.each(DEMOS)('%s opens from its trigger and closes on Escape', async (_key, demo, name, title) => {
    const user = userEvent.setup();
    await render(demo);
    const trigger = screen.getByRole('button', { name });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await user.click(trigger);
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('dialog', { name: title })).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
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

  it('lines each alignment popover up with its own trigger', async () => {
    const user = userEvent.setup();
    await render(PopoverAlignmentsDemo);
    for (const [label, align] of [['Start', 'start'], ['Center', 'center'], ['End', 'end']] as const) {
      await user.click(screen.getByRole('button', { name: label }));
      await settle();
      const dialog = screen.getByRole('dialog', { name: `Aligned to ${align}` });
      expect(dialog.getAttribute('data-align')).toBe(align);
      await user.keyboard('{Escape}');
    }
  });

  it('labels the two fields of the form popover and keeps their values', async () => {
    const user = userEvent.setup();
    await render(PopoverFormDemo);
    await user.click(screen.getByRole('button', { name: 'Open Popover' }));
    await settle();
    expect((screen.getByRole('textbox', { name: 'Width' }) as HTMLInputElement).value).toBe('100%');
    const height = screen.getByRole('textbox', { name: 'Height' }) as HTMLInputElement;
    expect(height.value).toBe('25px');
    await user.clear(height);
    await user.type(height, '40px');
    expect(height.value).toBe('40px');
  });

  it('draws the RTL demo right to left in Arabic, the popover included, on the side each trigger names', async () => {
    const user = userEvent.setup();
    const { container } = await render(PopoverRtlDemo);
    expect(container.querySelector('.grid')!.getAttribute('dir')).toBe('rtl');
    expect(screen.getAllByRole('button')).toHaveLength(6);
    await user.click(screen.getByRole('button', { name: 'بداية السطر' }));
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'الأبعاد' });
    expect(dialog.getAttribute('dir')).toBe('rtl');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(PopoverRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('.grid')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('button', { name: 'למעלה' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('button', { name: 'Top' })).toBeTruthy();
  });
});
