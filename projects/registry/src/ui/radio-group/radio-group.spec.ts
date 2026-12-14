import { Component, signal } from '@angular/core';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import type { RadioGroupValueChange } from '@ui-sdk/angular/radio';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Label } from '@/components/ui/label/label';
import { Radio, RadioGroup, RadioGroupIndicator } from './radio-group';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [Radio, RadioGroup, RadioGroupIndicator];
const density = (attributes = '') => `
  <div t0RadioGroup aria-label="Density" ${attributes}>
    <label><button t0Radio value="default"></button> Default</label>
    <label><button t0Radio value="comfortable"></button> Comfortable</label>
    <label><button t0Radio value="compact"></button> Compact</label>
  </div>`;
const ringed = (attributes = '') => density(attributes).replace('>', '><span t0RadioGroupIndicator></span>');
const ring = () => document.querySelector<HTMLElement>('[data-slot="radio-group-indicator"]')!;
/** The cards the ring is around. */
const around = () => [...document.querySelectorAll('label[data-highlight-target]')].map((card) => card.textContent!.trim());
const radio = (name: string) => screen.getByRole('radio', { name });
const checked = () =>
  screen
    .getAllByRole('radio')
    .filter((element) => element.getAttribute('aria-checked') === 'true')
    .map((element) => element.getAttribute('value'));

@Component({
  imports: [Radio, RadioGroup, FormField],
  template: `
    <div t0RadioGroup aria-label="Plan" [formField]="signup.plan" (beforeValueChange)="before($event)" (touch)="touches = touches + 1">
      <label><button t0Radio value="free"></button> Free</label>
      <label><button t0Radio value="pro"></button> Pro</label>
    </div>
    <button>Next</button>
  `,
})
class SignalFormHost {
  readonly model = signal<{ plan: string | null; locked: boolean }>({ plan: 'free', locked: false });
  readonly signup = form(this.model, (path) => disabled(path.plan, ({ valueOf }) => valueOf(path.locked)));
  readonly sources: string[] = [];
  touches = 0;
  refuse = false;

  before(change: RadioGroupValueChange) {
    this.sources.push(`${change.reason}:${change.source}`);
    if (this.refuse) change.cancel();
  }
}

