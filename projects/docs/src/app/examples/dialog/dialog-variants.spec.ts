// The variant demos of the dialog page, as a reader uses them: each trigger opens its dialog, named by
// its title, Escape closes it and gives focus back to the trigger, and each demo is clean through ui-sdk's
// bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { DialogCloseButtonDemo } from './close-button-demo';
import { DialogLeadDemo } from './lead-demo';
import { DialogMorphDemo } from './morph-demo';
import { DialogNestedDemo } from './nested-demo';
import { DialogNoCloseButtonDemo } from './no-close-button-demo';
import { DialogRtlDemo } from './rtl-demo';
import { DialogScrollableContentDemo } from './scrollable-content-demo';
import { DialogStickyFooterDemo } from './sticky-footer-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// Each demo, the name of its trigger, the name of the dialog it opens, and how many buttons answer to "Close".
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, trigger: string, title: string, closes: number])[] = [
  ['dialog-lead', DialogLeadDemo, 'Open Dialog', 'Edit profile', 1],
  ['dialog-close-button', DialogCloseButtonDemo, 'Share', 'Share link', 1],
  ['dialog-no-close-button', DialogNoCloseButtonDemo, 'No Close Button', 'No Close Button', 0],
  ['dialog-sticky-footer', DialogStickyFooterDemo, 'Sticky Footer', 'Sticky Footer', 1],
  ['dialog-scrollable-content', DialogScrollableContentDemo, 'Scrollable Content', 'Scrollable Content', 1],
  ['dialog-rtl', DialogRtlDemo, 'فتح الحوار', 'تعديل الملف الشخصي', 1],
  ['dialog-nested', DialogNestedDemo, 'Account', 'Account', 1],
  ['dialog-morph', DialogMorphDemo, 'Invite teammate', 'Invite a teammate', 1],
];

async function open(demo: Type<unknown>, trigger: string, title: string) {
  const user = userEvent.setup();
  const view = await render(demo);
  const button = screen.getByRole('button', { name: trigger });
  await user.click(button);
  await settle();
  return { user, view, button, dialog: screen.getByRole('dialog', { name: title }) };
}

