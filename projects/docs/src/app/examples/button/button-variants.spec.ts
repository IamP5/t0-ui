// The variant demos of the button page, as a reader sees them: each control by role and name, with
// the variant and size it draws, and each usable by an agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { scaled } from '../../../../../registry/testing/timeouts';
import { ButtonDefaultDemo } from './default-demo';
import { ButtonDestructiveDemo } from './destructive-demo';
import { ButtonGhostDemo } from './ghost-demo';
import { ButtonIconDemo } from './icon-demo';
import { ButtonLinkDemo } from './link-demo';
import { ButtonOutlineDemo } from './outline-demo';
import { ButtonPendingDemo } from './pending-demo';
import { ButtonRenderDemo } from './render-demo';
import { ButtonRoundedDemo } from './rounded-demo';
import { PreviewLanguage } from '../../docs/preview/language';
import { ButtonRtlDemo } from './rtl-demo';
import { ButtonSecondaryDemo } from './secondary-demo';
import { ButtonSizeDemo } from './size-demo';
import { ButtonSpinnerDemo } from './spinner-demo';
import { ButtonWithIconDemo } from './with-icon-demo';

interface Control {
  readonly role: 'button' | 'link';
  readonly name: string;
  readonly variant: string;
  readonly size: string;
  readonly disabled?: boolean;
}

const button = (name: string, variant: string, size = 'default', disabled = false): Control => ({ role: 'button', name, variant, size, disabled });

// Every control of each demo, in the order the demo draws them.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, controls: readonly Control[]])[] = [
  [
    'button-size',
    ButtonSizeDemo,
    [
      button('Extra Small', 'outline', 'xs'),
      button('Submit XS', 'outline', 'icon-xs'),
      button('Small size', 'outline', 'sm'),
      button('Submit SM', 'outline', 'icon-sm'),
      button('Default', 'outline'),
      button('Submit MD', 'outline', 'icon'),
      button('Large', 'outline', 'lg'),
      button('Submit LG', 'outline', 'icon-lg'),
    ],
  ],
  ['button-default', ButtonDefaultDemo, [button('Button', 'default')]],
  ['button-outline', ButtonOutlineDemo, [button('Outline', 'outline')]],
  ['button-secondary', ButtonSecondaryDemo, [button('Secondary', 'secondary')]],
  ['button-ghost', ButtonGhostDemo, [button('Ghost', 'ghost')]],
  ['button-destructive', ButtonDestructiveDemo, [button('Destructive', 'destructive')]],
  ['button-link', ButtonLinkDemo, [button('Link', 'link')]],
  ['button-icon', ButtonIconDemo, [button('Upgrade', 'outline', 'icon')]],
  ['button-with-icon', ButtonWithIconDemo, [button('New Branch', 'outline'), button('Fork', 'outline')]],
  ['button-rounded', ButtonRoundedDemo, [button('Get Started', 'default'), button('Submit', 'outline', 'icon')]],
  [
    'button-spinner',
    ButtonSpinnerDemo,
    [button('Loading Generating', 'outline', 'default', true), button('Downloading Loading', 'secondary', 'default', true)],
  ],
  ['button-render', ButtonRenderDemo, [{ role: 'link', name: 'Login', variant: 'secondary', size: 'sm' }]],
  [
    'button-rtl',
    ButtonRtlDemo,
    [
      button('زر', 'outline'),
      button('حذف', 'destructive'),
      button('إرسال', 'outline'),
      button('Add', 'outline', 'icon'),
      button('Loading جاري التحميل', 'secondary', 'default', true),
    ],
  ],
];

const drawn = (control: HTMLElement): Control => ({
  role: control.tagName === 'A' ? 'link' : 'button',
  name: control.getAttribute('aria-label') ?? accessibleText(control),
  variant: control.getAttribute('data-variant')!,
  size: control.getAttribute('data-size')!,
  disabled: control.hasAttribute('disabled'),
});

// The text a reader hears for a control: its text, with each named child, such as a spinner, read by its label.
function accessibleText(element: Element): string {
  const parts: string[] = [];
  for (const node of element.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) parts.push(node.textContent ?? '');
    else if (node instanceof Element && node.getAttribute('aria-hidden') !== 'true') {
      parts.push(node.getAttribute('aria-label') ?? accessibleText(node));
    }
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

describe('button variant demos', () => {
  it.each(DEMOS)('%s draws its controls with their variant and size', async (_key, demo, controls) => {
    const { container } = await render(demo);
    const found = [...container.querySelectorAll<HTMLElement>('button, a')];
    expect(found.map(drawn)).toEqual(controls.map((control) => ({ disabled: false, ...control })));
    for (const control of controls) {
      expect(screen.getByRole(control.role, { name: control.name })).toBeTruthy();
    }
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each([...DEMOS.map(([key, demo]) => [key, demo] as const), ['button-pending', ButtonPendingDemo] as const])('%s is agent-ready', async (key, demo) => {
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

  // jsdom reads no stylesheet, so what a swap shows is checked in verification/motion/button.test.ts.
  it('keeps each button of the pending demo busy while its request runs, with both of its states in one swap', async () => {
    const { container } = await render(ButtonPendingDemo);
    const [save, download] = container.querySelectorAll('button');
    for (const pressed of [save, download]) {
      const swap = pressed.querySelector('.motion-swap')!;
      expect([...swap.children].map((child) => child.getAttribute('data-show'))).toEqual(['idle', 'pending']);
      pressed.click();
      await waitFor(() => expect(pressed.hasAttribute('data-pending')).toBe(true));
      expect(pressed.getAttribute('aria-busy')).toBe('true');
      expect(pressed.disabled).toBe(false);
    }
    expect(accessibleText(download)).toBe('Download');
    await waitFor(() => expect([save, download].some((pressed) => pressed.hasAttribute('data-pending'))).toBe(false), { timeout: scaled(3000) });
  });

  it('draws the link demo as a real link to its href', async () => {
    await render(ButtonRenderDemo);
    expect(screen.getByRole('link', { name: 'Login' }).getAttribute('href')).toBe('#');
  });

  it('draws the spinners of the spinner demo before and after their text, as upstream does', async () => {
    const { container } = await render(ButtonSpinnerDemo);
    const [generating, downloading] = container.querySelectorAll('button');
    expect(generating.firstElementChild?.getAttribute('data-slot')).toBe('spinner');
    expect(downloading.lastElementChild?.getAttribute('data-slot')).toBe('spinner');
  });

  it('draws the RTL demo right to left in Arabic with no frame around it', async () => {
    const { container } = await render(ButtonRtlDemo);
    expect(container.querySelector('div')!.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('button', { name: 'إرسال' })).toBeTruthy();
    expect(container.querySelector('svg.rtl\\:rotate-180[data-icon="inline-end"]')).not.toBeNull();
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(ButtonRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const row = container.querySelector('div')!;
    expect(row.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('button', { name: 'שלח' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(row.getAttribute('dir')).toBe('ltr');
    expect([...container.querySelectorAll('button')].map((element) => accessibleText(element))).toEqual([
      'Button',
      'Delete',
      'Submit',
      '',
      'Loading Loading',
    ]);
  });
});
