import { Component, signal } from '@angular/core';
import { FormField, disabled, form, maxLength } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createOTPInputController, type OTPInputValueChange, type OTPInputValueCommit } from '@ui-sdk/angular/otp-input';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from './input-otp';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot];
const slotsOf = (length: number, from = 0) =>
  Array.from({ length }, (_, index) => `<div t0OTPInputSlot [index]="${from + index}"></div>`).join('');
const code = (attributes = '', length = 4) => `
  <div t0OTPInput aria-label="Code" [maxLength]="${length}" ${attributes}>
    <ng-template><div t0OTPInputGroup>${slotsOf(length)}</div></ng-template>
  </div>`;
const box = (name = 'Code') => screen.getByRole<HTMLInputElement>('textbox', { name });
const slots = () => [...document.querySelectorAll('[data-slot="otp-input-slot"]')];
const shown = () => slots().map((slot) => slot.textContent?.trim() ?? '');
const active = () => slots().flatMap((slot, index) => (slot.hasAttribute('data-active') ? [index] : []));
const carets = () => slots().flatMap((slot, index) => (slot.querySelector('.animate-caret-blink') ? [index] : []));

@Component({
  imports: [OTPInput, OTPInputGroup, OTPInputSlot, FormField],
  template: `
    <div t0OTPInput aria-label="Code" [formField]="signIn.code" (beforeValueChange)="before($event)">
      <ng-template>
        <div t0OTPInputGroup>
          @for (index of [0, 1, 2, 3]; track index) {
            <div t0OTPInputSlot [index]="index"></div>
          }
        </div>
      </ng-template>
    </div>
  `,
})
class SignalFormHost {
  readonly model = signal({ code: '12', locked: false });
  readonly signIn = form(this.model, (path) => {
    maxLength(path.code, 4);
    disabled(path.code, ({ valueOf }) => valueOf(path.locked));
  });
  readonly sources: string[] = [];
  refuse = false;

  before(change: OTPInputValueChange) {
    this.sources.push(`${change.reason}:${change.source}`);
    if (this.refuse) change.cancel();
  }
}

