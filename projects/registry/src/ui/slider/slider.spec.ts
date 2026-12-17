import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import type { SliderValueChange, SliderValueCommit } from '@ui-sdk/angular/slider';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Slider, SliderHistogram, SliderTooltip } from './slider';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const thumb = (name: string) => screen.getByRole<HTMLInputElement>('slider', { name });

@Component({
  imports: [Slider, FormField],
  template: `<div t0Slider aria-label="Volume" [formField]="settings.volume" (beforeValueChange)="before($event)"></div>`,
})
class SignalFormHost {
  readonly model = signal<{ volume: number | number[]; locked: boolean }>({ volume: 20, locked: false });
  readonly settings = form(this.model, (path) => disabled(path.volume, ({ valueOf }) => valueOf(path.locked)));
  readonly changes: Pick<SliderValueChange, 'value' | 'reason' | 'source'>[] = [];
  refuse = false;

  before(change: SliderValueChange) {
    this.changes.push({ value: change.value, reason: change.reason, source: change.source });
    if (this.refuse) change.cancel();
  }
}

describe('Slider', () => {
  it('draws one named thumb for a single value, with its control, track and indicator', async () => {
    const { container } = await render(`<div t0Slider aria-label="Volume" [defaultValue]="[75]"></div>`, {
      imports: [Slider],
    });
    expect(thumb('Volume')).toHaveValue('75');
    expect(screen.getAllByRole('slider')).toHaveLength(1);
    const slider = container.querySelector('[data-slot="slider"]')!;
    expect(slider).toHaveAttribute('data-orientation', 'horizontal');
    // The name is on the thumb, so the group around one thumb does not repeat it.
    expect(slider).not.toHaveAttribute('aria-label');
    for (const slot of ['slider-control', 'slider-track', 'slider-indicator', 'slider-thumb']) {
      expect(slider.querySelector(`[data-slot="${slot}"]`), slot).toBeInTheDocument();
    }
  });

  it('has one thumb at the minimum when no value is given', async () => {
    await render(`<div t0Slider aria-label="Volume" [min]="10"></div>`, { imports: [Slider] });
    expect(thumb('Volume')).toHaveValue('10');
  });

  it('moves with the arrow keys, Page Up, Home and End, and reports each change and one commit per key', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const commits: SliderValueCommit['value'][] = [];
    await render(
      `<div t0Slider aria-label="Volume" [defaultValue]="50" (valueChange)="change($event)" (valueCommit)="commits.push($event.value)"></div>`,
      { imports: [Slider], componentProperties: { change, commits } },
    );
    const volume = thumb('Volume');
    volume.focus();
    await user.keyboard('{ArrowRight}');
    expect(volume).toHaveValue('51');
    expect(change).toHaveBeenLastCalledWith(51);
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(volume).toHaveValue('49');
    await user.keyboard('{PageUp}');
    expect(volume).toHaveValue('59');
    await user.keyboard('{End}');
    expect(volume).toHaveValue('100');
    await user.keyboard('{Home}');
    expect(volume).toHaveValue('0');
    expect(commits).toEqual([51, 50, 49, 59, 100, 0]);
  });

  it('nudges a thumb that a key pushes against its end, and springs it back, with the value where it was', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const { container } = await render(`<div t0Slider aria-label="Volume" [defaultValue]="100" (valueChange)="change($event)"></div>`, {
      imports: [Slider],
      componentProperties: { change },
    });
    const host = container.querySelector<HTMLElement>('[data-slot="slider"]')!;
    const drawn = container.querySelector<HTMLElement>('[data-slot="slider-thumb"]')!;
    await user.click(thumb('Volume'));
    change.mockClear();
    await user.keyboard('{End}');
    expect(host).toHaveAttribute('data-settling');
    await vi.waitFor(() => expect(drawn.style.transform).toMatch(/^translateX\(\d/));
    await vi.waitFor(() => expect(host).not.toHaveAttribute('data-settling'), { timeout: 3000 });
    expect(drawn.style.transform).toBe('');
    expect(host.style.getPropertyValue('--slider-shift-end')).toBe('');
    expect(thumb('Volume')).toHaveValue('100');
    expect(change).not.toHaveBeenCalled();
    // A key that moves the thumb does not nudge it.
    await user.keyboard('{ArrowLeft}');
    expect(thumb('Volume')).toHaveValue('99');
    expect(host).not.toHaveAttribute('data-settling');
  });

  it('does not nudge without motion', async () => {
    const user = userEvent.setup();
    const { container } = await render(`<div style="--motion-movement: 0"><div t0Slider aria-label="Volume" [defaultValue]="0"></div></div>`, { imports: [Slider] });
    const host = container.querySelector<HTMLElement>('[data-slot="slider"]')!;
    await user.click(thumb('Volume'));
    await user.keyboard('{Home}{ArrowLeft}');
    expect(host).not.toHaveAttribute('data-settling');
    expect(container.querySelector<HTMLElement>('[data-slot="slider-thumb"]')!.style.transform).toBe('');
    expect(thumb('Volume')).toHaveValue('0');
  });

  it('lets a finger that goes up or down scroll the page from a horizontal slider, and not from a vertical one', async () => {
    const { container } = await render(
      `<div t0Slider aria-label="Volume"></div><div t0Slider aria-label="Bass" orientation="vertical"></div>`,
      { imports: [Slider] },
    );
    const [across, up] = [...container.querySelectorAll('[data-slot="slider-control"]')];
    expect(across!.className).toContain('data-[orientation=horizontal]:touch-pan-y!');
    expect(across).toHaveAttribute('data-orientation', 'horizontal');
    expect(up).toHaveAttribute('data-orientation', 'vertical');
  });

  it('draws a thumb per value of a range, names each from thumbLabels and the group from aria-label', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Slider aria-label="Price" [thumbLabels]="['Minimum price', 'Maximum price']" [defaultValue]="[20, 22]"></div>`,
      { imports: [Slider] },
    );
    expect(screen.getByRole('group', { name: 'Price' })).toHaveAttribute('data-slot', 'slider');
    const low = thumb('Minimum price');
    const high = thumb('Maximum price');
    expect([low.value, high.value]).toEqual(['20', '22']);
    low.focus();
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    // A thumb stops at its neighbour.
    expect([low.value, high.value]).toEqual(['22', '22']);
    await user.tab();
    expect(high).toHaveFocus();
  });

  it('adds and removes thumbs when a controlled value changes shape', async () => {
    @Component({
      imports: [Slider],
      template: `<div t0Slider aria-label="Level" [thumbLabels]="labels()" [value]="value()"></div>`,
    })
    class Host {
      readonly value = signal<number | number[]>(30);
      readonly labels = signal<string[]>([]);
    }
    const { fixture } = await render(Host);
    expect(thumb('Level')).toHaveValue('30');
    fixture.componentInstance.labels.set(['From', 'To']);
    fixture.componentInstance.value.set([10, 90]);
    await fixture.whenStable();
    expect([thumb('From').value, thumb('To').value]).toEqual(['10', '90']);
    expect(screen.getByRole('group', { name: 'Level' })).toBeInTheDocument();
  });

  it('follows a two-way bound value', async () => {
    const user = userEvent.setup();
    @Component({
      imports: [Slider],
      template: `<div t0Slider aria-label="Temperature" [(value)]="temperature" [max]="30"></div>`,
    })
    class Host {
      readonly temperature = signal<number | number[]>(21);
    }
    const { fixture } = await render(Host);
    const temperature = thumb('Temperature');
    temperature.focus();
    await user.keyboard('{ArrowRight}');
    expect(fixture.componentInstance.temperature()).toBe(22);
    fixture.componentInstance.temperature.set(5);
    await fixture.whenStable();
    expect(temperature).toHaveValue('5');
  });

  it('cannot be focused or changed when disabled, and keeps its value when read-only', async () => {
    const user = userEvent.setup();
    const { container } = await render(
      `<div t0Slider aria-label="Quota" [defaultValue]="50" disabled></div>
       <div t0Slider aria-label="Storage" [defaultValue]="50" readOnly></div>`,
      { imports: [Slider] },
    );
    expect(thumb('Quota')).toBeDisabled();
    expect(container.querySelector('[data-slot="slider-control"]')).toHaveAttribute('data-disabled');
    await user.tab();
    expect(thumb('Storage')).toHaveFocus();
    await user.keyboard('{ArrowRight}{End}');
    expect(thumb('Storage')).toHaveValue('50');
  });

  it('is vertical when asked', async () => {
    const user = userEvent.setup();
    const { container } = await render(`<div t0Slider aria-label="Bass" orientation="vertical" [defaultValue]="50"></div>`, {
      imports: [Slider],
    });
    expect(thumb('Bass')).toHaveAttribute('aria-orientation', 'vertical');
    expect(container.querySelector('[data-slot="slider-track"]')).toHaveAttribute('data-orientation', 'vertical');
    thumb('Bass').focus();
    await user.keyboard('{ArrowUp}');
    expect(thumb('Bass')).toHaveValue('51');
  });

  it('takes its name and description from a field, and focus from a click on the label', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Field>
         <label t0FieldLabel>Loudness</label>
         <div t0Slider [defaultValue]="30"></div>
         <p t0FieldDescription>How loud notifications play.</p>
       </div>`,
      { imports: [Slider, Field, FieldDescription, FieldLabel] },
    );
    const loudness = thumb('Loudness');
    expect(loudness).toHaveAccessibleDescription('How loud notifications play.');
    await user.click(screen.getByText('Loudness'));
    expect(loudness).toHaveFocus();
  });

  it('submits its value under its name, a range as start/end', async () => {
    const { container } = await render(
      `<form>
         <div t0Slider aria-label="Rating" name="rating" [defaultValue]="3" [max]="5"></div>
         <div t0Slider aria-label="Price" [thumbLabels]="['Low', 'High']" name="price" [defaultValue]="[200, 800]" [max]="1000"></div>
       </form>`,
      { imports: [Slider] },
    );
    const data = new FormData(container.querySelector('form')!);
    expect(Object.fromEntries(data)).toEqual({ rating: '3', price: '200/800' });
  });

  it('keeps a user class, and draws a focus ring from the input inside the thumb', async () => {
    const { container } = await render(`<div t0Slider aria-label="Volume" class="mx-auto max-w-xs"></div>`, {
      imports: [Slider],
    });
    expect(container.querySelector('[data-slot="slider"]')).toHaveClass('mx-auto', 'max-w-xs', 'data-[orientation=horizontal]:w-full');
    const handle = container.querySelector('[data-slot="slider-thumb"]');
    expect(handle).toHaveClass('has-[:focus-visible]:ring-3', 'transition-[inset,box-shadow,translate,scale]');
    expect(handle?.className).not.toMatch(/duration-\d/);
  });

  it('draws a bubble in each thumb for a t0SliderTooltip template, and none without one', async () => {
    const user = userEvent.setup();
    const { container } = await render(
      `<div t0Slider aria-label="Price" [thumbLabels]="['Low', 'High']" [defaultValue]="[20, 80]">
         <span *t0SliderTooltip="let value; let index = index">{{ index }}: {{ value }} euros</span>
       </div>
       <div t0Slider aria-label="Volume"></div>`,
      { imports: [Slider, SliderTooltip] },
    );
    const bubbles = () => [...container.querySelectorAll('[data-slot="slider-tooltip"]')].map((bubble) => bubble.textContent?.trim());
    expect(bubbles()).toEqual(['0: 20 euros', '1: 80 euros']);
    // The range input says the value, so a screen reader does not hear it twice.
    expect(container.querySelector('[data-slot="slider-tooltip"]')?.parentElement).toHaveAttribute('aria-hidden', 'true');
    thumb('Low').focus();
    await user.keyboard('{ArrowRight}');
    expect(bubbles()).toEqual(['0: 21 euros', '1: 80 euros']);
  });

  it('counts its values into bars, leaves out those off the scale, and hides the bars from assistive tech', async () => {
    const { container } = await render(
      `<div t0Slider aria-label="Price" [thumbLabels]="['Low', 'High']" [defaultValue]="[20, 40]" [min]="10" [max]="50">
         <div t0SliderHistogram [values]="values" [bins]="4"></div>
       </div>`,
      { imports: [Slider, SliderHistogram], componentProperties: { values: [10, 11, 12, 19.9, 20, 45, 50, 9, 51, Number.NaN] } },
    );
    const chart = container.querySelector('[data-slot="slider-histogram"]')!;
    expect(chart).toHaveAttribute('aria-hidden', 'true');
    const heights = [...chart.querySelectorAll('span')].map((bar) => bar.style.height);
    // Four from 10 to 20, one at 20, none from 30 to 40, and two from 40 on, with 50 itself. Drawn twice: plain and lit.
    expect(heights).toEqual(['100%', '25%', '0%', '50%', '100%', '25%', '0%', '50%']);
    const lit = chart.querySelector<HTMLElement>('[data-slot="slider-indicator"]')!;
    expect(lit.style.getPropertyValue('--slider-indicator-start')).toBe('25%');
    expect(lit.style.getPropertyValue('--slider-indicator-size')).toBe('50%');
  });

  describe('with Signal Forms', () => {
    it('follows the form, and the form follows it', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      const volume = thumb('Volume');
      expect(volume).toHaveValue('20');
      volume.focus();
      await user.keyboard('{ArrowRight}');
      expect(host.model().volume).toBe(21);
      host.model.update((value) => ({ ...value, volume: 60 }));
      await fixture.whenStable();
      expect(volume).toHaveValue('60');
      expect(host.settings.volume().dirty()).toBe(true);
    });

    it('keeps a canceled change out of the form', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      fixture.componentInstance.refuse = true;
      thumb('Volume').focus();
      await user.keyboard('{ArrowRight}');
      expect(fixture.componentInstance.model().volume).toBe(20);
      expect(thumb('Volume')).toHaveValue('20');
    });

    it('takes the disabled state from the form, and marks the field touched when focus leaves a thumb', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      await user.tab();
      expect(thumb('Volume')).toHaveFocus();
      expect(host.settings.volume().touched()).toBe(false);
      await user.tab();
      expect(host.settings.volume().touched()).toBe(true);
      host.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      expect(thumb('Volume')).toBeDisabled();
      host.model.update((value) => ({ ...value, locked: false }));
      await fixture.whenStable();
      expect(thumb('Volume')).toBeEnabled();
    });

    it('tells an agent change from a person change, through the form', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      thumb('Volume').focus();
      await user.keyboard('{ArrowRight}');
      const result = await agent.act({ steps: [{ ref: 'Volume', action: 'setValue', args: [70] }] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(host.model().volume).toBe(70);
      expect(host.changes.map((change) => [change.value, change.reason, change.source])).toEqual([
        [21, 'step-key', 'programmatic'],
        [70, 'imperative', 'agent'],
      ]);
    });
  });

  it('follows a reactive FormControl, and the control follows it', async () => {
    @Component({
      imports: [Slider, ReactiveFormsModule],
      template: `<div t0Slider aria-label="Volume" [formControl]="volume"></div>`,
    })
    class ReactiveHost {
      readonly volume = new FormControl(20, { nonNullable: true });
    }
    const user = userEvent.setup();
    const { fixture } = await render(ReactiveHost);
    const control = fixture.componentInstance.volume;
    expect(thumb('Volume')).toHaveValue('20');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(control.value).toBe(21);
    expect(control.dirty).toBe(true);
    control.setValue(60);
    await fixture.whenStable();
    expect(thumb('Volume')).toHaveValue('60');
    await user.tab();
    expect(control.touched).toBe(true);
    control.disable();
    await fixture.whenStable();
    expect(thumb('Volume')).toBeDisabled();
  });

  it('lets an agent find each slider by name and set its value', async () => {
    const change = vi.fn();
    const commit = vi.fn();
    await render(
      `<div t0Slider aria-label="Volume" [defaultValue]="40" (valueChange)="change($event)" (valueCommit)="commit($event.value)"></div>
       <div t0Slider aria-label="Price" [thumbLabels]="['Minimum price', 'Maximum price']" [defaultValue]="[20, 80]"></div>
       <div t0Field><label t0FieldLabel>Loudness</label><div t0Slider [defaultValue]="30"></div></div>`,
      { imports: [Slider, Field, FieldLabel], componentProperties: { change, commit } },
    );
    const entries = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label, entry['value'], entry.actions])).toEqual([
      ['slider', 'Volume', 40, ['setValue']],
      ['slider', 'Price', [20, 80], ['setValue']],
      ['slider', 'Loudness', 30, ['setValue']],
    ]);
    const result = await agent.act({
      steps: [
        { ref: 'Volume', action: 'setValue', args: [65] },
        { ref: 'Price', action: 'setValue', args: [[10, 90]] },
        { ref: 'Loudness', action: 'setValue', args: [5] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(thumb('Volume')).toHaveValue('65');
    expect(change).toHaveBeenLastCalledWith(65);
    // A step commits once, the way a drag does when it ends.
    expect(commit.mock.calls).toEqual([[65]]);
    expect([thumb('Minimum price').value, thumb('Maximum price').value]).toEqual(['10', '90']);
    expect(thumb('Loudness')).toHaveValue('5');
  });

  it('refuses an agent change on a read-only slider, and offers none on a disabled one', async () => {
    await render(
      `<div t0Slider aria-label="Storage" [defaultValue]="50" readOnly></div>
       <div t0Slider aria-label="Quota" [defaultValue]="50" disabled></div>`,
      { imports: [Slider] },
    );
    await agent.act({ steps: [{ ref: 'Storage', action: 'setValue', args: [10] }] });
    expect(thumb('Storage')).toHaveValue('50');
    const quota = agent.snapshot().find((entry) => !entry.offPage && entry.label === 'Quota');
    expect(quota?.actions).toEqual([]);
    const refused = await agent.act({ steps: [{ ref: 'Quota', action: 'setValue', args: [10] }] });
    expect(refused.ok).toBe(false);
    expect(thumb('Quota')).toHaveValue('50');
  });
});
