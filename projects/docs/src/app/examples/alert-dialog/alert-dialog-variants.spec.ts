// The variant demos of the alert dialog page, as a reader uses them: each trigger opens its alert dialog,
// named by its title, with focus on the first answer; Escape closes it and gives focus back to the trigger,
// each answer closes it, and each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { AlertDialogBasicDemo } from './basic-demo';
import { AlertDialogDestructiveDemo } from './destructive-demo';
import { AlertDialogHoldDemo } from './hold-demo';
import { AlertDialogMediaDemo } from './media-demo';
import { AlertDialogRtlDemo } from './rtl-demo';
import { AlertDialogSmallDemo } from './small-demo';
import { AlertDialogSmallMediaDemo } from './small-media-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// Each demo, its trigger, the title of the dialog it opens, its two answers, its size and whether it has media.
const DEMOS: readonly (readonly [
  key: string,
  demo: Type<unknown>,
  trigger: string,
  title: string,
  answers: readonly [cancel: string, confirm: string],
  size: 'default' | 'sm',
  media: boolean,
])[] = [
  ['alert-dialog-basic', AlertDialogBasicDemo, 'Show Dialog', 'Are you absolutely sure?', ['Cancel', 'Continue'], 'default', false],
  ['alert-dialog-small', AlertDialogSmallDemo, 'Show Dialog', 'Allow accessory to connect?', ["Don't allow", 'Allow'], 'sm', false],
  ['alert-dialog-media', AlertDialogMediaDemo, 'Share Project', 'Share this project?', ['Cancel', 'Share'], 'default', true],
  [
    'alert-dialog-small-media',
    AlertDialogSmallMediaDemo,
    'Show Dialog',
    'Allow accessory to connect?',
    ["Don't allow", 'Allow'],
    'sm',
    true,
  ],
  ['alert-dialog-destructive', AlertDialogDestructiveDemo, 'Delete Chat', 'Delete chat?', ['Cancel', 'Delete forever'], 'sm', true],
  ['alert-dialog-rtl', AlertDialogRtlDemo, 'إظهار الحوار (افتراضي)', 'هل أنت متأكد تمامًا؟', ['إلغاء', 'متابعة'], 'default', false],
];

async function open(user: ReturnType<typeof userEvent.setup>, name: string): Promise<HTMLElement> {
  const trigger = screen.getByRole('button', { name });
  await user.click(trigger);
  await settle();
  return trigger;
}

describe('alert dialog variant demos', () => {
  it.each(DEMOS)('%s opens from its trigger and closes on Escape', async (_key, demo, name, title, [cancel], size, media) => {
    const user = userEvent.setup();
    await render(demo);
    const trigger = await open(user, name);
    const dialog = screen.getByRole('alertdialog', { name: title });
    expect(dialog.getAttribute('data-size')).toBe(size);
    expect(dialog.querySelector('[data-slot=alert-dialog-media]') !== null).toBe(media);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: cancel }));
    await user.keyboard('{Escape}');
    await settle();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it.each(DEMOS)('%s closes from either answer', async (_key, demo, name, _title, answers) => {
    const user = userEvent.setup();
    await render(demo);
    for (const answer of answers) {
      await open(user, name);
      await user.click(screen.getByRole('button', { name: answer }));
      await settle();
      expect(screen.queryByRole('alertdialog')).toBeNull();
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
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('draws the destructive answer as a destructive button with its visible word', async () => {
    const user = userEvent.setup();
    await render(AlertDialogDestructiveDemo);
    await open(user, 'Delete Chat');
    const answer = screen.getByRole('button', { name: 'Delete forever' });
    expect(answer.textContent!.trim()).toBe('Delete');
    expect(answer.getAttribute('data-variant')).toBe('destructive');
  });

  it('deletes from the hold demo with short presses alone, and gives focus back to the trigger', async () => {
    const user = userEvent.setup();
    const { container } = await render(AlertDialogHoldDemo);
    const trigger = await open(user, 'Delete Workspace');
    const dialog = screen.getByRole('alertdialog', { name: 'Delete this workspace?' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep it' }));
    await user.click(screen.getByRole('button', { name: 'Hold to delete' }));
    await settle();
    expect(screen.queryByRole('alertdialog')).toBe(dialog);
    await user.keyboard('{Escape}');
    await settle();
    expect(screen.queryByRole('alertdialog')).toBe(dialog);
    expect(container.textContent).not.toContain('The workspace is deleted.');
    await user.click(screen.getByRole('button', { name: 'Hold to delete' }));
    await settle();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Delete now' }));
    await user.keyboard('{Enter}');
    await settle();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(container.textContent).toContain('The workspace is deleted.');
    expect(document.activeElement).toBe(trigger);
  });

  it.each([false, true])('%s: the hold demo is agent-ready, closed and open', async (shows) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(AlertDialogHoldDemo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      if (shows) fixture.nativeElement.querySelector('button').click();
      await settle();
      await fixture.whenStable();
      const result = await checkAgentReady(bridge, fixture, 'alert-dialog-hold');
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('draws the RTL demo right to left in Arabic, both dialogs included', async () => {
    const user = userEvent.setup();
    const { container } = await render(AlertDialogRtlDemo);
    expect(container.querySelector('.flex')!.getAttribute('dir')).toBe('rtl');
    await open(user, 'إظهار الحوار (صغير)');
    const dialog = screen.getByRole('alertdialog', { name: 'السماح للملحق بالاتصال؟' });
    expect(dialog.getAttribute('dir')).toBe('rtl');
    expect(dialog.getAttribute('data-lang')).toBe('ar');
    expect(dialog.getAttribute('data-size')).toBe('sm');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(AlertDialogRtlDemo, {
      providers: [{ provide: PreviewLanguage, useValue: preview }],
    });
    const root = container.querySelector('.flex')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('button', { name: 'הצג דיאלוג (רגיל)' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('button', { name: 'Show Dialog (sm)' })).toBeTruthy();
  });
});
