import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormField, form, readonly } from '@angular/forms/signals';
import { fireEvent, render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createColorPickerController, type ColorPickerValueChange, type ColorPickerValueCommit } from '@ui-sdk/angular/color-picker';
import { settle } from '@ui-sdk/core/testing';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { InputGroup } from '@/components/ui/input-group/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerChannelInput,
  ColorPickerEyeDropper,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
} from './color-picker';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerChannelInput,
  ColorPickerEyeDropper,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
];
const picker = (attributes = '', content = '') => `<div t0ColorPicker aria-label="Accent" ${attributes}>${content}</div>`;
const AREA = '<div t0ColorPickerArea><div t0ColorPickerAreaThumb></div></div>';
const slider = (channel: string) => `<div t0ColorPickerSlider channel="${channel}"><div t0ColorPickerSliderThumb></div></div>`;
const HEX = '<input t0ColorPickerInput aria-label="Hex" />';
const PRESETS = `<div t0ColorPickerSwatches aria-label="Presets">
  <button t0ColorPickerSwatchItem value="#ff0000" aria-label="Red"></button>
  <button t0ColorPickerSwatchItem value="rgb(0 0 255)" aria-label="Blue"></button>
</div>`;

const group = () => screen.getByRole('group', { name: 'Accent' });
const hex = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Hex' });
const thumb = (name: string | RegExp) => within(group()).getByRole('slider', { name });
const part = (slot: string) => group().querySelector<HTMLElement>(`[data-slot="color-picker-${slot}"]`)!;

@Component({
  imports: [ColorPicker, ColorPickerInput, Field, FieldLabel, FormField],
  template: `
    <div t0Field>
      <label t0FieldLabel>Accent</label>
      <div t0ColorPicker [formField]="theme.accent" [readOnly]="theme.accent().readonly()">
        <input t0ColorPickerInput aria-label="Hex" />
      </div>
    </div>
    <button>After</button>
  `,
})
class FormHost {
  readonly locked = signal(false);
  readonly model = signal({ accent: '#ff0000' });
  readonly theme = form(this.model, (path) => readonly(path.accent, () => this.locked()));
}

@Component({ imports: [ColorPicker, ColorPickerEyeDropper], template: '<div t0ColorPicker><button t0ColorPickerEyeDropper></button></div>' })
class DropperHost {}

