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
});