describe('dialog variant demos', () => {
  it.each(DEMOS)('%s opens from its trigger and closes on Escape', async (_key, demo, trigger, title) => {
    const { user, button, dialog } = await open(demo, trigger, title);
    expect(button.hasAttribute('data-open')).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    await user.keyboard('{Escape}');
    await settle();
    expect(button.hasAttribute('data-closed')).toBe(true);
    expect(document.activeElement).toBe(button);
  });

  it.each(DEMOS)('%s draws one Close button at most', async (_key, demo, trigger, title, closes) => {
    const { dialog } = await open(demo, trigger, title);
    expect(within(dialog).queryAllByRole('button', { name: 'Close' })).toHaveLength(closes);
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

  // The bridge sends a press by label. "Close" and "Close dialog" share a word, so each must still
  // name one button: the footer's and the corner's.
  it.each([
    ['close button', DialogCloseButtonDemo, 'Share', 'Share link'],
    ['sticky footer', DialogStickyFooterDemo, 'Sticky Footer', 'Sticky Footer'],
  ] as const)('the %s dialog: a press on "Close" and one on "Close dialog" each reach one button through the bridge', async (_name, demo, trigger, title) => {
    const { user, button, dialog } = await open(demo, trigger, title);
    const footer = dialog.querySelector('[data-slot=dialog-footer] button')!;
    const corner = within(dialog).getByRole('button', { name: 'Close dialog' });
    const pressed: string[] = [];
    footer.addEventListener('click', () => pressed.push('footer'));
    corner.addEventListener('click', () => pressed.push('corner'));

    for (const [label, expected] of [['Close', 'footer'], ['Close dialog', 'corner']] as const) {
      if (button.hasAttribute('data-closed')) {
        await user.click(button);
        await settle();
      }
      pressed.length = 0;
      const result = await bridge.agent.act({ steps: [{ ref: label, action: 'press' }] });
      await settle();
      expect(result.error?.message ?? '').toBe('');
      expect(result.ok).toBe(true);
      expect(pressed).toEqual([expected]);
      expect(button.hasAttribute('data-closed')).toBe(true);
    }
  });

  it('keeps the profile form inside the lead dialog, and Cancel closes it', async () => {
    const { user, button, dialog } = await open(DialogLeadDemo, 'Open Dialog', 'Edit profile');
    const name = within(dialog).getByRole('textbox', { name: 'Name' }) as HTMLInputElement;
    expect(name.value).toBe('Pedro Duarte');
    expect(dialog.contains(name.form)).toBe(true);
    expect((within(dialog).getByRole('textbox', { name: 'Username' }) as HTMLInputElement).value).toBe('@peduarte');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await settle();
    expect(button.hasAttribute('data-closed')).toBe(true);
  });

  it('shows the share link read-only, and its own Close button closes the dialog', async () => {
    const { user, button, dialog } = await open(DialogCloseButtonDemo, 'Share', 'Share link');
    const link = within(dialog).getByRole('textbox', { name: 'Link' }) as HTMLInputElement;
    expect(link.value).toBe('https://ui.shadcn.com/docs/installation');
    expect(link.readOnly).toBe(true);
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await settle();
    expect(button.hasAttribute('data-closed')).toBe(true);
  });

  it.each([
    ['close button', DialogCloseButtonDemo, 'Share', 'Share link'],
    ['sticky footer', DialogStickyFooterDemo, 'Sticky Footer', 'Sticky Footer'],
  ] as const)('keeps the corner button of the %s dialog, named Close dialog, and it closes the dialog', async (_name, demo, trigger, title) => {
    const { user, button, dialog } = await open(demo, trigger, title);
    const corner = within(dialog).getByRole('button', { name: 'Close dialog' });
    expect(corner.querySelector('svg')).toBeTruthy();
    await user.click(corner);
    await settle();
    expect(button.hasAttribute('data-closed')).toBe(true);
  });

  it.each([
    ['sticky footer', DialogStickyFooterDemo, 'Sticky Footer'],
    ['scrollable content', DialogScrollableContentDemo, 'Scrollable Content'],
  ] as const)('scrolls the ten paragraphs of the %s dialog in a region of their own', async (_name, demo, title) => {
    const { dialog } = await open(demo, title, title);
    const region = dialog.querySelector('.overflow-y-auto')!;
    expect(region.classList).toContain('max-h-[50vh]');
    expect(region.querySelectorAll('p')).toHaveLength(10);
  });

  it('keeps the sticky footer outside the scrolling region', async () => {
    const { dialog } = await open(DialogStickyFooterDemo, 'Sticky Footer', 'Sticky Footer');
    const footer = dialog.querySelector('[data-slot=dialog-footer]')!;
    expect(dialog.querySelector('.overflow-y-auto')!.contains(footer)).toBe(false);
  });

  it('draws the RTL dialog right to left in Arabic', async () => {
    const { dialog } = await open(DialogRtlDemo, 'فتح الحوار', 'تعديل الملف الشخصي');
    expect(dialog.getAttribute('dir')).toBe('rtl');
    expect(dialog.getAttribute('data-lang')).toBe('ar');
    expect(within(dialog).getByRole('textbox', { name: 'الاسم' })).toBeTruthy();
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { fixture } = await render(DialogRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    expect(screen.getByRole('button', { name: 'פתח דיאלוג' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    const trigger = screen.getByRole('button', { name: 'Open Dialog' });
    await userEvent.setup().click(trigger);
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'Edit profile' });
    expect(dialog.getAttribute('dir')).toBe('ltr');
    expect(dialog.hasAttribute('data-lang')).toBe(false);
  });

  it('opens a dialog over the nested demo, and Escape closes one at a time', async () => {
    const { user, button, dialog } = await open(DialogNestedDemo, 'Account', 'Account');
    const inner = within(dialog).getByRole('button', { name: 'Change password' });
    await user.click(inner);
    await settle();
    const over = screen.getByRole('dialog', { name: 'Change password' });
    expect(dialog.hasAttribute('data-nested-open')).toBe(true);
    expect(dialog.style.getPropertyValue('--dialog-stack')).toBe('1');
    expect(over.contains(document.activeElement)).toBe(true);
    await user.keyboard('{Escape}');
    await settle();
    expect(dialog.hasAttribute('data-nested-open')).toBe(false);
    expect(document.activeElement).toBe(inner);
    expect(button.hasAttribute('data-open')).toBe(true);
    await user.keyboard('{Escape}');
    await settle();
    expect(document.activeElement).toBe(button);
  });

  it('goes through the steps of the morph demo with the keyboard, and starts over when it closed', async () => {
    const { user, view, button, dialog } = await open(DialogMorphDemo, 'Invite teammate', 'Invite a teammate');
    const next = async () => {
      await view.fixture.whenStable();
      await settle();
    };
    const email = within(dialog).getByRole('textbox', { name: 'Email' });
    expect(document.activeElement).toBe(email);
    await user.clear(email);
    await user.type(email, 'grace@example.com{Enter}');
    await next();
    expect(document.activeElement).toBe(within(dialog).getByRole('radio', { name: 'Editor' }));
    await user.keyboard('{ArrowDown}');
    await user.click(within(dialog).getByRole('button', { name: 'Continue' }));
    await next();
    expect(dialog.textContent).toContain('We send an invite to grace@example.com. They join as Admin.');
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.click(within(dialog).getByRole('button', { name: 'Back' }));
    await next();
    expect(document.activeElement).toBe(within(dialog).getByRole('radio', { name: 'Admin' }));
    await user.click(within(dialog).getByRole('button', { name: 'Continue' }));
    await next();
    await user.click(within(dialog).getByRole('button', { name: 'Send invite' }));
    await next();
    expect(button.hasAttribute('data-closed')).toBe(true);
    await user.click(button);
    await next();
    expect(within(dialog).getByRole('textbox', { name: 'Email' })).toBeTruthy();
  });
});
