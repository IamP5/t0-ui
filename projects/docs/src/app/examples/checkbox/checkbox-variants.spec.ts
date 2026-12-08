// The variant demos of the checkbox page, as a reader sees them: each checkbox with its name and state,
// the behaviour each demo shows, and each demo usable by an agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { CheckboxBasicDemo } from './basic-demo';
import { CheckboxDescriptionDemo } from './description-demo';
import { CheckboxDisabledDemo } from './disabled-demo';
import { CheckboxGroupDemo } from './group-demo';
import { CheckboxInvalidDemo } from './invalid-demo';
import { CheckboxLeadDemo } from './lead-demo';
import { CheckboxRtlDemo } from './rtl-demo';
import { CheckboxTableDemo } from './table-demo';

interface Drawn {
  readonly name: string | RegExp;
  readonly checked: string | null;
}

// Every checkbox of each demo in document order, with its accessible name and aria-checked.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, boxes: readonly Drawn[]])[] = [
  [
    'checkbox-lead',
    CheckboxLeadDemo,
    [
      { name: 'Accept terms and conditions, without description', checked: 'false' },
      { name: 'Accept terms and conditions, with description', checked: 'true' },
      { name: 'Enable notifications', checked: 'false' },
      { name: /^Enable notifications/, checked: 'false' },
    ],
  ],
  ['checkbox-invalid', CheckboxInvalidDemo, [{ name: 'Accept terms and conditions', checked: 'false' }]],
  ['checkbox-basic', CheckboxBasicDemo, [{ name: 'Accept terms and conditions', checked: 'false' }]],
  ['checkbox-description', CheckboxDescriptionDemo, [{ name: 'Accept terms and conditions', checked: 'true' }]],
  ['checkbox-disabled', CheckboxDisabledDemo, [{ name: 'Enable notifications', checked: 'false' }]],
  [
    'checkbox-group',
    CheckboxGroupDemo,
    [
      { name: 'Hard disks', checked: 'true' },
      { name: 'External disks', checked: 'true' },
      { name: 'CDs, DVDs, and iPods', checked: 'false' },
      { name: 'Connected servers', checked: 'false' },
    ],
  ],
  [
    'checkbox-table',
    CheckboxTableDemo,
    [
      { name: 'Select all rows', checked: 'false' },
      { name: 'Select Sarah Chen', checked: 'true' },
      { name: 'Select Marcus Rodriguez', checked: 'false' },
      { name: 'Select Priya Patel', checked: 'false' },
      { name: 'Select David Kim', checked: 'false' },
    ],
  ],
  [
    'checkbox-rtl',
    CheckboxRtlDemo,
    [
      { name: 'قبول الشروط والأحكام، بدون وصف', checked: 'false' },
      { name: 'قبول الشروط والأحكام، مع وصف', checked: 'true' },
      { name: 'تفعيل الإشعارات', checked: 'false' },
      { name: /^تفعيل الإشعارات/, checked: 'false' },
    ],
  ],
];

describe('checkbox variant demos', () => {
  it.each(DEMOS)('%s draws its checkboxes with their names and states', async (_key, demo, boxes) => {
    await render(demo);
    const all = screen.getAllByRole('checkbox');
    expect(all).toHaveLength(boxes.length);
    for (const [i, box] of all.entries()) {
      expect(screen.getAllByRole('checkbox', { name: boxes[i].name }), `checkbox ${i}`).toContain(box);
      expect(box.getAttribute('aria-checked'), `checkbox ${i}`).toBe(boxes[i].checked);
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
      expect(result.entries > 0).toBe(true);
    } finally {
      fixture.destroy();
    }
  });

  it('toggles the basic checkbox from a click on its label', async () => {
    await render(CheckboxBasicDemo);
    const box = screen.getByRole('checkbox', { name: 'Accept terms and conditions' });
    await userEvent.click(screen.getByText('Accept terms and conditions'));
    expect(box.getAttribute('aria-checked')).toBe('true');
    await userEvent.click(box);
    expect(box.getAttribute('aria-checked')).toBe('false');
  });

  it('toggles the choice card of the lead demo from a click anywhere on the card', async () => {
    await render(CheckboxLeadDemo);
    const box = screen.getByRole('checkbox', { name: /^Enable notifications You can/ });
    await userEvent.click(screen.getByText('You can enable or disable notifications at any time.'));
    expect(box.getAttribute('aria-checked')).toBe('true');
  });

  it('marks the invalid checkbox and its field invalid', async () => {
    const { container } = await render(CheckboxInvalidDemo);
    const box = screen.getByRole('checkbox');
    expect(box.getAttribute('aria-invalid')).toBe('true');
    expect(container.querySelector('[t0Field]')!.hasAttribute('data-invalid')).toBe(true);
  });

  it('keeps the disabled checkbox unchecked and marks its field disabled', async () => {
    const { container } = await render(CheckboxDisabledDemo);
    const box = screen.getByRole('checkbox');
    expect(box.hasAttribute('data-disabled')).toBe(true);
    expect(container.querySelector('[t0Field]')!.hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(box);
    expect(box.getAttribute('aria-checked')).toBe('false');
  });

  it('checks every row from the header and clears them again, and follows the rows', async () => {
    const { container } = await render(CheckboxTableDemo);
    const all = screen.getByRole('checkbox', { name: 'Select all rows' });
    const rows = () => [...container.querySelectorAll('tbody tr')].map((row) => row.getAttribute('data-state'));
    expect(rows()).toEqual(['selected', null, null, null]);

    await userEvent.click(all);
    expect(rows()).toEqual(['selected', 'selected', 'selected', 'selected']);
    expect(all.getAttribute('aria-checked')).toBe('true');

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Priya Patel' }));
    expect(rows()).toEqual(['selected', 'selected', null, 'selected']);
    expect(all.getAttribute('aria-checked')).toBe('false');

    await userEvent.click(all);
    expect(rows()).toEqual(['selected', 'selected', 'selected', 'selected']);
    await userEvent.click(all);
    expect(rows()).toEqual([null, null, null, null]);
  });

  it('toggles a group item from its label', async () => {
    await render(CheckboxGroupDemo);
    const box = screen.getByRole('checkbox', { name: 'Connected servers' });
    await userEvent.click(screen.getByText('Connected servers'));
    expect(box.getAttribute('aria-checked')).toBe('true');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(CheckboxRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const group = container.querySelector('[t0FieldGroup]')!;
    expect(group.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('checkbox', { name: 'קבל תנאים והגבלות, עם תיאור' }).getAttribute('aria-checked')).toBe('true');

    preview.language.set('en');
    fixture.detectChanges();
    expect(group.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('checkbox', { name: 'Accept terms and conditions, with description' }).getAttribute('aria-checked')).toBe('true');
  });
});
