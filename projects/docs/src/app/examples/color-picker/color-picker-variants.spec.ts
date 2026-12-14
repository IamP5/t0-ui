// The demos of the color picker page, as a reader uses them: the color each one starts with, what a
// preset, a format and a popover do, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ColorPickerDemo } from '../color-picker-demo';
import { ColorPickerLab } from '../color-picker-lab';
import { ColorPickerChannelsDemo } from './channels-demo';
import { ColorPickerDisabledDemo } from './disabled-demo';
import { ColorPickerFieldDemo } from './field-demo';
import { ColorPickerFormatDemo } from './format-demo';
import { ColorPickerOklchDemo } from './oklch-demo';
import { ColorPickerPopoverDemo } from './popover-demo';
import { ColorPickerSwatchesDemo } from './swatches-demo';

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, name: string])[] = [
  ['color-picker', ColorPickerDemo, 'Brand color'],
  ['color-picker-popover', ColorPickerPopoverDemo, 'Background'],
  ['color-picker-swatches', ColorPickerSwatchesDemo, 'Label color'],
  ['color-picker-channels', ColorPickerChannelsDemo, 'Accent'],
  ['color-picker-format', ColorPickerFormatDemo, 'Theme color'],
  ['color-picker-oklch', ColorPickerOklchDemo, 'Accent'],
  ['color-picker-field', ColorPickerFieldDemo, 'Team color'],
  ['color-picker-disabled', ColorPickerDisabledDemo, 'Brand color'],
];
const field = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name });

describe('color picker demos', () => {
  it.each(DEMOS)('%s has a picker with a name', async (_key, demo, name) => {
    await render(demo);
    expect(screen.getAllByRole('group', { name }).some((group) => group.matches('[t0ColorPicker]'))).toBe(true);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each([...DEMOS, ['color-picker-lab', ColorPickerLab, ''] as const])('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent<unknown>(demo);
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

  it('marks the preset of the color, and takes the color of another one', async () => {
    const user = userEvent.setup();
    await render(ColorPickerSwatchesDemo);
    expect(screen.getByRole('option', { selected: true }).getAttribute('aria-label')).toBe('Violet');
    await user.click(screen.getByRole('option', { name: 'Green' }));
    expect([screen.getByRole('option', { selected: true }).getAttribute('aria-label'), screen.getByText('#22c55e') !== null]).toEqual(['Green', true]);
  });

  it('writes one color in each format', async () => {
    const user = userEvent.setup();
    await render(ColorPickerFormatDemo);
    const seen = [field('Color').value];
    for (const name of ['RGB', 'HSL', 'OKLCH']) {
      await user.click(screen.getByRole('radio', { name }));
      seen.push(field('Color').value);
    }
    expect(seen.map((value) => value.replace(/\(.*/, '(').replace(/^#.*/, '#'))).toEqual(['#', 'rgb(', 'hsl(', 'oklch(']);
  });

  it('edits the color of the button from inside its popover', async () => {
    const user = userEvent.setup();
    await render(ColorPickerPopoverDemo);
    await user.click(screen.getByRole('button', { name: /#22c55e/ }));
    (await screen.findByRole('slider', { name: 'Hue' })).focus();
    await user.keyboard('{Home}');
    expect(document.querySelector('[t0PopoverTrigger]')!.textContent!.trim()).toBe('#c52222');
  });

  it('saves the color of the form', async () => {
    const user = userEvent.setup();
    await render(ColorPickerFieldDemo);
    await user.clear(field('Hex'));
    await user.type(field('Hex'), '#ff0000{Enter}');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Saved: #ff0000')).toBeTruthy();
  });
});
