// The variant demos of the field page, as a reader uses them: each control named by its label and
// described by its description, the behaviour each demo shows, and each demo usable by an agent
// through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { FieldCheckboxDemo } from './checkbox-demo';
import { FieldChoiceCardDemo } from './choice-card-demo';
import { FieldFieldsetDemo } from './fieldset-demo';
import { FieldGroupDemo } from './group-demo';
import { FieldInputDemo } from './input-demo';
import { FieldRadioDemo } from './radio-demo';
import { FieldResponsiveDemo } from './responsive-demo';
import { FieldRtlDemo } from './rtl-demo';
import { FieldSelectDemo } from './select-demo';
import { FieldShakeDemo } from './shake-demo';
import { FieldSliderDemo } from './slider-demo';
import { FieldSwitchDemo } from './switch-demo';
import { FieldTextareaDemo } from './textarea-demo';

// jsdom has no top layer, so an open list stays `display: none` and out of the accessibility tree.
document.head.append(
  Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }),
);

type Role = 'textbox' | 'combobox' | 'slider' | 'checkbox' | 'radio' | 'switch';
const ROLES: readonly Role[] = ['textbox', 'combobox', 'slider', 'checkbox', 'radio', 'switch'];

// Each demo with the role and accessible name of every control in it.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, controls: readonly (readonly [Role, string | RegExp])[]])[] = [
  ['field-input', FieldInputDemo, [['textbox', 'Username']]],
  ['field-textarea', FieldTextareaDemo, [['textbox', 'Feedback']]],
  ['field-select', FieldSelectDemo, [['combobox', 'Department']]],
  ['field-slider', FieldSliderDemo, [['slider', 'Minimum price'], ['slider', 'Maximum price']]],
  ['field-fieldset', FieldFieldsetDemo, [['textbox', 'Street Address'], ['textbox', 'City'], ['textbox', 'Postal Code']]],
  [
    'field-checkbox',
    FieldCheckboxDemo,
    [
      ['checkbox', 'Hard disks'],
      ['checkbox', 'External disks'],
      ['checkbox', 'CDs, DVDs, and iPods'],
      ['checkbox', 'Connected servers'],
      ['checkbox', 'Sync Desktop & Documents folders'],
    ],
  ],
  [
    'field-radio',
    FieldRadioDemo,
    [['radio', 'Monthly ($9.99/month)'], ['radio', 'Yearly ($99.99/year)'], ['radio', 'Lifetime ($299.99)']],
  ],
  ['field-switch', FieldSwitchDemo, [['switch', 'Multi-factor authentication']]],
  ['field-choice-card', FieldChoiceCardDemo, [['radio', /^Kubernetes/], ['radio', /^Virtual Machine/]]],
  [
    'field-group',
    FieldGroupDemo,
    [
      ['checkbox', 'Push notifications, responses'],
      ['checkbox', 'Push notifications, tasks'],
      ['checkbox', 'Email notifications, tasks'],
    ],
  ],
  ['field-shake', FieldShakeDemo, [['textbox', 'Workspace name']]],
  ['field-responsive', FieldResponsiveDemo, [['textbox', /^Name/]]],
  [
    'field-rtl',
    FieldRtlDemo,
    [
      ['textbox', 'الاسم على البطاقة'],
      ['textbox', 'رقم البطاقة'],
      ['combobox', 'الشهر'],
      ['combobox', 'السنة'],
      ['textbox', 'CVV'],
      ['checkbox', 'نفس عنوان الشحن'],
      ['textbox', 'تعليقات'],
    ],
  ],
];