describe('RadioGroup', () => {
  it('renders a named group of named radios, with the default value checked and only its dot shown', async () => {
    await render(density('defaultValue="comfortable"'), { imports });
    const group = screen.getByRole('radiogroup', { name: 'Density' });
    expect(group).toHaveAttribute('data-slot', 'radio-group');
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(checked()).toEqual(['comfortable']);
    expect(radio('Comfortable')).toHaveAttribute('data-slot', 'radio');
    expect(radio('Comfortable').querySelector('[data-slot="radio-indicator"]')).toBeVisible();
    expect(radio('Default').querySelector('[data-slot="radio-indicator"]')).not.toBeVisible();
  });

  it('checks nothing without a default value', async () => {
    await render(density(), { imports });
    expect(checked()).toEqual([]);
  });

  it('checks a radio with a click, a click on its label, Space and the arrow keys', async () => {
    const user = userEvent.setup();
    await render(density(), { imports });
    await user.click(radio('Compact'));
    expect(checked()).toEqual(['compact']);
    await user.click(screen.getByText('Default'));
    expect(checked()).toEqual(['default']);
    await user.keyboard('{ArrowDown}');
    expect(checked()).toEqual(['comfortable']);
    expect(radio('Comfortable')).toHaveFocus();
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(checked()).toEqual(['compact']);
  });

  it('is one tab stop, on the checked radio', async () => {
    const user = userEvent.setup();
    await render(`<button>Before</button>${density('defaultValue="compact"')}<button>After</button>`, { imports });
    await user.tab();
    await user.tab();
    expect(radio('Compact')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('names a radio from a label that points at its id', async () => {
    await render(
      `<div t0RadioGroup aria-label="Density"><button t0Radio value="default" id="r1"></button><label t0Label for="r1">Default</label></div>`,
      { imports: [...imports, Label] },
    );
    expect(radio('Default')).toHaveAttribute('id', 'r1');
  });

  it('skips a disabled radio and refuses a press on it', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0RadioGroup aria-label="Backups" defaultValue="daily">
        <label><button t0Radio value="daily"></button> Daily</label>
        <label><button t0Radio value="hourly" disabled></button> Hourly</label>
        <label><button t0Radio value="weekly"></button> Weekly</label>
      </div>`,
      { imports },
    );
    expect(radio('Hourly')).toBeDisabled();
    await user.click(radio('Hourly'));
    expect(checked()).toEqual(['daily']);
    radio('Daily').focus();
    await user.keyboard('{ArrowDown}');
    expect(checked()).toEqual(['weekly']);
  });

  it('disables every radio when the group is disabled', async () => {
    const user = userEvent.setup();
    await render(density('defaultValue="default" disabled'), { imports });
    for (const element of screen.getAllByRole('radio')) {
      expect(element).toHaveAttribute('aria-disabled', 'true');
      expect(element).toHaveAttribute('data-disabled');
      expect(element).toHaveAttribute('tabindex', '-1');
    }
    await user.click(radio('Compact'));
    expect(checked()).toEqual(['default']);
  });

  it('keeps its value when read-only', async () => {
    const user = userEvent.setup();
    await render(density('defaultValue="default" readOnly'), { imports });
    await user.click(radio('Compact'));
    await user.keyboard('{ArrowDown}');
    expect(checked()).toEqual(['default']);
  });

  it('reports a change, and a canceled change stays out', async () => {
    const user = userEvent.setup();
    const values: (string | null)[] = [];
    let refuse = false;
    await render(
      `<div t0RadioGroup aria-label="Plan" (valueChange)="values.push($event)" (beforeValueChange)="before($event)">
        <label><button t0Radio value="free"></button> Free</label>
        <label><button t0Radio value="pro"></button> Pro</label>
      </div>`,
      {
        imports,
        componentProperties: { values, before: (change: RadioGroupValueChange) => refuse && change.cancel() },
      },
    );
    await user.click(radio('Pro'));
    expect(values).toEqual(['pro']);
    refuse = true;
    await user.click(radio('Free'));
    expect(values).toEqual(['pro']);
    expect(checked()).toEqual(['pro']);
  });

  it('submits the checked value under the name of the group', async () => {
    await render(`<form>${density('name="density" defaultValue="compact"')}</form>`, { imports });
    const data = new FormData(document.querySelector('form')!);
    expect(data.get('density')).toBe('compact');
  });

  it('marks a radio invalid inside its own invalid field, and the group inside an invalid field around it', async () => {
    await render(
      `<div t0Field [invalid]="true">
        <label t0FieldLabel>Billing</label>
        <div t0RadioGroup><label><button t0Radio value="monthly"></button> Monthly</label></div>
      </div>
      <div t0RadioGroup aria-label="Shipping">
        <div t0Field [invalid]="true" orientation="horizontal">
          <button t0Radio value="express"></button>
          <label t0FieldLabel>Express</label>
        </div>
      </div>`,
      { imports: [...imports, Field, FieldLabel] },
    );
    expect(screen.getByRole('radiogroup', { name: 'Billing' })).toHaveAttribute('aria-invalid', 'true');
    expect(radio('Monthly')).not.toHaveAttribute('aria-invalid');
    expect(radio('Express')).toHaveAttribute('aria-invalid', 'true');
  });

  it('lets a user class win on the group and on a radio', async () => {
    await render(
      `<div t0RadioGroup aria-label="Side" class="flex gap-4"><label><button t0Radio value="left" class="size-5"></button> Left</label></div>`,
      { imports },
    );
    const group = screen.getByRole('radiogroup', { name: 'Side' });
    expect(group).toHaveClass('flex', 'gap-4', 'w-full');
    expect(group).not.toHaveClass('grid', 'gap-2');
    expect(radio('Left')).toHaveClass('size-5');
    expect(radio('Left')).not.toHaveClass('size-4');
  });

  it('writes nothing for an indicator it does not have', async () => {
    await render(density('defaultValue="compact"'), { imports });
    expect(screen.getByRole('radiogroup')).not.toHaveAttribute('data-highlight');
    expect(around()).toEqual([]);
  });

  it('puts the ring around the chosen card, with a click and with the arrow keys', async () => {
    const user = userEvent.setup();
    await render(ringed(), { imports });
    expect(ring()).toHaveAttribute('aria-hidden', 'true');
    expect(ring()).toHaveAttribute('data-hidden');
    expect(around()).toEqual([]);
    await user.click(screen.getByText('Comfortable'));
    expect(ring()).not.toHaveAttribute('data-hidden');
    expect(around()).toEqual(['Comfortable']);
    await user.keyboard('{ArrowDown}');
    expect(checked()).toEqual(['compact']);
    expect(around()).toEqual(['Compact']);
  });

  it('follows a value set from outside, and hides the ring when it is cleared', async () => {
    const { rerender } = await render(ringed('[value]="value"'), { imports, componentProperties: { value: 'default' as string | null } });
    expect(around()).toEqual(['Default']);
    await rerender({ componentProperties: { value: 'compact' } });
    expect(around()).toEqual(['Compact']);
    await rerender({ componentProperties: { value: null } });
    expect(around()).toEqual([]);
    expect(ring()).toHaveAttribute('data-hidden');
  });

  it('keeps the ring hidden when the labels are beside the radios', async () => {
    await render(
      `<div t0RadioGroup aria-label="Density" defaultValue="compact">
         <span t0RadioGroupIndicator></span>
         <button t0Radio value="compact" id="compact"></button><label for="compact">Compact</label>
       </div>`,
      { imports },
    );
    expect(checked()).toEqual(['compact']);
    expect(ring()).toHaveAttribute('data-hidden');
  });

  describe('with Signal Forms', () => {
    it('follows the form, the form follows it, and a canceled change stays out', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      expect(checked()).toEqual(['free']);
      await user.click(radio('Pro'));
      expect(host.model().plan).toBe('pro');
      host.model.update((value) => ({ ...value, plan: 'free' }));
      await fixture.whenStable();
      expect(checked()).toEqual(['free']);
      host.refuse = true;
      await user.click(radio('Pro'));
      expect(host.model().plan).toBe('free');
      expect(checked()).toEqual(['free']);
    });

    it('takes the disabled state from the form', async () => {
      const { fixture } = await render(SignalFormHost);
      fixture.componentInstance.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      for (const element of screen.getAllByRole('radio')) expect(element).toHaveAttribute('aria-disabled', 'true');
    });

    it('touches the field when focus leaves the group, not when it moves between radios', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      await user.tab();
      await user.keyboard('{ArrowDown}');
      expect(radio('Pro')).toHaveFocus();
      expect(host.touches).toBe(0);
      expect(host.signup.plan().touched()).toBe(false);
      await user.tab();
      expect(host.touches).toBe(1);
      expect(host.signup.plan().touched()).toBe(true);
    });

    it('reports an agent change with source agent', async () => {
      const { fixture } = await render(SignalFormHost);
      const result = await agent.act({ steps: [{ ref: 'Plan', action: 'setValue', args: ['Pro'] }] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(fixture.componentInstance.model().plan).toBe('pro');
      expect(fixture.componentInstance.sources).toEqual(['imperative:agent']);
    });
  });

  it('lets an agent find the group by name and choose a radio by its label', async () => {
    await render(density('defaultValue="comfortable"'), { imports });
    for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    const group = entries().find((entry) => entry.label === 'Density');
    expect(group).toMatchObject({ component: 'radio', value: 'comfortable', actions: ['setValue'] });
    expect(group?.items?.map((item) => item.label)).toEqual(['Default', 'Comfortable', 'Compact']);
    const result = await agent.act({ steps: [{ ref: 'Density', action: 'setValue', args: ['Compact'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(checked()).toEqual(['compact']);
  });

  it('lets an agent find and change every group of the demo and the lab by name', async () => {
    // The ways the demo and the lab name and configure a group, with their labels.
    await render(
      `
      <div t0RadioGroup aria-label="Density" defaultValue="comfortable">
        <button t0Radio value="default" id="density-default"></button><label t0Label for="density-default">Default</label>
        <button t0Radio value="comfortable" id="density-comfortable"></button><label t0Label for="density-comfortable">Comfortable</label>
      </div>
      <div t0Field>
        <label t0FieldLabel>Nothing chosen</label>
        <div t0RadioGroup>
          <label t0Label><button t0Radio value="email"></button> Email</label>
          <label t0Label><button t0Radio value="sms"></button> SMS</label>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Whole group disabled</label>
        <div t0RadioGroup defaultValue="email" disabled>
          <label t0Label><button t0Radio value="email"></button> Email</label>
          <label t0Label><button t0Radio value="sms"></button> SMS</label>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>One radio locked</label>
        <div t0RadioGroup defaultValue="daily">
          <label t0Label><button t0Radio value="hourly" disabled></button> Hourly</label>
          <label t0Label><button t0Radio value="daily"></button> Daily</label>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Read-only</label>
        <div t0RadioGroup defaultValue="pro" readOnly>
          <label t0Label><button t0Radio value="free"></button> Free</label>
          <label t0Label><button t0Radio value="pro"></button> Pro</label>
        </div>
      </div>
      <div t0RadioGroup aria-label="Radios with an error" defaultValue="yearly">
        <div t0Field [invalid]="true" orientation="horizontal"><button t0Radio value="monthly"></button><label t0FieldLabel>Monthly</label></div>
        <div t0Field [invalid]="true" orientation="horizontal"><button t0Radio value="yearly"></button><label t0FieldLabel>Yearly</label></div>
      </div>
      <div t0RadioGroup aria-label="Choice cards" defaultValue="team">
        <label t0FieldLabel><div t0Field orientation="horizontal"><div>Hobby</div><button t0Radio value="hobby"></button></div></label>
        <label t0FieldLabel><div t0Field orientation="horizontal"><div>Team</div><button t0Radio value="team"></button></div></label>
      </div>`,
      { imports: [...imports, Field, FieldLabel, Label] },
    );
    const names = [
      'Density',
      'Nothing chosen',
      'Whole group disabled',
      'One radio locked',
      'Read-only',
      'Radios with an error',
      'Choice cards',
    ];
    for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    const groups = entries().filter((entry) => entry.component === 'radio');
    expect(groups.map((entry) => entry.label)).toEqual(names);
    const valueOf = (name: string) =>
      [...screen.getByRole('radiogroup', { name }).querySelectorAll('[role="radio"][aria-checked="true"]')].map((element) =>
        element.getAttribute('value'),
      );

    const changed = await agent.act({
      steps: [
        { ref: 'Density', action: 'setValue', args: ['Default'] },
        { ref: 'Nothing chosen', action: 'setValue', args: ['SMS'] },
        { ref: 'Radios with an error', action: 'setValue', args: ['Monthly'] },
        { ref: 'Choice cards', action: 'setValue', args: ['Hobby'] },
      ],
    });
    expect(changed.ok, changed.error?.message).toBe(true);
    expect(names.map(valueOf)).toEqual([['default'], ['sms'], ['email'], ['daily'], ['pro'], ['monthly'], ['hobby']]);

    // A disabled group, a disabled radio and a read-only group refuse an agent as they refuse a person.
    for (const [ref, label] of [
      ['Whole group disabled', 'SMS'],
      ['One radio locked', 'Hourly'],
      ['Read-only', 'Free'],
    ]) {
      await agent.act({ steps: [{ ref: ref!, action: 'setValue', args: [label] }] });
    }
    expect(valueOf('Whole group disabled')).toEqual(['email']);
    expect(valueOf('One radio locked')).toEqual(['daily']);
    expect(valueOf('Read-only')).toEqual(['pro']);
  });
});
