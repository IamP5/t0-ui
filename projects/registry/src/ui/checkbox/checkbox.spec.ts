import { Component, signal } from '@angular/core';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import type { CheckboxCheckedChange } from '@ui-sdk/angular/checkbox';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Checkbox } from './checkbox';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

@Component({
  imports: [Checkbox, FormField],
  template: `<label><button t0Checkbox [formField]="signup.terms" (beforeCheckedChange)="before($event)"></button> Accept terms</label>`,
})
class SignalFormHost {
  readonly model = signal({ terms: false, locked: false });
  readonly signup = form(this.model, (path) =>
    disabled(path.terms, ({ valueOf }) => valueOf(path.locked)),
  );
  readonly sources: string[] = [];
  refuse = false;

  before(change: CheckboxCheckedChange) {
    this.sources.push(`${change.reason}:${change.source}`);
    if (this.refuse) change.cancel();
  }
}

type CheckedState = boolean | 'indeterminate';

describe('Checkbox', () => {
  it('renders a named checkbox, unchecked, with its indicator hidden', async () => {
    await render(`<label><button t0Checkbox></button> Accept terms</label>`, { imports: [Checkbox] });
    const box = screen.getByRole('checkbox', { name: 'Accept terms' });
    expect(box).toHaveAttribute('aria-checked', 'false');
    expect(box).toHaveAttribute('data-slot', 'checkbox');
    expect(box.querySelector('[data-slot="checkbox-indicator"]')).not.toBeVisible();
  });

  it('toggles with Space, a click and a click on its label', async () => {
    const user = userEvent.setup();
    await render(`<label><button t0Checkbox></button> Accept terms</label>`, { imports: [Checkbox] });
    const box = screen.getByRole('checkbox', { name: 'Accept terms' });
    box.focus();
    await user.keyboard(' ');
    expect(box).toHaveAttribute('aria-checked', 'true');
    expect(box.querySelector('[data-slot="checkbox-indicator"]')).toBeVisible();
    await user.click(box);
    expect(box).toHaveAttribute('aria-checked', 'false');
    await user.click(screen.getByText('Accept terms'));
    expect(box).toHaveAttribute('aria-checked', 'true');
  });

  it('shows the mixed state', async () => {
    await render(`<label><button t0Checkbox defaultChecked="indeterminate"></button> All</label>`, {
      imports: [Checkbox],
    });
    const box = screen.getByRole('checkbox', { name: 'All' });
    expect(box).toHaveAttribute('aria-checked', 'mixed');
    expect(box).toHaveAttribute('data-indeterminate');
  });

  it('keeps the mark it had while it leaves', async () => {
    const template = `<label><button t0Checkbox [checked]="checked"></button> All</label>`;
    const { rerender } = await render(template, { imports: [Checkbox], componentProperties: { checked: 'indeterminate' as CheckedState } });
    const box = screen.getByRole('checkbox', { name: 'All' });
    const marks = () => [...box.querySelectorAll('svg')].map((svg) => (svg.matches('.lucide-minus') ? 'dash' : 'check'));
    const show = async (checked: CheckedState) => {
      await rerender({ componentProperties: { checked } });
      return marks();
    };
    expect(marks()).toEqual(['dash']);
    expect(await show(false)).toEqual(['dash']);
    expect(await show(true)).toEqual(['check']);
    expect(await show(false)).toEqual(['check']);
    expect(await show('indeterminate')).toEqual(['dash']);
  });

  it('ignores presses while disabled', async () => {
    const user = userEvent.setup();
    await render(`<label><button t0Checkbox disabled></button> Locked</label>`, { imports: [Checkbox] });
    const box = screen.getByRole('checkbox', { name: 'Locked' });
    expect(box).toBeDisabled();
    await user.click(box);
    expect(box).toHaveAttribute('aria-checked', 'false');
  });

  it('reads as invalid inside an invalid field', async () => {
    await render(
      `<div t0Field [invalid]="true"><button t0Checkbox></button><label t0FieldLabel>Terms</label></div>`,
      { imports: [Checkbox, Field, FieldLabel] },
    );
    expect(screen.getByRole('checkbox', { name: 'Terms' })).toHaveAttribute('aria-invalid', 'true');
  });

  it('lets a user class win', async () => {
    await render(`<label><button t0Checkbox class="size-6 rounded-full"></button> Big</label>`, {
      imports: [Checkbox],
    });
    const box = screen.getByRole('checkbox', { name: 'Big' });
    expect(box).toHaveClass('size-6', 'rounded-full');
    expect(box).not.toHaveClass('size-4');
  });

  describe('with Signal Forms', () => {
    it('follows the form, the form follows it, and a canceled change stays out', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      const box = screen.getByRole('checkbox', { name: 'Accept terms' });
      await user.click(box);
      expect(host.model().terms).toBe(true);
      host.model.update((value) => ({ ...value, terms: false }));
      await fixture.whenStable();
      expect(box).toHaveAttribute('aria-checked', 'false');
      host.refuse = true;
      await user.click(box);
      expect(host.model().terms).toBe(false);
      expect(box).toHaveAttribute('aria-checked', 'false');
    });

    it('takes the disabled state from the form', async () => {
      const { fixture } = await render(SignalFormHost);
      fixture.componentInstance.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      expect(screen.getByRole('checkbox', { name: 'Accept terms' })).toBeDisabled();
    });

    it('reports an agent change with source agent', async () => {
      const { fixture } = await render(SignalFormHost);
      const result = await agent.act({ steps: [{ ref: 'Accept terms', action: 'toggle' }] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(fixture.componentInstance.model().terms).toBe(true);
      expect(fixture.componentInstance.sources).toEqual(['imperative:agent']);
    });
  });

  it('lets an agent find and check it by name', async () => {
    await render(`<label><button t0Checkbox></button> Subscribe</label>`, { imports: [Checkbox] });
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const result = await agent.act({ steps: [{ ref: 'Subscribe', action: 'toggle' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('checkbox', { name: 'Subscribe' })).toHaveAttribute('aria-checked', 'true');
  });

  it('lets an agent find and change every checkbox of the demo and the lab by name', async () => {
    // The ways the demo and the lab name and configure a checkbox, with their labels.
    await render(
      `
      <div t0Field orientation="horizontal">
        <button t0Checkbox id="terms"></button>
        <label for="terms">Accept terms and conditions</label>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Checkbox defaultChecked></button>
        <label t0FieldLabel>Agree to the privacy policy</label>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Checkbox disabled></button>
        <label t0FieldLabel>Enable notifications</label>
      </div>
      <label t0FieldLabel>
        <div t0Field orientation="horizontal"><button t0Checkbox></button> Send a weekly digest</div>
      </label>
      <label><button t0Checkbox defaultChecked="indeterminate"></button> Mixed</label>
      <label><button t0Checkbox defaultChecked readOnly></button> Read-only</label>
      <label><button t0Checkbox required></button> Required</label>
      <div t0Field [invalid]="true" orientation="horizontal">
        <button t0Checkbox></button>
        <label t0FieldLabel>Invalid</label>
      </div>`,
      { imports: [Checkbox, Field, FieldLabel] },
    );
    const names = [
      'Accept terms and conditions',
      'Agree to the privacy policy',
      'Enable notifications',
      'Send a weekly digest',
      'Mixed',
      'Read-only',
      'Required',
      'Invalid',
    ];
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const boxes = entries.filter((entry) => entry.component === 'checkbox');
    expect(boxes.map((entry) => entry.label)).toEqual(names);
    const checked = (name: string) => screen.getByRole('checkbox', { name }).getAttribute('aria-checked');

    const changed = await agent.act({
      steps: [
        { ref: 'Accept terms and conditions', action: 'setChecked', args: [true] },
        { ref: 'Agree to the privacy policy', action: 'setChecked', args: [false] },
        { ref: 'Send a weekly digest', action: 'toggle' },
        { ref: 'Mixed', action: 'toggle' },
        { ref: 'Required', action: 'setChecked', args: [true] },
        { ref: 'Invalid', action: 'setChecked', args: [true] },
      ],
    });
    expect(changed.ok, changed.error?.message).toBe(true);
    expect(names.map(checked)).toEqual(['true', 'false', 'false', 'true', 'true', 'true', 'true', 'true']);

    // A disabled and a read-only checkbox refuse an agent as they refuse a person.
    for (const ref of ['Enable notifications', 'Read-only']) {
      await agent.act({ steps: [{ ref, action: 'toggle' }] });
    }
    expect(checked('Enable notifications')).toBe('false');
    expect(checked('Read-only')).toBe('true');
  });
});