describe('field variant demos', () => {
  it.each(DEMOS)('%s names each control after its label', async (_key, demo, controls) => {
    await render(demo);
    const all = ROLES.flatMap((role) => screen.queryAllByRole(role));
    expect(all).toHaveLength(controls.length);
    for (const [role, name] of controls) expect(screen.getAllByRole(role, { name })).toHaveLength(1);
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

  it('describes the username with its description, and focuses it from its label', async () => {
    const user = userEvent.setup();
    await render(FieldInputDemo);
    const username = screen.getByRole('textbox', { name: 'Username' });
    expect(username.getAttribute('aria-describedby')).toBeTruthy();
    expect(screen.getByRole('textbox', { description: 'Choose a unique username for your account.' })).toBe(username);
    await user.click(screen.getByText('Username'));
    expect(document.activeElement).toBe(username);
    expect(screen.getByLabelText('Password').getAttribute('type')).toBe('password');
  });

  it('opens the department list and shows the chosen department in the trigger', async () => {
    const user = userEvent.setup();
    await render(FieldSelectDemo);
    const trigger = screen.getByRole('combobox', { name: 'Department' });
    expect(trigger.textContent).toContain('Choose department');
    await user.click(trigger);
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await user.click(screen.getByRole('option', { name: 'Engineering' }));
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.textContent).toContain('Engineering');
  });

  it('moves a price thumb by its step of 10 and writes the range in the description', async () => {
    const user = userEvent.setup();
    const { container } = await render(FieldSliderDemo);
    expect(screen.getByRole('group', { name: 'Price Range' })).toBeTruthy();
    const low = screen.getByRole<HTMLInputElement>('slider', { name: 'Minimum price' });
    low.focus();
    await user.keyboard('{ArrowRight}');
    expect(low.value).toBe('210');
    expect(container.querySelector('[t0FieldDescription]')!.textContent!.replace(/\s+/g, ' ')).toContain('($210 - 800)');
  });

  it('toggles a desktop item from its label, and starts with the sync folder checked', async () => {
    const user = userEvent.setup();
    await render(FieldCheckboxDemo);
    const box = screen.getByRole('checkbox', { name: 'External disks' });
    await user.click(screen.getByText('External disks'));
    expect(box.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('checkbox', { name: 'Sync Desktop & Documents folders' }).getAttribute('aria-checked')).toBe(
      'true',
    );
  });

  it('selects a plan from its label', async () => {
    const user = userEvent.setup();
    await render(FieldRadioDemo);
    expect(screen.getByRole('radio', { name: 'Monthly ($9.99/month)' }).getAttribute('aria-checked')).toBe('true');
    await user.click(screen.getByText('Yearly ($99.99/year)'));
    expect(screen.getByRole('radio', { name: 'Yearly ($99.99/year)' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Monthly ($9.99/month)' }).getAttribute('aria-checked')).toBe('false');
  });

  it('turns multi-factor authentication on from its label', async () => {
    const user = userEvent.setup();
    await render(FieldSwitchDemo);
    const toggle = screen.getByRole('switch', { name: 'Multi-factor authentication' });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    await user.click(screen.getByText('Multi-factor authentication'));
    expect(toggle.getAttribute('aria-checked')).toBe('true');
  });

  it('selects a compute environment from a click anywhere on its card', async () => {
    const user = userEvent.setup();
    await render(FieldChoiceCardDemo);
    expect(screen.getByRole('radio', { name: /^Kubernetes/ }).getAttribute('aria-checked')).toBe('true');
    await user.click(screen.getByText('Access a cluster to run GPU workloads.'));
    expect(screen.getByRole('radio', { name: /^Virtual Machine/ }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: /^Kubernetes/ }).getAttribute('aria-checked')).toBe('false');
  });

  it('keeps the disabled response notification checked, and toggles a task notification', async () => {
    const user = userEvent.setup();
    await render(FieldGroupDemo);
    const locked = screen.getByRole('checkbox', { name: 'Push notifications, responses' });
    await user.click(locked);
    expect(locked.getAttribute('aria-checked')).toBe('true');
    const email = screen.getByRole('checkbox', { name: 'Email notifications, tasks' });
    await user.click(email);
    expect(email.getAttribute('aria-checked')).toBe('true');
  });

  it('refuses the taken name on Enter, shakes for each refusal, and clears the error on the next edit', async () => {
    const user = userEvent.setup();
    const { container } = await render(FieldShakeDemo);
    const field = container.querySelector('[t0Field]')!;
    const name = screen.getByRole('textbox', { name: 'Workspace name' });
    expect(field.hasAttribute('data-shake')).toBe(false);
    await user.type(name, '{Enter}');
    expect(name.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('That name is taken. Try another.').hidden).toBe(false);
    expect(field.hasAttribute('data-shake')).toBe(true);
    await user.type(name, '2');
    expect(name.getAttribute('aria-invalid')).toBe(null);
    expect(screen.getByText('That name is taken. Try another.').hidden).toBe(true);
  });

  it('lays the responsive fields out as responsive fields in a field group container', async () => {
    const { container } = await render(FieldResponsiveDemo);
    const fields = [...container.querySelectorAll('[t0Field]')];
    expect(fields.map((field) => field.getAttribute('data-orientation'))).toEqual(['responsive', 'responsive']);
    expect(container.querySelector('[t0FieldGroup]')!.classList).toContain('@container/field-group');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(FieldRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('[dir]')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('textbox', { name: 'שם על הכרטיס' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('textbox', { name: 'Name on Card' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Same as shipping address' }).getAttribute('aria-checked')).toBe('true');
  });
});
