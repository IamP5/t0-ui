import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { SliderValue, type SliderValueChange } from '@ui-sdk/angular/slider';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { RulerSlider, RulerSliderIndicator, RulerSliderTrack } from './ruler-slider';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const imports = [RulerSlider, RulerSliderIndicator, RulerSliderTrack];
const ruler = (attributes = '', name = 'aria-label="Weight"', track = '') =>
  `<div t0RulerSlider ${attributes}><div t0RulerSliderTrack ${track}><div t0RulerSliderIndicator ${name}></div></div></div>`;
const mark = (name = 'Weight') => screen.getByRole<HTMLInputElement>('slider', { name });
const viewport = () => document.querySelector<HTMLElement>('[data-slot="ruler-slider-viewport"]')!;
const numbers = () => [...document.querySelectorAll('[data-slot="ruler-slider-label"]')].map((label) => label.textContent);
const frames = async (count: number) => {
  for (let at = 0; at < count; at++) await new Promise((done) => requestAnimationFrame(done));
};
/** jsdom keeps the place of a scroll and has no layout, so a scroll is the place and its event. */
const scrollTo = (place: number) => {
  viewport().scrollLeft = place;
  viewport().dispatchEvent(new Event('scroll'));
};

@Component({
  imports: [...imports, FormField],
  template: `
    <div t0RulerSlider [formField]="settings.weight" (beforeValueChange)="before($event)" (touch)="touches = touches + 1">
      <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="Weight"></div></div>
    </div>
    <button>Next</button>
  `,
})
class SignalFormHost {
  readonly model = signal<{ weight: number | number[]; locked: boolean }>({ weight: 20, locked: false });
  readonly settings = form(this.model, (path) => disabled(path.weight, ({ valueOf }) => valueOf(path.locked)));
  readonly sources: string[] = [];
  touches = 0;
  refuse = false;

  before(change: SliderValueChange) {
    this.sources.push(`${change.reason}:${change.source}`);
    if (this.refuse) change.cancel();
  }
}