describe('OTPInput', () => {
  it('renders one named input over the slots, which show the first value', async () => {
    await render(code('defaultValue="12"'), { imports });
    expect(box()).toHaveValue('12');
    expect(box()).toHaveAttribute('autocomplete', 'one-time-code');
    expect(box()).toHaveAttribute('inputmode', 'numeric');
    expect(box()).toHaveAttribute('maxlength', '4');
    expect(box().closest('[data-slot="otp-input"]')).toHaveAttribute('data-filled');
    expect(shown()).toEqual(['1', '2', '', '']);
    for (const slot of slots()) expect(slot).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
  });

  it('fills the slots in order as a person types, ignores a letter, and reports each code and the full one', async () => {
    const user = userEvent.setup();
    const values: string[] = [];
    const commits: string[] = [];
    await render(code('(valueChange)="values.push($event)" (valueCommit)="commit($event)"'), {
      imports,
      componentProperties: { values, commit: (event: OTPInputValueCommit) => commits.push(`${event.value}:${event.reason}`) },
    });
    await user.tab();
    expect(box()).toHaveFocus();
    await user.keyboard('1a2');
    expect(shown()).toEqual(['1', '2', '', '']);
    expect(commits).toEqual([]);
    await user.keyboard('34');
    expect(box()).toHaveValue('1234');
    expect(shown()).toEqual(['1', '2', '3', '4']);
    expect(values).toEqual(['1', '12', '123', '1234']);
    expect(commits).toEqual(['1234:input-change']);
    expect(box().closest('[data-slot="otp-input"]')).toHaveAttribute('data-complete');
  });

  it('marks the slot typing goes to and draws a caret in it while it is empty, only while focused', async () => {
    const user = userEvent.setup();
    await render(`${code()}<button>After</button>`, { imports });
    expect(active()).toEqual([]);
    expect(carets()).toEqual([]);
    await user.tab();
    expect(active()).toEqual([0]);
    expect(carets()).toEqual([0]);
    await user.keyboard('7');
    expect(active()).toEqual([1]);
    expect(carets()).toEqual([1]);
    await user.keyboard('{ArrowLeft}');
    expect(active()).toEqual([0]);
    expect(carets()).toEqual([]);
    await user.keyboard('9');
    expect(shown()).toEqual(['9', '', '', '']);
    await user.tab();
    expect(active()).toEqual([]);
    expect(carets()).toEqual([]);
  });

  it('deletes the last character with Backspace', async () => {
    const user = userEvent.setup();
    await render(code('defaultValue="123"'), { imports });
    box().focus();
    await user.keyboard('{End}{Backspace}');
    expect(shown()).toEqual(['1', '2', '', '']);
  });

  it('draws a dash between groups, or the content given to the separator', async () => {
    await render(
      `<div t0OTPInput aria-label="Code" [maxLength]="4">
        <ng-template>
          <div t0OTPInputGroup>${slotsOf(2)}</div>
          <div t0OTPInputSeparator></div>
          <div t0OTPInputGroup>${slotsOf(1, 2)}</div>
          <div t0OTPInputSeparator>to</div>
          <div t0OTPInputGroup>${slotsOf(1, 3)}</div>
        </ng-template>
      </div>`,
      { imports },
    );
    const [dash, word] = [...document.querySelectorAll('[data-slot="otp-input-separator"]')];
    expect(dash!.querySelector('svg.lucide-minus')).toHaveAttribute('aria-hidden', 'true');
    expect(word).toHaveTextContent('to');
    expect(word!.querySelector('svg')).toBeNull();
    expect(document.querySelectorAll('[data-slot="otp-input-group"]')).toHaveLength(3);
    expect(slots()).toHaveLength(4);
  });

  it('takes letters and digits with the alphanumeric pattern, and only what a regular expression accepts', async () => {
    const user = userEvent.setup();
    await render(
      `${code('pattern="alphanumeric"')}
       <div t0OTPInput aria-label="Hex" [maxLength]="4" [pattern]="hex"><ng-template><div t0OTPInputGroup>${slotsOf(4)}</div></ng-template></div>`,
      { imports, componentProperties: { hex: /[0-9a-f]/ } },
    );
    await user.type(box(), 'a1-b');
    expect(box()).toHaveValue('a1b');
    expect(box()).toHaveAttribute('inputmode', 'text');
    await user.type(box('Hex'), 'fz0');
    expect(box('Hex')).toHaveValue('f0');
  });

  it('keeps the code when a change is canceled', async () => {
    const user = userEvent.setup();
    await render(code('defaultValue="1" (beforeValueChange)="before($event)"'), {
      imports,
      componentProperties: { before: (change: OTPInputValueChange) => change.value.length > 2 && change.cancel() },
    });
    box().focus();
    await user.keyboard('{End}23');
    expect(box()).toHaveValue('12');
    expect(shown()).toEqual(['1', '2', '', '']);
  });

  it('follows a controlled value, and a controller reads and focuses it', async () => {
    const controller = createOTPInputController();
    const { rerender } = await render(code('[value]="value" [controller]="controller"'), {
      imports,
      componentProperties: { value: '48', controller },
    });
    expect(shown()).toEqual(['4', '8', '', '']);
    await rerender({ componentProperties: { value: '4821', controller } });
    expect(shown()).toEqual(['4', '8', '2', '1']);
    expect(controller.getValue()).toBe('4821');
    controller.focus();
    expect(box()).toHaveFocus();
  });

  it('cannot be focused or typed into when disabled, and keeps its code when read-only', async () => {
    const user = userEvent.setup();
    await render(
      `${code('defaultValue="12" disabled')}
       <div t0OTPInput aria-label="Serial" [maxLength]="4" defaultValue="73" readOnly><ng-template><div t0OTPInputGroup>${slotsOf(4)}</div></ng-template></div>`,
      { imports },
    );
    expect(box()).toBeDisabled();
    expect(box().closest('[data-slot="otp-input"]')).toHaveAttribute('data-disabled');
    await user.tab();
    expect(box('Serial')).toHaveFocus();
    expect(box('Serial')).toHaveAttribute('readonly');
    await user.keyboard('{End}5{Backspace}');
    expect(box('Serial')).toHaveValue('73');
  });

  it('submits the code under its name, and a form reset returns it to the first value', async () => {
    const user = userEvent.setup();
    await render(`<form>${code('name="code" defaultValue="12" required')}<button type="reset">Reset</button></form>`, { imports });
    const formElement = document.querySelector('form')!;
    expect(new FormData(formElement).get('code')).toBe('12');
    expect(box()).toBeRequired();
    box().focus();
    await user.keyboard('{End}34');
    expect(new FormData(formElement).get('code')).toBe('1234');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(shown()).toEqual(['1', '2', '', '']);
  });

  it('takes its name and description from its field, is marked invalid with it, and focuses on a label click', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Field [invalid]="true">
        <label t0FieldLabel>Verification code</label>
        ${code().replace('aria-label="Code"', '')}
        <p t0FieldDescription>Sent to your phone.</p>
      </div>`,
      { imports: [...imports, Field, FieldLabel, FieldDescription] },
    );
    const field = box('Verification code');
    expect(field).toHaveAccessibleDescription('Sent to your phone.');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    await user.click(screen.getByText('Verification code'));
    expect(field).toHaveFocus();
  });

  it('takes its name and description from the ids of other elements', async () => {
    await render(
      `<h2 id="title">Door PIN</h2><p id="hint">Four digits.</p>${code('aria-labelledby="title" aria-describedby="hint"').replace('aria-label="Code"', '')}`,
      { imports },
    );
    expect(box('Door PIN')).toHaveAccessibleDescription('Four digits.');
  });

  it('lets a user class win on the root, a group, a slot and a separator', async () => {
    await render(
      `<div t0OTPInput aria-label="Code" [maxLength]="2" class="gap-4">
        <ng-template>
          <div t0OTPInputGroup class="rounded-none"><div t0OTPInputSlot [index]="0" class="size-10"></div></div>
          <div t0OTPInputSeparator class="hidden"></div>
        </ng-template>
      </div>`,
      { imports },
    );
    const root = document.querySelector('[t0OTPInput]')!;
    expect(root).toHaveClass('gap-4', 'flex');
    expect(root).not.toHaveClass('gap-2');
    expect(document.querySelector('[data-slot="otp-input-group"]')).toHaveClass('rounded-none');
    expect(document.querySelector('[data-slot="otp-input-group"]')).not.toHaveClass('rounded-lg');
    expect(slots()[0]).toHaveClass('size-10');
    expect(slots()[0]).not.toHaveClass('size-8');
    expect(document.querySelector('[data-slot="otp-input-separator"]')).toHaveClass('hidden');
    expect(document.querySelector('[data-slot="otp-input-separator"]')).not.toHaveClass('flex');
  });

  it('exposes the state of the ui-sdk root', async () => {
    const { fixture } = await render(`<div t0OTPInput #otp="t0OTPInput" aria-label="Code" [maxLength]="2" defaultValue="12"></div>{{ otp.state().complete }}`, {
      imports,
    });
    expect(fixture.nativeElement).toHaveTextContent('true');
  });

  describe('with Signal Forms', () => {
    it('follows the form, the form follows it, and a canceled change stays out', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      expect(shown()).toEqual(['1', '2', '', '']);
      box().focus();
      await user.keyboard('{End}3');
      expect(host.model().code).toBe('123');
      host.model.update((value) => ({ ...value, code: '90' }));
      await fixture.whenStable();
      expect(shown()).toEqual(['9', '0', '', '']);
      host.refuse = true;
      await user.keyboard('{End}5');
      expect(host.model().code).toBe('90');
      expect(shown()).toEqual(['9', '0', '', '']);
    });

    it('takes the disabled state from the form, and marks the field touched when focus leaves', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      expect(host.signIn.code().touched()).toBe(false);
      await user.tab();
      await user.tab();
      expect(host.signIn.code().touched()).toBe(true);
      host.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      expect(box()).toBeDisabled();
    });
  });

  describe('for an agent', () => {
    it('is one named entry that never shows its code, and an agent fills and clears it', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      expect(entries().map((entry) => [entry.component, entry.label, entry['value'], entry.actions])).toEqual([
        ['otp-input', 'Code', '[redacted]', ['setValue', 'clear']],
      ]);

      const fill = await agent.act({ steps: [{ ref: 'Code', action: 'setValue', args: ['4821'] }] });
      expect(fill.ok, fill.error?.message).toBe(true);
      expect(box()).toHaveValue('4821');
      expect(shown()).toEqual(['4', '8', '2', '1']);
      expect(host.model().code).toBe('4821');
      expect(host.sources).toEqual(['imperative:agent']);

      const clear = await agent.act({ steps: [{ ref: 'Code', action: 'clear' }] });
      expect(clear.ok, clear.error?.message).toBe(true);
      expect(box()).toHaveValue('');
      expect(host.model().code).toBe('');

      // The app refuses the next change, whoever asks.
      host.refuse = true;
      await agent.act({ steps: [{ ref: 'Code', action: 'setValue', args: ['1111'] }] });
      expect(box()).toHaveValue('');
      expect(host.model().code).toBe('');
      await user.type(box(), '2');
      expect(box()).toHaveValue('');
    });
  });
});

