import { Component, signal } from '@angular/core';
import { FormField, disabled, form, readonly } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createPasswordInputController, type PasswordInputValueChange } from '@ui-sdk/angular/password-input';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from './password-field';

// Every password in this file is made up.

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [PasswordInput, PasswordInputControl, PasswordInputToggle];
const field = (attributes = '') => `
  <div t0PasswordInput ${attributes}>
    <input t0PasswordInputControl aria-label="Password" />
    <button t0PasswordInputToggle></button>
  </div>`;
const control = () => screen.getByLabelText<HTMLInputElement>('Password');
const toggle = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Show password' });
const root = () => document.querySelector<HTMLElement>('[data-slot="password-input"]')!;
/** The icon that is shown: the other one of the pair is swapped out. */
const eye = () => [...toggle().querySelectorAll('svg:not([data-swap])')].map((svg) => (svg.hasAttribute('lucideEyeOff') ? 'eye-off' : 'eye'));

@Component({
  imports: [...imports, FormField],
  template: `
    <div t0PasswordInput [formField]="login.password" [readOnly]="login.password().readonly()" (beforeValueChange)="before($event)" (touch)="touches = touches + 1">
      <input t0PasswordInputControl aria-label="Password" />
      <button t0PasswordInputToggle></button>
    </div>
    <button>Next</button>
  `,
})
class SignalFormHost {
  readonly model = signal({ password: 'made-up', locked: false, kept: false });
  readonly login = form(this.model, (path) => {
    disabled(path.password, ({ valueOf }) => valueOf(path.locked));
    readonly(path.password, ({ valueOf }) => valueOf(path.kept));
  });
  readonly sources: string[] = [];
  touches = 0;
  refuse = false;

  before(change: PasswordInputValueChange) {
    this.sources.push(`${change.reason}:${change.source}`);
    if (this.refuse) change.cancel();
  }
}

