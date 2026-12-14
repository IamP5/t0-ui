// The variant demos of the alert page, as a reader sees them: each alert by its role and title, with
// the variant, icon and action it draws, and each usable by an agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { AlertActionDemo } from './action-demo';
import { AlertBasicDemo } from './basic-demo';
import { AlertColorsDemo } from './colors-demo';
import { AlertDestructiveDemo } from './destructive-demo';
import { AlertDismissDemo } from './dismiss-demo';
import { AlertRtlDemo } from './rtl-demo';
import { AlertStatusDemo } from './status-demo';

interface Drawn {
  readonly title: string;
  readonly variant: 'default' | 'destructive';
  /** The lucide icon drawn first in the alert, or null for none. */
  readonly icon: string | null;
  /** The name of the button in the action, or null for no action. */
  readonly action: string | null;
}

const alert = (title: string, icon: string | null, variant: Drawn['variant'] = 'default', action: string | null = null): Drawn => ({
  title,
  variant,
  icon,
  action,
});

// Every alert of each demo, in the order the demo draws them.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, alerts: readonly Drawn[]])[] = [
  ['alert-basic', AlertBasicDemo, [alert('Account updated successfully', 'circle-check')]],
  ['alert-destructive', AlertDestructiveDemo, [alert('Payment failed', 'circle-exclamation-point', 'destructive')]],
  ['alert-action', AlertActionDemo, [alert('Dark mode is now available', null, 'default', 'Enable')]],
  ['alert-colors', AlertColorsDemo, [alert('Your subscription will expire in 3 days.', 'triangle-exclamation-point')]],
  [
    'alert-dismiss',
    AlertDismissDemo,
    [
      { ...alert('Your card expires this month', 'circle-exclamation-point', 'destructive'), action: '' },
      { ...alert('Your invoice is ready', 'info'), action: '' },
    ],
  ],
  ['alert-rtl', AlertRtlDemo, [alert('تم الدفع بنجاح', 'circle-check'), alert('ميزة جديدة متاحة', 'info')]],
];

const drawn = (element: HTMLElement): Drawn => {
  const first = element.firstElementChild;
  return {
    title: element.querySelector('[data-slot="alert-title"]')!.textContent!.trim(),
    // The alert sets no data-variant, so the variant is read from the text color it draws.
    variant: element.classList.contains('text-destructive') ? 'destructive' : 'default',
    icon: first?.tagName.toLowerCase() === 'svg' ? lucideName(first) : null,
    action: element.querySelector('[data-slot="alert-action"] button')?.textContent?.trim() ?? null,
  };
};

const lucideName = (svg: Element): string | null =>
  [...svg.classList].find((name) => name.startsWith('lucide-') && name !== 'lucide-icon')?.slice('lucide-'.length) ?? null;

describe('alert variant demos', () => {
  it.each(DEMOS)('%s draws its alerts with their title, variant, icon and action', async (_key, demo, alerts) => {
    const { container } = await render(demo);
    const found = [...container.querySelectorAll<HTMLElement>('[data-slot="alert"]')];
    expect(found.map(drawn)).toEqual(alerts);
    expect(within(container).getAllByRole('alert')).toHaveLength(alerts.length);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each([...DEMOS.map(([key, demo]) => [key, demo] as const), ['alert-status', AlertStatusDemo] as const])('%s is agent-ready', async (key, demo) => {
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

  it('gives the action demo an Enable button an agent can press, in the top corner of the alert', async () => {
    const { container } = await render(AlertActionDemo);
    const button = within(container).getByRole('button', { name: 'Enable' });
    expect(button.getAttribute('data-size')).toBe('xs');
    expect(button.getAttribute('data-variant')).toBe('default');
    expect(container.querySelector('[data-slot="alert"]')!.lastElementChild!.getAttribute('data-slot')).toBe('alert-action');
  });

  it('keeps the amber classes of the colors demo on the alert', async () => {
    const { container } = await render(AlertColorsDemo);
    const element = container.querySelector('[data-slot="alert"]')!;
    for (const name of ['border-amber-200', 'bg-amber-50', 'text-amber-900', 'dark:bg-amber-950']) expect(element.classList).toContain(name);
    expect(element.classList).not.toContain('bg-card');
  });

  // jsdom draws no frame of a fold. verification/motion/alert.test.ts holds the fold and where focus goes.
  it('dismisses the alert whose button is pressed, and shows both again', async () => {
    const user = userEvent.setup();
    const { container } = await render(AlertDismissDemo);
    const titles = () => [...container.querySelectorAll('[data-slot="alert-title"]')].map((title) => title.textContent!.trim());
    await user.click(screen.getByRole('button', { name: 'Dismiss: Your card expires this month' }));
    await vi.waitFor(() => expect(titles()).toEqual(['Your invoice is ready']));
    await user.click(screen.getByRole('button', { name: 'Show the alerts again' }));
    expect(titles()).toEqual(['Your card expires this month', 'Your invoice is ready']);
  });

  it('shows one status at a time, as a status and not as an alert', async () => {
    const user = userEvent.setup();
    const { container } = await render(AlertStatusDemo);
    const status = within(container).getByRole('status');
    const shown = () => ({
      icons: [...status.querySelectorAll(':scope > svg:not([data-ending-style])')].map(lucideName),
      texts: [...status.querySelectorAll('.motion-swap > :not([inert])')].map((text) => text.textContent),
      destructive: status.classList.contains('text-destructive'),
    });
    const checking = { icons: ['clock'], texts: ['Checking your domain', 'This can take a few minutes.'], destructive: false };
    expect(shown()).toEqual(checking);
    const next = screen.getByRole('button', { name: 'Next status' });
    await user.click(next);
    expect(shown()).toEqual({
      icons: ['triangle-exclamation-point'],
      texts: ['We found no DNS record', 'Add the record at your provider, then try again.'],
      destructive: true,
    });
    await user.click(next);
    expect(shown().icons).toEqual(['circle-check']);
    await user.click(next);
    expect(shown()).toEqual(checking);
  });

  it('draws the RTL demo right to left in Arabic with no frame around it', async () => {
    const { container } = await render(AlertRtlDemo);
    expect(container.querySelector('div')!.getAttribute('dir')).toBe('rtl');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(AlertRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('div')!;
    const titles = () => [...container.querySelectorAll('[data-slot="alert-title"]')].map((title) => title.textContent!.trim());
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(titles()).toEqual(['התשלום בוצע בהצלחה', 'תכונה חדשה זמינה']);

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(titles()).toEqual(['Payment successful', 'New feature available']);
  });
});
