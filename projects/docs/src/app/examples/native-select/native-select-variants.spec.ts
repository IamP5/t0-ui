// The variant demos of the native select page, as a reader sees them: each select with its name and
// options, a pick that sticks, the disabled and invalid states, the RTL demo in the frame's language,
// and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { Component, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import { Field } from '@/components/ui/field/field';
import { NativeSelect, NativeSelectOption, NativeSelectWrapper } from '@/components/ui/native-select/native-select';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { NativeSelectDemo } from '../native-select-demo';
import { NativeSelectDisabledDemo } from './disabled-demo';
import { NativeSelectGroupsDemo } from './groups-demo';
import { NativeSelectInvalidDemo } from './invalid-demo';
import { NativeSelectRtlDemo } from './rtl-demo';

// A disabled native select takes no action, and the bridge check passes it only beside one that does,
// as the page draws it below the lead demo. So the disabled demo is checked with the lead demo beside it.
@Component({
  imports: [NativeSelectDemo, NativeSelectDisabledDemo],
  template: `<docs-native-select-demo /><docs-native-select-disabled-demo />`,
})
class DisabledOnPage {}

// Each demo, the name of its select, its option labels in order, and whether an agent can pick one.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, name: string, options: readonly string[]])[] = [
  ['native-select', NativeSelectDemo, 'Status', ['Select status', 'Todo', 'In Progress', 'Done', 'Cancelled']],
  [
    'native-select-groups',
    NativeSelectGroupsDemo,
    'Department',
    [
      'Select department',
      'Frontend',
      'Backend',
      'DevOps',
      'Sales Rep',
      'Account Manager',
      'Sales Director',
      'Customer Support',
      'Product Manager',
      'Operations Manager',
    ],
  ],
  ['native-select-disabled', NativeSelectDisabledDemo, 'Disabled fruit', ['Disabled', 'Apple', 'Banana', 'Blueberry']],
  ['native-select-invalid', NativeSelectInvalidDemo, 'Fruit with an error', ['Error state', 'Apple', 'Banana', 'Blueberry']],
  ['native-select-rtl', NativeSelectRtlDemo, 'الحالة', ['اختر الحالة', 'مهام', 'قيد التنفيذ', 'منجز', 'ملغي']],
];

const optionLabels = (select: HTMLSelectElement): string[] => [...select.options].map((option) => option.label.trim());

describe('native select variant demos', () => {
  it.each(DEMOS)('%s draws a named select with its options inside the chevron wrapper', async (_key, demo, name, options) => {
    await render(demo);
    const select = screen.getByRole('combobox', { name }) as HTMLSelectElement;
    expect(optionLabels(select)).toEqual(options);
    expect(select.selectedIndex).toBe(0);
    const wrapper = select.parentElement!;
    expect(wrapper.getAttribute('data-slot')).toBe('native-select-wrapper');
    expect(wrapper.querySelector('[data-slot=native-select-icon]')).not.toBeNull();
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo === NativeSelectDisabledDemo ? DisabledOnPage : demo);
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

  it('keeps the option a reader picks', async () => {
    const { fixture } = await render(NativeSelectDemo);
    const select = screen.getByRole('combobox', { name: 'Status' }) as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'done' } });
    fixture.detectChanges();
    expect(select.value).toBe('done');
    expect(select.selectedOptions[0].label).toBe('Done');
  });

  it('groups the departments under their labels', async () => {
    const { container } = await render(NativeSelectGroupsDemo);
    const groups = [...container.querySelectorAll('optgroup')];
    expect(groups.map((group) => group.label)).toEqual(['Engineering', 'Sales', 'Operations']);
    expect(groups.map((group) => group.querySelectorAll('option').length)).toEqual([3, 3, 3]);
    expect(groups[0].getAttribute('data-slot')).toBe('native-select-optgroup');
  });

  it('disables the select and dims its wrapper', async () => {
    await render(NativeSelectDisabledDemo);
    const select = screen.getByRole('combobox', { name: 'Disabled fruit' }) as HTMLSelectElement;
    expect(select.disabled).toBe(true);
    expect(select.parentElement!.className).toContain('has-[select:disabled]:opacity-50');
  });

  it('marks the invalid select with aria-invalid, which draws the destructive ring', async () => {
    await render(NativeSelectInvalidDemo);
    const select = screen.getByRole('combobox', { name: 'Fruit with an error' });
    expect(select.getAttribute('aria-invalid')).toBe('true');
    expect(select.className).toContain('aria-invalid:border-destructive');
  });

  it('marks a select invalid from its field, as the page says', async () => {
    @Component({
      imports: [Field, NativeSelect, NativeSelectOption, NativeSelectWrapper],
      template: `
        <div t0Field [invalid]="true">
          <div t0NativeSelectWrapper>
            <select t0NativeSelect aria-label="Fruit"><option t0NativeSelectOption value="apple">Apple</option></select>
          </div>
        </div>
      `,
    })
    class InvalidField {}
    const { container } = await render(InvalidField);
    expect(screen.getByRole('combobox', { name: 'Fruit' }).getAttribute('aria-invalid')).toBe('true');
    expect(container.querySelector('[t0Field]')!.hasAttribute('data-invalid')).toBe(true);
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { fixture } = await render(NativeSelectRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const select = screen.getByRole('combobox', { name: 'סטטוס' }) as HTMLSelectElement;
    expect(select.getAttribute('dir')).toBe('rtl');
    expect(select.options[0].label).toBe('בחר סטטוס');

    preview.language.set('en');
    fixture.detectChanges();
    expect(select.getAttribute('dir')).toBe('ltr');
    expect(select.getAttribute('aria-label')).toBe('Status');
    expect(optionLabels(select)).toEqual(['Select status', 'Todo', 'In Progress', 'Done', 'Cancelled']);
  });
});
