import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form } from '@angular/forms/signals';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createSwitchController, type SwitchCheckedChange } from '@ui-sdk/angular/switch';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Switch } from './switch';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const PRESS = { button: 0, buttons: 1, isPrimary: true, pointerId: 1, pointerType: 'mouse' };
const agent = createAgent();

@Component({
  imports: [Switch, FormField],
  template: `
    <label>Wi-Fi <button t0Switch [formField]="settings.wifi" (beforeCheckedChange)="before($event)"></button></label>
  `,
})
class SignalFormHost {
  readonly model = signal({ wifi: false, locked: false });
  readonly settings = form(this.model, (path) =>
    disabled(path.wifi, ({ valueOf }) => valueOf(path.locked)),
  );
  readonly changes: Pick<SwitchCheckedChange, 'value' | 'reason' | 'source'>[] = [];
  refuse = false;

  before(change: SwitchCheckedChange) {
    this.changes.push({ value: change.value, reason: change.reason, source: change.source });
    if (this.refuse) change.cancel();
  }
}

describe('Switch', () => {
  it('renders a named switch with its thumb, off by default', async () => {
    await render(`<label>Airplane mode <button t0Switch></button></label>`, { imports: [Switch] });
    const control = screen.getByRole('switch', { name: 'Airplane mode' });
    expect(control).toHaveAttribute('aria-checked', 'false');
    expect(control).toHaveAttribute('data-slot', 'switch');
    expect(control).toHaveAttribute('data-size', 'default');
    expect(control.querySelector('[data-slot="switch-thumb"]')).toHaveAttribute('data-unchecked');
  });

  it('toggles with Space, a click on itself and a click on its label', async () => {
    const user = userEvent.setup();
    await render(`<label>Airplane mode <button t0Switch></button></label>`, { imports: [Switch] });
    const control = screen.getByRole('switch', { name: 'Airplane mode' });
    control.focus();
    await user.keyboard(' ');
    expect(control).toHaveAttribute('aria-checked', 'true');
    await user.click(control);
    expect(control).toHaveAttribute('aria-checked', 'false');
    await user.click(screen.getByText('Airplane mode'));
    expect(control).toHaveAttribute('aria-checked', 'true');
    expect(control.querySelector('[data-slot="switch-thumb"]')).toHaveAttribute('data-checked');
  });

  it('leaves Enter alone, as ui-sdk does: only Space and a click toggle it', async () => {
    const user = userEvent.setup();
    await render(`<label>Airplane mode <button t0Switch></button></label>`, { imports: [Switch] });
    const control = screen.getByRole('switch', { name: 'Airplane mode' });
    control.focus();
    await user.keyboard('{Enter}');
    expect(control).toHaveAttribute('aria-checked', 'false');
  });

  it('moves its thumb with the morph role, which never passes its end, and not a fixed duration', async () => {
    await render(`<label>Sync <button t0Switch></button></label>`, { imports: [Switch] });
    const thumb = screen.getByRole('switch').querySelector('[data-slot="switch-thumb"]');
    expect(thumb).toHaveClass('transition-[translate,padding,margin]', 'ease-motion-morph');
    expect(thumb?.className).toContain('[transition-duration:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement))]');
    expect(thumb?.className).not.toMatch(/duration-\d/);
  });

  it('is pressed while a pointer holds it, and the stretch reads that and not :active', async () => {
    const { fixture } = await render(`<label>Sync <button t0Switch></button></label>`, { imports: [Switch] });
    const control = screen.getByRole('switch');
    expect(control.querySelector('[data-slot="switch-thumb"]')?.className).toContain('group-data-pressed/switch:pe-');
    expect(control.querySelector('[data-slot="switch-thumb"]')?.className).not.toContain('group-active');
    for (const end of ['pointerUp', 'pointerCancel'] as const) {
      fireEvent.pointerDown(control, PRESS);
      await fixture.whenStable();
      expect(control).toHaveAttribute('data-pressed');
      fireEvent[end](control, PRESS);
      await fixture.whenStable();
      expect(control).not.toHaveAttribute('data-pressed');
    }
    for (const other of [{ button: 2 }, { isPrimary: false }]) {
      fireEvent.pointerDown(control, { ...PRESS, ...other });
      await fixture.whenStable();
      expect(control).not.toHaveAttribute('data-pressed');
    }
  });

  it('is pressed while Space holds it, turns on when Space goes up, and lets go on blur', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(`<label>Sync <button t0Switch></button></label>`, { imports: [Switch] });
    const control = screen.getByRole('switch');
    control.focus();
    await user.keyboard('[Space>]');
    await fixture.whenStable();
    expect(control).toHaveAttribute('data-pressed');
    expect(control).toHaveAttribute('aria-checked', 'false');
    await user.keyboard('[/Space]');
    await fixture.whenStable();
    expect(control).not.toHaveAttribute('data-pressed');
    expect(control).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('[Space>]');
    control.blur();
    await fixture.whenStable();
    expect(control).not.toHaveAttribute('data-pressed');
  });

  it.each(['readOnly', 'disabled'])('is never pressed when %s', async (attribute) => {
    const { fixture } = await render(`<label>Sync <button t0Switch ${attribute}></button></label>`, { imports: [Switch] });
    const control = screen.getByRole('switch');
    fireEvent.pointerDown(control, PRESS);
    fireEvent.keyDown(control, { key: ' ' });
    await fixture.whenStable();
    expect(control).not.toHaveAttribute('data-pressed');
  });

  it('keeps the page scrolling up and down across a drag of its thumb', async () => {
    await render(`<label>Sync <button t0Switch></button></label>`, { imports: [Switch] });
    expect(screen.getByRole('switch')).toHaveClass('touch-pan-y', 'touch-pinch-zoom');
  });

  describe('the stretch of a flip that no press made', () => {
    const TOKENS = '--motion-duration-morph: 400ms; --motion-ease-decelerate: ease-out; --motion-ease-in-out: ease-in-out;';
    let animate: ReturnType<typeof vi.fn>;
    beforeEach(() => {
      animate = vi.fn(() => ({ cancel: vi.fn() }));
      Object.assign(HTMLElement.prototype, { animate });
      document.documentElement.setAttribute('style', TOKENS);
    });
    afterEach(() => {
      delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
      document.documentElement.removeAttribute('style');
    });

    const widths = () => animate.mock.calls.map(([frames]) => (frames as Keyframe[]).map((frame) => frame['scale']));

    it('runs for a controller and a label, on the morph duration, and not for a press', async () => {
      const user = userEvent.setup();
      const wifi = createSwitchController();
      await render(`<label>Wi-Fi <button t0Switch [controller]="wifi"></button></label>`, { imports: [Switch], componentProperties: { wifi } });
      const control = screen.getByRole('switch');
      wifi.toggle();
      await new Promise((done) => setTimeout(done));
      expect(widths()).toEqual([['1 1', '1.16 1', '1 1']]);
      expect(animate.mock.calls[0]![1]).toEqual({ duration: 400 });
      await user.click(screen.getByText('Wi-Fi'));
      expect(control).toHaveAttribute('aria-checked', 'false');
      expect(animate).toHaveBeenCalledTimes(2);
      await user.click(control);
      expect(control).toHaveAttribute('aria-checked', 'true');
      expect(animate).toHaveBeenCalledTimes(2);
    });

    it('does not run under reduced motion', async () => {
      document.documentElement.setAttribute('style', `${TOKENS} --motion-movement: 0;`);
      const wifi = createSwitchController();
      await render(`<label>Wi-Fi <button t0Switch [controller]="wifi"></button></label>`, { imports: [Switch], componentProperties: { wifi } });
      wifi.toggle();
      await new Promise((done) => setTimeout(done));
      expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
      expect(animate).not.toHaveBeenCalled();
    });
  });

  it('stays off and out of the tab order when disabled', async () => {
    const user = userEvent.setup();
    await render(`<label>Alerts <button t0Switch disabled></button></label>`, { imports: [Switch] });
    const control = screen.getByRole('switch', { name: 'Alerts' });
    expect(control).toBeDisabled();
    expect(control).toHaveAttribute('data-disabled');
    await user.click(control);
    expect(control).toHaveAttribute('aria-checked', 'false');
  });

  it('reads as invalid inside an invalid field', async () => {
    await render(
      `<div t0Field [invalid]="true">
         <button t0Switch></button>
         <label t0FieldLabel>Two-factor</label>
         <p t0FieldError [match]="true">Turn this on.</p>
       </div>`,
      { imports: [Switch, Field, FieldLabel, FieldError] },
    );
    const control = screen.getByRole('switch', { name: 'Two-factor' });
    expect(control).toHaveAttribute('aria-invalid', 'true');
    expect(control).toHaveAccessibleDescription('Turn this on.');
  });

  it('lets a user class win, and sets the size hook', async () => {
    await render(`<label>Small <button t0Switch size="sm" class="bg-red-500 w-10"></button></label>`, {
      imports: [Switch],
    });
    const control = screen.getByRole('switch', { name: 'Small' });
    expect(control).toHaveAttribute('data-size', 'sm');
    expect(control).toHaveClass('bg-red-500', 'w-10');
    // The style writes the lengths of a size behind `data-[size=…]:`, and a width passed with `class` replaces them.
    expect(control).toHaveClass('data-[size=sm]:h-[14px]');
    expect(control).not.toHaveClass('data-[size=sm]:w-[24px]');
  });

  describe('with Signal Forms', () => {
    it('follows the form, and the form follows it', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      const control = screen.getByRole('switch', { name: 'Wi-Fi' });
      await user.click(control);
      expect(host.model().wifi).toBe(true);
      expect(control).toHaveAttribute('aria-checked', 'true');
      host.model.update((value) => ({ ...value, wifi: false }));
      await fixture.whenStable();
      expect(control).toHaveAttribute('aria-checked', 'false');
      expect(host.settings.wifi().dirty()).toBe(true);
    });

    it('keeps a canceled change out of the form', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      fixture.componentInstance.refuse = true;
      const control = screen.getByRole('switch', { name: 'Wi-Fi' });
      await user.click(control);
      expect(fixture.componentInstance.model().wifi).toBe(false);
      expect(control).toHaveAttribute('aria-checked', 'false');
    });

    it('takes the disabled state from the form, and marks the field touched on blur', async () => {
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      const control = screen.getByRole('switch', { name: 'Wi-Fi' });
      control.focus();
      control.blur();
      expect(host.settings.wifi().touched()).toBe(true);
      host.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      expect(control).toBeDisabled();
      host.model.update((value) => ({ ...value, locked: false }));
      await fixture.whenStable();
      expect(control).toBeEnabled();
    });

    it('tells an agent change from a person change, through the form', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      await user.click(screen.getByRole('switch', { name: 'Wi-Fi' }));
      const result = await agent.act({ steps: [{ ref: 'Wi-Fi', action: 'toggle' }] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(host.model().wifi).toBe(false);
      expect(host.changes.map((change) => [change.reason, change.source])).toEqual([
        ['press', 'programmatic'],
        ['imperative', 'agent'],
      ]);
    });
  });

  it.fails(
    'follows a reactive FormControl (ui-sdk `checked` is not a model, so the switch stays off after a click)',
    async () => {
      @Component({
        imports: [Switch, ReactiveFormsModule],
        template: `<label>Wi-Fi <button t0Switch [formControl]="wifi"></button></label>`,
      })
      class ReactiveHost {
        readonly wifi = new FormControl(false, { nonNullable: true });
      }
      const user = userEvent.setup();
      const { fixture } = await render(ReactiveHost);
      const control = screen.getByRole('switch', { name: 'Wi-Fi' });
      await user.click(control);
      expect(fixture.componentInstance.wifi.value).toBe(true);
      expect(control).toHaveAttribute('aria-checked', 'true');
    },
  );

  it('lets an agent find and toggle it by name', async () => {
    const change = vi.fn();
    await render(
      `<button t0Switch id="dark-mode" (checkedChange)="change($event)"></button>
       <label for="dark-mode">Dark mode</label>`,
      { imports: [Switch], componentProperties: { change } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label, entry.actions])).toEqual([
      ['switch', 'Dark mode', ['setChecked']],
    ]);
    const control = screen.getByRole('switch', { name: 'Dark mode' });
    const on = await agent.act({ steps: [{ ref: 'Dark mode', action: 'toggle' }] });
    expect(on.ok, on.error?.message).toBe(true);
    expect(change).toHaveBeenLastCalledWith(true);
    expect(control).toHaveAttribute('aria-checked', 'true');
    const off = await agent.act({ steps: [{ ref: 'Dark mode', action: 'setChecked', args: [false] }] });
    expect(off.ok, off.error?.message).toBe(true);
    expect(change).toHaveBeenLastCalledWith(false);
    expect(control).toHaveAttribute('aria-checked', 'false');
  });

  it('refuses an agent change on a read-only switch', async () => {
    await render(`<label>Backups <button t0Switch readOnly defaultChecked></button></label>`, { imports: [Switch] });
    await agent.act({ steps: [{ ref: 'Backups', action: 'toggle' }] });
    expect(screen.getByRole('switch', { name: 'Backups' })).toHaveAttribute('aria-checked', 'true');
  });
});
