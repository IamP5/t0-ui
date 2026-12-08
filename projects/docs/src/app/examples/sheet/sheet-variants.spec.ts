// The variant demos of the sheet page, as a reader uses them: each trigger opens its sheet, named by its
// title, on the side it names, Escape closes it and gives focus back to the trigger, and each demo is clean
// through ui-sdk's bridge (K5), closed and open.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { SheetNoCloseButtonDemo } from './no-close-button-demo';
import { SheetRtlDemo } from './rtl-demo';
import { SheetSideDemo } from './side-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// Each demo, the name of a trigger, the name of the sheet it opens, and the side it opens on.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, trigger: string, title: string, side: string])[] = [
  ['sheet-side', SheetSideDemo, 'bottom', 'Edit profile', 'bottom'],
  ['sheet-no-close-button', SheetNoCloseButtonDemo, 'Open Sheet', 'No Close Button', 'right'],
  ['sheet-rtl', SheetRtlDemo, 'فتح', 'تعديل الملف الشخصي', 'left'],
];

describe('sheet variant demos', () => {
  it.each(DEMOS)('%s opens from its trigger and closes on Escape', async (_key, demo, name, title, side) => {
    const user = userEvent.setup();
    await render(demo);
    const trigger = screen.getByRole('button', { name });
    await user.click(trigger);
    await settle();
    const sheet = screen.getByRole('dialog', { name: title });
    expect(sheet.getAttribute('data-side')).toBe(side);
    await user.keyboard('{Escape}');
    await settle();
    expect(screen.queryByRole('dialog', { name: title })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready, closed and open', async (key, demo, name) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const closed = await checkAgentReady(bridge, fixture, key);
      expect(closed.failures.join('\n')).toBe('');
      expect(closed.entries).toBeGreaterThan(0);

      const trigger = [...fixture.nativeElement.querySelectorAll('button')].find(
        (button: HTMLButtonElement) => button.textContent?.trim() === name,
      ) as HTMLButtonElement;
      trigger.click();
      await settle();
      fixture.detectChanges();
      await fixture.whenStable();
      const open = await checkAgentReady(bridge, fixture, `${key} open`);
      expect(open.failures.join('\n')).toBe('');
      expect(open.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('opens one sheet on each of the four sides, each named by the side on its trigger', async () => {
    const user = userEvent.setup();
    await render(SheetSideDemo);
    for (const side of ['top', 'right', 'bottom', 'left']) {
      await user.click(screen.getByRole('button', { name: side }));
      await settle();
      const sheet = screen.getByRole('dialog', { name: 'Edit profile' });
      expect(sheet.getAttribute('data-side')).toBe(side);
      expect(sheet.querySelectorAll('p.leading-relaxed')).toHaveLength(10);
      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      await settle();
      expect(screen.queryByRole('dialog')).toBeNull();
    }
  });

  it('draws no close button when showCloseButton is false', async () => {
    const user = userEvent.setup();
    await render(SheetNoCloseButtonDemo);
    await user.click(screen.getByRole('button', { name: 'Open Sheet' }));
    await settle();
    const sheet = screen.getByRole('dialog', { name: 'No Close Button' });
    expect(sheet.querySelectorAll('button')).toHaveLength(0);
  });

  it('draws the close button, named Close, when it is left on', async () => {
    const user = userEvent.setup();
    await render(SheetSideDemo);
    await user.click(screen.getByRole('button', { name: 'right' }));
    await settle();
    const withClose = screen.getByRole('dialog', { name: 'Edit profile' });
    expect([...withClose.querySelectorAll('button')].map((button) => button.textContent?.trim())).toContain('Close');
  });

  it('draws the RTL sheet right to left in Arabic, from the left edge, with its two fields labelled', async () => {
    const user = userEvent.setup();
    await render(SheetRtlDemo);
    await user.click(screen.getByRole('button', { name: 'فتح' }));
    await settle();
    const sheet = screen.getByRole('dialog', { name: 'تعديل الملف الشخصي' });
    expect(sheet.getAttribute('dir')).toBe('rtl');
    expect(sheet.getAttribute('data-lang')).toBe('ar');
    expect((screen.getByRole('textbox', { name: 'الاسم' }) as HTMLInputElement).value).toBe('Pedro Duarte');
    expect((screen.getByRole('textbox', { name: 'اسم المستخدم' }) as HTMLInputElement).value).toBe('peduarte');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { fixture } = await render(SheetRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    expect(screen.getByRole('button', { name: 'פתח' }).getAttribute('dir')).toBe('rtl');

    preview.language.set('en');
    fixture.detectChanges();
    const trigger = screen.getByRole('button', { name: 'Open' });
    expect(trigger.getAttribute('dir')).toBe('ltr');
    await userEvent.setup().click(trigger);
    await settle();
    const sheet = screen.getByRole('dialog', { name: 'Edit profile' });
    expect(sheet.getAttribute('data-side')).toBe('right');
    expect(sheet.hasAttribute('data-lang')).toBe(false);
  });
});