describe('OTPInput shake', () => {
  const part = () => box().closest('[t0OTPInput]')!;
  const setUp = (shake: boolean | number) => render(code('[shake]="shake"'), { imports, componentProperties: { shake } });
  const ended = (name: string) => Object.assign(new Event('animationend', { bubbles: true }), { animationName: name });

  it('is off at the first render, whatever its value, and on after each new count', async () => {
    const { rerender } = await setUp(3);
    expect(part()).not.toHaveAttribute('data-shake');
    await rerender({ componentProperties: { shake: 4 } });
    expect(part()).toHaveAttribute('data-shake');
    part().dispatchEvent(ended('motion-pop'));
    expect(part()).toHaveAttribute('data-shake');
    part().dispatchEvent(ended('motion-shake'));
    expect(part()).not.toHaveAttribute('data-shake');
    await rerender({ componentProperties: { shake: 4 } });
    expect(part()).not.toHaveAttribute('data-shake');
    await rerender({ componentProperties: { shake: 5 } });
    expect(part()).toHaveAttribute('data-shake');
  });

  it('takes a boolean, and does nothing when it goes back to false or to 0', async () => {
    const { rerender } = await setUp(false);
    for (const [shake, on] of [[true, true], [false, false], [1, true], [0, false]] as const) {
      part().dispatchEvent(ended('motion-shake'));
      await rerender({ componentProperties: { shake } });
      expect(part().hasAttribute('data-shake')).toBe(on);
    }
  });
});

describe('OTPInputSlot character', () => {
  const pops = () => slots().map((slot) => slot.querySelector('span')?.classList.contains('motion-pop') ?? null);

  it('pops when it is typed or replaced, and not when it is there at the first render', async () => {
    const user = userEvent.setup();
    await render(code('defaultValue="12"'), { imports });
    expect(pops()).toEqual([false, false, null, null]);
    box().focus();
    await user.keyboard('{End}3');
    expect(pops()).toEqual([false, false, true, null]);
    await user.keyboard('{Home}9');
    expect(shown()).toEqual(['9', '2', '3', '']);
    expect(pops()).toEqual([true, false, true, null]);
  });
});