describe('RulerSlider', () => {
  it('is one slider with the name of its mark, and hides the ruler from screen readers', async () => {
    await render(ruler('[defaultValue]="50"'), { imports });
    expect(screen.getAllByRole('slider')).toEqual([mark()]);
    expect(mark()).toHaveValue('50');
    expect(document.querySelector('[data-slot="ruler-slider-scale"]')).toHaveAttribute('aria-hidden', 'true');
    // The name is on the slider, so the box around it does not repeat it.
    expect(document.querySelector('[data-slot="ruler-slider-indicator"]')).not.toHaveAttribute('aria-label');
    // A browser makes a box that scrolls a tab stop of its own without this.
    expect(viewport()).toHaveAttribute('tabindex', '-1');
  });

  it('scrolls to its value, which is the minimum without one', async () => {
    await render(ruler('[min]="10" [max]="30" [step]="0.5"', undefined, '[spacing]="8"'), { imports });
    expect([mark().value, viewport().scrollLeft]).toEqual(['10', 0]);
  });

  it('is at the place of its value in steps of its spacing', async () => {
    await render(ruler('[min]="10" [max]="30" [step]="0.5" [defaultValue]="12"', undefined, '[spacing]="8"'), { imports });
    expect(viewport().scrollLeft).toBe(32);
  });

  it.each([
    ['from 0', '[max]="30"', '[majorEvery]="10"', ['0', '10', '20', '30']],
    ['at the multiples, also where the first value is none', '[min]="1" [max]="16"', '[majorEvery]="5"', ['5', '10', '15']],
    ['below zero', '[min]="-7" [max]="7"', '[majorEvery]="5"', ['-5', '0', '5']],
    ['from the first tick, where no multiple is on a tick', '[min]="0.5" [max]="6"', '[majorEvery]="2"', ['0.5', '2.5', '4.5']],
    ['with no rounding error', '[max]="0.7" [step]="0.1"', '[majorEvery]="3"', ['0', '0.3', '0.6']],
    ['without the maximum, where no tick is on it', '[max]="10" [step]="4"', '[majorEvery]="1"', ['0', '4', '8']],
    ['never, where the range is shorter than the first one', '[min]="1" [max]="3"', '[majorEvery]="5"', []],
    ['in a language', '[max]="2000" [step]="1000" locale="de"', '[majorEvery]="1"', ['0', '1.000', '2.000']],
    ['with a text of its own', '[max]="2"', '[majorEvery]="1" [tickLabel]="text"', ['0 h', '1 h', '2 h']],
  ])('writes the numbers %s', async (_name, attributes, track, texts) => {
    await render(ruler(attributes, undefined, track), { imports, componentProperties: { text: (value: number) => `${value} h` } });
    expect(numbers()).toEqual(texts);
  });

  it('moves with the keys and reports each value', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(ruler('[defaultValue]="50" (valueChange)="change($event)"'), { imports, componentProperties: { change } });
    await user.tab();
    expect(mark()).toHaveFocus();
    await user.keyboard('{ArrowRight}{PageUp}{End}{Home}');
    expect(change.mock.calls.flat()).toEqual([51, 61, 100, 0]);
  });

  it('sets the value from a scroll, commits it once at rest and stands on the tick then', async () => {
    const changes: unknown[] = [];
    const commits: unknown[] = [];
    const touch = vi.fn();
    const { fixture } = await render(ruler('[defaultValue]="50" (valueChange)="changes.push($event)" (valueCommit)="commits.push([$event.value, $event.reason])" (touch)="touch()"'), {
      imports,
      componentProperties: { changes, commits, touch },
    });
    // The scroll of a script is not one of a person.
    viewport().dispatchEvent(new Event('scroll'));
    expect(changes).toEqual([]);
    scrollTo(512);
    scrollTo(533);
    expect([changes, commits]).toEqual([[51, 53], []]);
    // A browser with this event says when a scroll ends, and any other is asked after a moment.
    viewport().dispatchEvent(new Event('scrollend'));
    await vi.waitFor(() => expect(commits).toEqual([[53, 'drag']]));
    expect(touch).toHaveBeenCalledTimes(1);
    await fixture.whenStable();
    await vi.waitFor(() => expect(viewport().scrollLeft).toBe(530));
    expect(mark()).toHaveValue('53');
  });

  it('keeps the shape of an array, of which it shows the first number', async () => {
    const changes: unknown[] = [];
    await render(ruler('[defaultValue]="[30]" (valueChange)="changes.push($event)"'), { imports, componentProperties: { changes } });
    expect(viewport().scrollLeft).toBe(300);
    scrollTo(310);
    expect(changes).toEqual([[31]]);
  });

  it('follows a two-way bound value', async () => {
    @Component({
      imports,
      template: `<div t0RulerSlider [(value)]="weight"><div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="Weight"></div></div></div>`,
    })
    class Host {
      readonly weight = signal<number | number[]>(40);
    }
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect(fixture.componentInstance.weight()).toBe(39);
    fixture.componentInstance.weight.set(5);
    await fixture.whenStable();
    expect(mark()).toHaveValue('5');
    await vi.waitFor(() => expect(viewport().scrollLeft).toBe(50));
  });

  it('keeps its value when disabled or read-only', async () => {
    const user = userEvent.setup();
    await render(`${ruler('[defaultValue]="50" disabled', 'aria-label="Locked"')}${ruler('[defaultValue]="50" readOnly')}`, { imports });
    for (const box of document.querySelectorAll('[data-slot="ruler-slider-viewport"]')) {
      expect(box).toHaveClass('overflow-x-hidden');
      expect(box).not.toHaveClass('overflow-x-auto');
    }
    expect(mark('Locked')).toBeDisabled();
    await user.tab();
    expect(mark()).toHaveFocus();
    await user.keyboard('{End}');
    expect(mark()).toHaveValue('50');
  });

  it('takes its name from the label of a field, or from other text on the page', async () => {
    await render(`<div t0Field><label t0FieldLabel>Height</label>${ruler('', '')}</div><p id="title">Depth</p>${ruler('', 'aria-labelledby="title"')}`, {
      imports: [...imports, Field, FieldLabel],
    });
    expect(mark('Height')).toBeInTheDocument();
    expect(mark('Depth')).toBeInTheDocument();
  });

  it('gives its formatted value to a screen reader and to `uiSliderValue`', async () => {
    await render(
      `<div t0RulerSlider [defaultValue]="72.5" [step]="0.5" locale="en" [format]="{ style: 'unit', unit: 'kilogram' }"><output uiSliderValue></output>
       <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="Weight"></div></div></div>`,
      { imports: [...imports, SliderValue] },
    );
    expect(mark()).toHaveAttribute('aria-valuetext', '72.5 kg');
    expect(screen.getByRole('status')).toHaveTextContent('72.5 kg');
  });

  it('submits its value with a form and goes back to its first value on a reset', async () => {
    const user = userEvent.setup();
    const { container } = await render(`<form>${ruler('name="weight" [defaultValue]="50"')}<button type="reset">Reset</button></form>`, { imports });
    const data = () => new FormData(container.querySelector('form')!).get('weight');
    mark().focus();
    await user.keyboard('{End}');
    expect(data()).toBe('100');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(data()).toBe('50');
    await vi.waitFor(() => expect(viewport().scrollLeft).toBe(500));
  });

  it('works with Signal Forms: value, disabled, touched and a refused change', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(SignalFormHost);
    const host = fixture.componentInstance;
    expect(mark()).toHaveValue('20');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(host.model().weight).toBe(21);
    expect(host.settings.weight().touched()).toBe(false);
    host.refuse = true;
    await user.keyboard('{ArrowRight}');
    expect(host.model().weight).toBe(21);
    await user.tab();
    expect(host.touches).toBe(1);
    expect(host.settings.weight().touched()).toBe(true);
    host.model.update((value) => ({ ...value, locked: true }));
    await fixture.whenStable();
    expect(mark()).toBeDisabled();
  });

  it('follows a reactive FormControl, and the control follows it', async () => {
    @Component({
      imports: [...imports, ReactiveFormsModule],
      template: `<div t0RulerSlider [formControl]="weight"><div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="Weight"></div></div></div>`,
    })
    class Host {
      readonly weight = new FormControl<number | number[]>(30);
    }
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    expect(mark()).toHaveValue('30');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(fixture.componentInstance.weight.value).toBe(31);
    fixture.componentInstance.weight.setValue(60);
    await fixture.whenStable();
    expect(mark()).toHaveValue('60');
  });

  it('can be found by an agent, which sets it by name', async () => {
    const { fixture } = await render(SignalFormHost);
    const names = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component)).map((entry) => entry.label);
    expect(names).toContain('Weight');
    const result = await agent.act({ steps: [{ ref: 'Weight', action: 'setValue', args: [80] }] });
    expect(result.ok, result.error?.message).toBe(true);
    await fixture.whenStable();
    expect(fixture.componentInstance.model().weight).toBe(80);
    expect(fixture.componentInstance.sources).toEqual(['imperative:agent']);
  });

  it('takes no place from the click of a script', async () => {
    const change = vi.fn();
    await render(ruler('[defaultValue]="50" (valueChange)="change($event)"'), { imports, componentProperties: { change } });
    viewport().click();
    await frames(2);
    expect(change).not.toHaveBeenCalled();
  });

  it('stops its timers and its motion when it goes away in the middle of a scroll', async () => {
    const commits: unknown[] = [];
    const { fixture } = await render(ruler('[defaultValue]="50" (valueCommit)="commits.push($event.value)"'), { imports, componentProperties: { commits } });
    scrollTo(533);
    fixture.destroy();
    await new Promise((done) => setTimeout(done, 200));
    expect(commits).toEqual([]);
  });
});