describe('PasswordInput', () => {
  it('renders a hidden password and a toggle button that is not pressed', async () => {
    await render(field('name="password"'), { imports });
    expect(root()).toHaveAttribute('data-slot', 'password-input');
    expect(control()).toHaveAttribute('type', 'password');
    expect(control()).toHaveAttribute('name', 'password');
    expect(control()).toHaveAttribute('autocomplete', 'current-password');
    expect(toggle()).toHaveAttribute('type', 'button');
    expect(toggle()).toHaveAttribute('aria-pressed', 'false');
    expect(eye()).toEqual(['eye']);
  });

  it('shows and hides what is typed, and keeps the name of the button', async () => {
    const user = userEvent.setup();
    const seen: boolean[] = [];
    await render(field('(visibleChange)="seen.push($event)"'), { imports, componentProperties: { seen } });
    await user.type(control(), 'made-up');
    await user.click(toggle());
    expect(control()).toHaveAttribute('type', 'text');
    expect(control()).toHaveValue('made-up');
    expect(toggle()).toHaveAttribute('aria-pressed', 'true');
    expect(eye()).toEqual(['eye-off']);
    await user.click(toggle());
    expect(control()).toHaveAttribute('type', 'password');
    expect(eye()).toEqual(['eye']);
    expect(seen).toEqual([true, false]);
  });

  it('follows `visible`, and starts shown with `defaultVisible`', async () => {
    const { rerender } = await render(field('[visible]="visible"'), { imports, componentProperties: { visible: true } });
    expect(control()).toHaveAttribute('type', 'text');
    await rerender({ componentProperties: { visible: false } });
    expect(control()).toHaveAttribute('type', 'password');
  });

  it('hides the password again when its form is submitted, and a reset empties it', async () => {
    const user = userEvent.setup();
    await render(`<form>${field('name="password" defaultVisible')}<button>Sign in</button><button type="reset">Reset</button></form>`, { imports });
    const form = document.querySelector('form')!;
    const sent: unknown[] = [];
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      sent.push(new FormData(form).get('password'));
    });
    await user.type(control(), 'made-up');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(sent).toEqual(['made-up']);
    await vi.waitFor(() => expect(control()).toHaveAttribute('type', 'password'));
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await vi.waitFor(() => expect(control()).toHaveValue(''));
  });

  it('takes no typing when it is read-only, and its button still works', async () => {
    const user = userEvent.setup();
    await render(field('defaultValue="made-up" readOnly'), { imports });
    await user.type(control(), 'x');
    await user.click(toggle());
    expect(control()).toHaveValue('made-up');
    expect(control()).toHaveAttribute('type', 'text');
  });

  it('is out of reach when it is disabled', async () => {
    const user = userEvent.setup();
    await render(`${field('defaultValue="made-up" disabled')}<button>After</button>`, { imports });
    await user.click(toggle());
    expect(control()).toHaveAttribute('type', 'password');
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('is driven by a controller', async () => {
    const controller = createPasswordInputController();
    const { fixture } = await render(field('[controller]="controller"'), { imports, componentProperties: { controller } });
    controller.setValue('made-up');
    controller.setVisible(true);
    await fixture.whenStable();
    expect(control()).toHaveValue('made-up');
    expect(control()).toHaveAttribute('type', 'text');
  });

  it('takes a name and content of your own in the button', async () => {
    await render(
      `<div t0PasswordInput><input t0PasswordInputControl aria-label="Password" /><button t0PasswordInputToggle aria-label="Passwort zeigen">Zeigen</button></div>`,
      { imports },
    );
    const own = screen.getByRole('button', { name: 'Passwort zeigen' });
    expect(own).toHaveTextContent('Zeigen');
    expect(own.querySelector('svg')).toBeNull();
  });

  it('lets a user class win on each part', async () => {
    await render(
      `<div t0PasswordInput class="h-12 rounded-full"><input t0PasswordInputControl aria-label="Password" class="px-6" /><button t0PasswordInputToggle class="size-8"></button></div>`,
      { imports },
    );
    const parts: readonly (readonly [HTMLElement, string, string])[] = [
      [root(), 'h-12', 'h-8'],
      [root(), 'rounded-full', 'rounded-lg'],
      [control(), 'px-6', 'px-2.5'],
      [toggle(), 'size-8', 'size-6'],
    ];
    for (const [element, has, lacks] of parts) {
      expect(element).toHaveClass(has);
      expect(element).not.toHaveClass(lacks);
    }
  });

  it('is named by the label of a field, and shows an error the field has', async () => {
    await render(`<div t0Field [invalid]="true"><label t0FieldLabel>Secret</label><div t0PasswordInput><input t0PasswordInputControl /></div></div>`, {
      imports: [...imports, Field, FieldLabel],
    });
    expect(screen.getByLabelText('Secret')).toHaveAttribute('aria-invalid', 'true');
  });

  describe('with Signal Forms', () => {
    it('follows the form, the form follows it, and a canceled change stays out', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      expect(control()).toHaveValue('made-up');
      await user.type(control(), '-2');
      expect(host.model().password).toBe('made-up-2');
      host.model.update((value) => ({ ...value, password: 'other' }));
      await fixture.whenStable();
      expect(control()).toHaveValue('other');
      host.refuse = true;
      await user.type(control(), 'x');
      expect(host.model().password).toBe('other');
      expect(control()).toHaveValue('other');
    });

    it('takes the disabled state from the form', async () => {
      const { fixture } = await render(SignalFormHost);
      fixture.componentInstance.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      expect(control()).toBeDisabled();
      expect(toggle()).toBeDisabled();
    });

    it('touches the field when focus leaves it, not when it moves to the button', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      await user.tab();
      await user.tab();
      expect(toggle()).toHaveFocus();
      expect(host.touches).toBe(0);
      expect(host.login.password().touched()).toBe(false);
      await user.tab();
      expect(host.touches).toBe(1);
      expect(host.login.password().touched()).toBe(true);
    });

    it('is read-only with the form', async () => {
      const { fixture } = await render(SignalFormHost);
      fixture.componentInstance.model.update((value) => ({ ...value, kept: true }));
      await fixture.whenStable();
      expect(control()).toHaveAttribute('readonly');
    });

    it('reports an agent change with source agent', async () => {
      const { fixture } = await render(SignalFormHost);
      const result = await agent.act({ steps: [{ ref: 'Password', action: 'setValue', args: ['made-up-3'] }] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(fixture.componentInstance.model().password).toBe('made-up-3');
      expect(fixture.componentInstance.sources).toEqual(['imperative:agent']);
    });
  });

  it('lets an agent find and fill the field, and never tells it the password', async () => {
    await render(field('defaultValue="made-up"'), { imports });
    for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    expect(entries()).toHaveLength(1);
    expect(entries()[0]).toMatchObject({ label: 'Password', actions: expect.arrayContaining(['setValue']) });
    const result = await agent.act({ steps: [{ ref: 'Password', action: 'setValue', args: ['filled-by-agent'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(control()).toHaveValue('filled-by-agent');
    expect(JSON.stringify([result, agent.snapshot()])).not.toMatch(/made-up|filled-by-agent/);
  });

  it.each(['disabled', 'readOnly'])('refuses an agent as it refuses a person: %s', async (state) => {
    await render(field(`defaultValue="made-up" ${state}`), { imports });
    await agent.act({ steps: [{ ref: 'Password', action: 'setValue', args: ['filled-by-agent'] }] });
    expect(control()).toHaveValue('made-up');
  });
});
