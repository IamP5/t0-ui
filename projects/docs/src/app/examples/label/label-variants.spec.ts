// The demos of the label page, as a reader sees them: each label names its control, a press on the label
// toggles that control, and each demo is usable by an agent through ui-sdk's bridge (K5). The page's
// "Label in Field" preview is the field demo, as upstream's is, so it is checked here as part of the page.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { FieldDemo } from '../field-demo';
import { LabelDemo } from '../label-demo';
import { LabelRtlDemo } from './rtl-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>])[] = [
  ['label', LabelDemo],
  ['field', FieldDemo],
  ['label-rtl', LabelRtlDemo],
];

describe('label page demos', () => {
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

  it('names the checkbox of the lead demo after its label, and toggles it from a press on the label', async () => {
    const { container } = await render(LabelDemo);
    const label = container.querySelector('label[t0Label]')!;
    expect(label.getAttribute('data-slot')).toBe('label');
    const box = screen.getByRole('checkbox', { name: 'Accept terms and conditions' });
    expect(box.getAttribute('aria-checked')).toBe('false');
    await userEvent.click(label);
    expect(box.getAttribute('aria-checked')).toBe('true');
    await userEvent.click(label);
    expect(box.getAttribute('aria-checked')).toBe('false');
  });

  it('names each control of the field demo after its field label', async () => {
    await render(FieldDemo);
    for (const name of ['Name on Card', 'Card Number', 'CVV', 'Comments']) {
      expect(screen.getByRole('textbox', { name })).toBeTruthy();
    }
    const same = screen.getByRole('checkbox', { name: 'Same as shipping address' });
    expect(same.getAttribute('aria-checked')).toBe('true');
    await userEvent.click(screen.getByText('Same as shipping address'));
    expect(same.getAttribute('aria-checked')).toBe('false');
  });

  it('draws the RTL demo in Arabic by default, toggles from its label, and follows a new language', async () => {
    const preview = new PreviewLanguage();
    const { container, fixture } = await render(LabelRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const row = container.querySelector('div')!;
    expect(row.getAttribute('dir')).toBe('rtl');
    const box = screen.getByRole('checkbox', { name: 'قبول الشروط والأحكام' });
    await userEvent.click(screen.getByText('قبول الشروط والأحكام'));
    expect(box.getAttribute('aria-checked')).toBe('true');

    preview.language.set('he');
    fixture.detectChanges();
    expect(row.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('checkbox', { name: 'קבל תנאים והגבלות' })).toBe(box);

    preview.language.set('en');
    fixture.detectChanges();
    expect(row.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('checkbox', { name: 'Accept terms and conditions' })).toBe(box);
  });
});