describe('ColorPicker', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('edits one color with every part', async () => {
    const user = userEvent.setup();
    await render(picker('defaultValue="#ff0000"', `${AREA}${slider('hue')}${HEX}${PRESETS}<div t0ColorPickerSwatch></div>`), { imports });
    expect([hex().value, thumb('Hue').getAttribute('aria-valuenow'), screen.getByRole('option', { name: 'Red' }).getAttribute('aria-selected')]).toEqual(['#ff0000', '0', 'true']);
    await user.click(screen.getByRole('option', { name: 'Blue' }));
    expect([hex().value, thumb('Hue').getAttribute('aria-valuenow'), screen.getByRole('option', { name: 'Blue' }).getAttribute('aria-selected')]).toEqual(['#0000ff', '240', 'true']);
    expect(part('swatch')).toHaveAccessibleName('vivid blue');
    await user.keyboard('{ArrowLeft} ');
    expect(hex().value).toBe('#ff0000');
    await user.clear(hex());
    await user.type(hex(), 'lime{Enter}');
    expect([hex().value, thumb('Hue').getAttribute('aria-valuenow')]).toEqual(['#00ff00', '120']);
  });

  it('moves the thumbs with the arrow keys, the area on both of its channels', async () => {
    const user = userEvent.setup();
    const commit = vi.fn<(change: ColorPickerValueCommit) => void>();
    await render(picker('defaultValue="#808080" (valueCommit)="commit($event)"', `${AREA}${slider('alpha')}`), { imports, componentProperties: { commit } });
    const area = thumb(/Saturation and brightness/);
    area.focus();
    const before = area.getAttribute('aria-valuetext');
    await user.keyboard('{ArrowRight}{ArrowUp}');
    expect([before, area.getAttribute('aria-valuetext')]).toEqual(['Saturation 0%, Brightness 50%', 'Saturation 1%, Brightness 51%']);
    thumb('Alpha').focus();
    await user.keyboard('{Home}');
    expect(thumb('Alpha')).toHaveAttribute('aria-valuenow', '0');
    expect(commit.mock.calls.map(([change]) => change.reason)).toEqual(['step-key', 'step-key', 'step-key']);
  });

  it('edits a channel as a number in its own units', async () => {
    const { fixture } = await render(picker('space="srgb" format="hex" defaultValue="#000000"', `<input t0ColorPickerChannelInput channel="red" />${HEX}`), { imports });
    // ui-sdk 0.1.0-beta.25 warns once in development that the reason `input-commit` came with a `change`
    // event, which its own list of events lacks. The tests turn each warning of ui-sdk into an error.
    vi.stubGlobal('__UI_SDK_STRICT__', false);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    // A browser sends `change` before `blur`, and user-event after it, so the event is sent by hand.
    // verification/motion/color-picker.test.ts types a number in a browser.
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Red' }), { target: { value: '255' } });
    await fixture.whenStable();
    expect(hex().value).toBe('#ff0000');
  });

  it('keeps the color when a handler cancels the change, and takes a controller', async () => {
    const user = userEvent.setup();
    const controller = createColorPickerController();
    const guard = (change: ColorPickerValueChange) => change.reason === 'item-press' && change.cancel();
    const { fixture } = await render(picker('defaultValue="#00ff00" [controller]="controller" (beforeValueChange)="guard($event)"', `${HEX}${PRESETS}`), {
      imports,
      componentProperties: { controller, guard },
    });
    await user.click(screen.getByRole('option', { name: 'Red' }));
    expect(hex().value).toBe('#00ff00');
    controller.setValue('rebeccapurple');
    await fixture.whenStable();
    expect(hex().value).toBe('#663399');
  });

  it('shows every hue on a slider in HSV and HSL, where the color itself has none', async () => {
    const { rerender } = await render(`<div t0ColorPicker aria-label="Accent" [space]="space" defaultValue="#000000">${slider('hue')}${slider('alpha')}</div>`, {
      imports,
      componentProperties: { space: 'hsv' },
    });
    const hues = () => [...group().querySelectorAll('[data-slot="color-picker-slider"]')].map((element) => element.hasAttribute('data-hues'));
    expect(hues()).toEqual([true, false]);
    await rerender({ componentProperties: { space: 'hsl' } });
    expect(hues()).toEqual([true, false]);
    await rerender({ componentProperties: { space: 'oklch' } });
    expect(hues()).toEqual([false, false]);
  });

  describe('a drag', () => {
    const press = { button: 0, buttons: 1, isPrimary: true, pointerId: 1, pointerType: 'mouse' };
    const marked = () => [...group().querySelectorAll('[data-dragging]')].map((element) => element.getAttribute('data-slot'));
    const glides = () => [...group().querySelectorAll<HTMLElement>('[role="slider"]')].map((element) => element.style.getPropertyValue('--color-picker-glide'));

    it('marks the part the pointer holds, until it lets go, and stops the other thumbs meanwhile', async () => {
      const { fixture } = await render(picker('defaultValue="#336699"', `${AREA}${slider('saturation')}`), { imports });
      await vi.waitFor(() => expect(glides()).toEqual(['', '']));
      for (const [slot, end] of [['area', 'pointerUp'], ['slider', 'pointerCancel'], ['slider', 'lostPointerCapture']] as const) {
        fireEvent.pointerDown(part(slot), press);
        await fixture.whenStable();
        expect([marked(), glides()]).toEqual([[`color-picker-${slot}`], slot === 'area' ? ['', '0s'] : ['0s', '']]);
        fireEvent[end](part(slot), press);
        await fixture.whenStable();
        expect([marked(), glides()]).toEqual([[], ['', '']]);
      }
    });

    it.each([{ button: 2 }, { isPrimary: false }])('does not start with another button or a second finger: %o', async (event) => {
      const { fixture } = await render(picker('', AREA), { imports });
      fireEvent.pointerDown(part('area'), { ...press, ...event });
      await fixture.whenStable();
      expect(marked()).toEqual([]);
    });

    it.each(['disabled', 'readOnly'])('does not start in a picker that is %s', async (lock) => {
      const { fixture } = await render(picker(lock, AREA), { imports });
      fireEvent.pointerDown(part('area'), press);
      await fixture.whenStable();
      expect(marked()).toEqual([]);
    });

    it('ends when its part goes', async () => {
      const { rerender, fixture } = await render(`<div t0ColorPicker aria-label="Accent">@if (wide) { ${AREA} } ${slider('hue')}</div>`, { imports, componentProperties: { wide: true } });
      await vi.waitFor(() => expect(glides()).toEqual(['', '']));
      fireEvent.pointerDown(part('area'), press);
      await fixture.whenStable();
      await rerender({ componentProperties: { wide: false } });
      await fixture.whenStable();
      expect(glides()).toEqual(['']);
    });
  });

  describe('the eye dropper', () => {
    const dropper = () => document.querySelector<HTMLElement>('[data-slot="color-picker-eye-dropper"]')!;

    it('is hidden where the browser can not pick from the screen', async () => {
      await render(picker('', '<button t0ColorPickerEyeDropper></button>'), { imports });
      expect([dropper().hidden, dropper().hasAttribute('data-unsupported')]).toEqual([true, true]);
    });

    // Angular runs no afterNextRender on the server, so the first look at the browser is after that.
    it('is hidden until the first render, also where the browser can', async () => {
      vi.stubGlobal('EyeDropper', class {});
      const fixture = TestBed.createComponent(DropperHost);
      const hidden = () => (fixture.nativeElement as HTMLElement).querySelector('button')!.hidden;
      fixture.componentRef.changeDetectorRef.detectChanges();
      expect(hidden()).toBe(true);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      expect(hidden()).toBe(false);
    });

    it('picks a color from the screen where the browser can', async () => {
      const user = userEvent.setup();
      vi.stubGlobal('EyeDropper', class {
        open = () => Promise.resolve({ sRGBHex: '#123456' });
      });
      await render(picker('', `${HEX}<button t0ColorPickerEyeDropper></button>`), { imports });
      await user.click(screen.getByRole('button', { name: 'Pick a color from the screen' }));
      await vi.waitFor(() => expect(hex().value).toBe('#123456'));
    });
  });

  it('draws an input as a field of its own, and in an input group as part of it', async () => {
    const channel = '<input t0ColorPickerChannelInput channel="hue" />';
    const { container } = await render(picker('', `${HEX}${channel}<div t0InputGroup>${HEX}${channel}</div>`), { imports: [...imports, InputGroup] });
    expect([...container.querySelectorAll('input:not([type="hidden"])')].map((input) => [input.classList.contains('border'), input.classList.contains('flex-1')])).toEqual([
      [true, false],
      [true, false],
      [false, true],
      [false, true],
    ]);
  });

  it('draws an input in a popover as a field of its own, also when an input group opens the popover', async () => {
    const field = (inner: string) => `<div t0ColorPicker aria-label="Accent"><div t0InputGroup>${HEX}<ng-container t0Popover><button t0PopoverTrigger>Edit</button>
      <div t0PopoverContent aria-label="Edit"><ng-container *t0PopupLazy>${inner}</ng-container></div></ng-container></div></div>`;
    const channel = '<input t0ColorPickerChannelInput channel="hue" />';
    await render(field(`${channel}<div t0InputGroup>${channel}</div>`), { imports: [...imports, InputGroup, Popover, PopoverContent, PopoverTrigger, PopupLazy] });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Edit' }));
    await settle();
    const inputs = [...document.querySelectorAll('[data-slot="color-picker-input"], [data-slot="color-picker-channel-input"]')];
    expect(inputs.map((input) => input.classList.contains('border'))).toEqual([false, true, false]);
  });

  it('touches when focus leaves the picker and a popover that `container` puts outside it', async () => {
    const touch = vi.fn();
    await render(
      `<div t0ColorPicker aria-label="Accent" (touch)="touch()"><ng-container t0Popover>
        <button t0PopoverTrigger>Edit</button>
        <div t0PopoverContent aria-label="Edit" [container]="container"><ng-container *t0PopupLazy>${HEX}<input t0ColorPickerChannelInput channel="hue" /></ng-container></div>
      </ng-container></div><button>Next</button>`,
      { imports: [...imports, Popover, PopoverContent, PopoverTrigger, PopupLazy], componentProperties: { container: document.body, touch } },
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await settle();
    expect(document.querySelector('[data-slot="popover-content"]')!.parentElement).toBe(document.body);
    screen.getByRole('spinbutton').focus();
    screen.getByRole('textbox').focus();
    expect(touch).not.toHaveBeenCalled();
    screen.getByRole('button', { name: 'Next' }).focus();
    expect(touch).toHaveBeenCalledTimes(1);
  });

  it('edits the color from inside a popover', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0ColorPicker #picker="t0ColorPicker" aria-label="Accent" defaultValue="#ff0000">
        <ng-container t0Popover>
          <button t0PopoverTrigger>{{ picker.state().value }}</button>
          <div t0PopoverContent aria-label="Edit"><ng-container *t0PopupLazy>${slider('hue')}</ng-container></div>
        </ng-container>
      </div>`,
      { imports: [...imports, Popover, PopoverContent, PopoverTrigger, PopupLazy] },
    );
    await user.click(screen.getByRole('button', { name: '#ff0000' }));
    (await screen.findByRole('slider', { name: 'Hue' })).focus();
    await user.keyboard('{PageUp}');
    expect(screen.getByRole('button', { name: '#ff9900' })).toBeInTheDocument();
  });

  it('submits the color with a native form', async () => {
    await render(`<form data-testid="form">${picker('name="accent" defaultValue="#ff0000"', HEX)}</form>`, { imports });
    expect(new FormData(screen.getByTestId('form')).get('accent')).toBe('#ff0000');
  });

  describe('in a signal form', () => {
    it('is named by its field, writes the color to it, and takes one from it', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(FormHost);
      expect(group()).toBeInTheDocument();
      await user.clear(hex());
      await user.type(hex(), 'blue{Enter}');
      expect(fixture.componentInstance.model().accent).toBe('#0000ff');
      fixture.componentInstance.model.set({ accent: '#00ff00' });
      await fixture.whenStable();
      expect(hex().value).toBe('#00ff00');
      fixture.componentInstance.locked.set(true);
      await fixture.whenStable();
      expect(hex()).toHaveAttribute('readonly');
    });

    it('is touched when focus leaves the picker', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(FormHost);
      await user.click(hex());
      expect(fixture.componentInstance.theme.accent().touched()).toBe(false);
      await user.tab();
      expect(fixture.componentInstance.theme.accent().touched()).toBe(true);
    });
  });

  it('lets an agent find the picker by name and set a color', async () => {
    await render(picker('defaultValue="#ff0000"', `${AREA}${HEX}`), { imports });
    for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    expect(entries().find((entry) => entry.label === 'Accent')).toMatchObject({ actions: ['setValue'] });
    const result = await agent.act({ steps: [{ ref: 'Accent', action: 'setValue', args: ['#0000ff'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(hex().value).toBe('#0000ff');
  });
});
