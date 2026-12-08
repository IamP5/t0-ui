// The variant demos of the accordion page, as a reader sees them: each trigger by name with the item
// it opens, the open item of each at first, what clicking a trigger does, and each demo usable by an
// agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { AccordionBasicDemo } from './basic-demo';
import { AccordionBordersDemo } from './borders-demo';
import { AccordionCardDemo } from './card-demo';
import { AccordionDisabledDemo } from './disabled-demo';
import { AccordionMultipleDemo } from './multiple-demo';
import { AccordionRtlDemo } from './rtl-demo';

interface Trigger {
  readonly name: string;
  readonly open: boolean;
  readonly disabled?: boolean;
}

const open = (name: string): Trigger => ({ name, open: true });
const shut = (name: string, disabled = false): Trigger => ({ name, open: false, disabled });

// Every trigger of each demo, in page order, with whether its item is open at first.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, triggers: readonly Trigger[]])[] = [
  [
    'accordion-basic',
    AccordionBasicDemo,
    [open('How do I reset my password?'), shut('Can I change my subscription plan?'), shut('What payment methods do you accept?')],
  ],
  ['accordion-multiple', AccordionMultipleDemo, [open('Notification Settings'), shut('Privacy & Security'), shut('Billing & Subscription')]],
  [
    'accordion-disabled',
    AccordionDisabledDemo,
    [shut('Can I access my account history?'), shut('Premium feature information', true), shut('How do I update my email address?')],
  ],
  ['accordion-borders', AccordionBordersDemo, [open('How does billing work?'), shut('Is my data secure?'), shut('What integrations do you support?')]],
  [
    'accordion-card',
    AccordionCardDemo,
    [open('What subscription plans do you offer?'), shut('How does billing work?'), shut('How do I cancel my subscription?')],
  ],
  [
    'accordion-rtl',
    AccordionRtlDemo,
    [open('كيف يمكنني إعادة تعيين كلمة المرور؟'), shut('هل يمكنني تغيير خطة الاشتراك الخاصة بي؟'), shut('ما هي طرق الدفع التي تقبلونها؟')],
  ],
];

const drawn = (trigger: HTMLElement): Trigger => ({
  name: trigger.textContent!.trim(),
  open: trigger.getAttribute('aria-expanded') === 'true',
  disabled: trigger.getAttribute('aria-disabled') === 'true',
});

const expanded = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-expanded');

describe('accordion variant demos', () => {
  it.each(DEMOS)('%s draws its triggers, each in a heading, with the first item open as upstream does', async (_key, demo, triggers) => {
    const { container } = await render(demo);
    const found = [...container.querySelectorAll<HTMLElement>('button')];
    expect(found.map(drawn)).toEqual(triggers.map((trigger) => ({ disabled: false, ...trigger })));
    for (const trigger of triggers) {
      expect(screen.getByRole('heading', { level: 3, name: trigger.name })).toBeTruthy();
    }
  });

  it('opens one item at a time in the basic demo, and closes the open one again', async () => {
    const user = userEvent.setup();
    await render(AccordionBasicDemo);
    await user.click(screen.getByRole('button', { name: 'Can I change my subscription plan?' }));
    expect(expanded('Can I change my subscription plan?')).toBe('true');
    expect(expanded('How do I reset my password?')).toBe('false');
    expect(screen.getByRole('region', { name: 'Can I change my subscription plan?' }).textContent).toContain('upgrade or downgrade');

    await user.click(screen.getByRole('button', { name: 'Can I change my subscription plan?' }));
    expect(expanded('Can I change my subscription plan?')).toBe('false');
  });

  it('keeps several items open in the multiple demo', async () => {
    const user = userEvent.setup();
    await render(AccordionMultipleDemo);
    await user.click(screen.getByRole('button', { name: 'Privacy & Security' }));
    await user.click(screen.getByRole('button', { name: 'Billing & Subscription' }));
    expect(['Notification Settings', 'Privacy & Security', 'Billing & Subscription'].map(expanded)).toEqual(['true', 'true', 'true']);
  });

  it('leaves the disabled item of the disabled demo closed when clicked, and opens the others', async () => {
    const user = userEvent.setup();
    await render(AccordionDisabledDemo);
    await user.click(screen.getByRole('button', { name: 'Premium feature information' }));
    expect(expanded('Premium feature information')).toBe('false');
    await user.click(screen.getByRole('button', { name: 'How do I update my email address?' }));
    expect(expanded('How do I update my email address?')).toBe('true');
  });

  it('draws the borders demo with a border around the accordion and between its items', async () => {
    const { container } = await render(AccordionBordersDemo);
    const root = container.querySelector('[t0Accordion]')!;
    expect(root.classList).toContain('border');
    expect(root.classList).toContain('rounded-lg');
    const items = [...container.querySelectorAll('[t0AccordionItem]')];
    expect(items.map((item) => item.classList.contains('last:border-b-0') && item.classList.contains('px-4'))).toEqual([true, true, true]);
  });

  it('draws the card demo inside a card with its title and description', async () => {
    const { container } = await render(AccordionCardDemo);
    const card = container.querySelector('[t0Card]')!;
    expect(card.textContent).toContain('Subscription & Billing');
    expect(card.textContent).toContain('Common questions about your account');
    expect(card.querySelector('[t0Accordion]')).not.toBeNull();
  });

  it('draws the RTL demo right to left in Arabic when no frame is around it', async () => {
    const { container } = await render(AccordionRtlDemo);
    expect(container.querySelector('[t0Accordion]')!.getAttribute('dir')).toBe('rtl');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(AccordionRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('[t0Accordion]')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('button', { name: 'איך אני מאפס את הסיסמה שלי?' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(root.getAttribute('aria-label')).toBe('Account questions');
    expect(expanded('How do I reset my password?')).toBe('true');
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
});
