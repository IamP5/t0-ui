import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import type { SliderValueChange } from '@ui-sdk/angular/slider';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle } from './image-compare';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const imports = [ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle];
const images = `
  <img t0ImageCompareBefore src="/placeholder.svg" alt="Before the repair" />
  <img t0ImageCompareAfter src="/placeholder.svg" alt="After the repair" />`;
const compare = (attributes = '', name = 'aria-label="Repair"') =>
  `<div t0ImageCompare ${attributes}>${images}<div t0ImageCompareHandle ${name}></div></div>`;
const handle = (name = 'Repair') => screen.getByRole<HTMLInputElement>('slider', { name });
const root = () => document.querySelector<HTMLElement>('[data-slot="slider"]')!;
const position = () => root().style.getPropertyValue('--image-compare-position');
const frames = async (count: number) => {
  for (let at = 0; at < count; at++) await new Promise((done) => requestAnimationFrame(done));
};
const lag = () => parseFloat(root().style.getPropertyValue('--image-compare-lag') || '0');

@Component({
  imports: [...imports, FormField],
  template: `
    <div t0ImageCompare [formField]="settings.place" (beforeValueChange)="before($event)" (touch)="touches = touches + 1">
      ${images}
      <div t0ImageCompareHandle aria-label="Repair"></div>
    </div>
    <button>Next</button>
  `,
})
class SignalFormHost {
  readonly model = signal<{ place: number | number[]; locked: boolean }>({ place: 20, locked: false });
  readonly settings = form(this.model, (path) => disabled(path.place, ({ valueOf }) => valueOf(path.locked)));
  readonly sources: string[] = [];
  touches = 0;
  refuse = false;

  before(change: SliderValueChange) {
    this.sources.push(`${change.reason}:${change.source}`);
    if (this.refuse) change.cancel();
  }
}

describe('ImageCompare', () => {
  it('draws both images with their own text and a slider the handle names', async () => {
    await render(compare('[defaultValue]="50"'), { imports });
    expect(screen.getByRole('img', { name: 'Before the repair' })).toHaveAttribute('data-slot', 'image-compare-before');
    expect(screen.getByRole('img', { name: 'After the repair' })).toHaveAttribute('data-slot', 'image-compare-after');
    expect(handle()).toHaveValue('50');
    expect(position()).toBe('50%');
    // The name is on the slider, so the box around it does not repeat it.
    expect(document.querySelector('[data-slot="image-compare-handle"]')).not.toHaveAttribute('aria-label');
  });

  it('starts at the minimum without a value, as the ui-sdk slider does', async () => {
    await render(compare(), { imports });
    expect(handle()).toHaveValue('0');
    expect(position()).toBe('0%');
  });

  it('reads the place from the minimum and the maximum, and from the first number of a range', async () => {
    const { rerender } = await render(`<div t0ImageCompare [min]="min" [max]="max" [value]="value">${images}<div t0ImageCompareHandle aria-label="Repair"></div></div>`, {
      imports,
      componentProperties: { min: 10, max: 30, value: 15 as number | number[] },
    });
    expect(position()).toBe('25%');
    await rerender({ componentProperties: { min: 10, max: 30, value: [20] } });
    expect(position()).toBe('50%');
    await rerender({ componentProperties: { min: 10, max: 10, value: 10 } });
    expect(position()).toBe('0%');
  });

  it('moves with the keys and reports each value', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(compare('[defaultValue]="50" (valueChange)="change($event)"'), { imports, componentProperties: { change } });
    await user.tab();
    expect(handle()).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(change).toHaveBeenLastCalledWith(51);
    expect(position()).toBe('51%');
    await user.keyboard('{End}');
    expect(position()).toBe('100%');
    await user.keyboard('{Home}');
    expect(change.mock.calls.flat()).toEqual([51, 100, 0]);
  });

  it('follows a two-way bound value', async () => {
    @Component({
      imports,
      template: `<div t0ImageCompare [(value)]="place">${images}<div t0ImageCompareHandle aria-label="Repair"></div></div>`,
    })
    class Host {
      readonly place = signal<number | number[]>(40);
    }
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect(fixture.componentInstance.place()).toBe(39);
    fixture.componentInstance.place.set(5);
    await fixture.whenStable();
    expect([handle().value, position()]).toEqual(['5', '5%']);
  });

  it('keeps its value when disabled or read-only', async () => {
    const user = userEvent.setup();
    await render(`${compare('[defaultValue]="50" disabled', 'aria-label="Locked"')}${compare('[defaultValue]="50" readOnly')}`, { imports });
    expect(handle('Locked')).toBeDisabled();
    await user.tab();
    expect(handle()).toHaveFocus();
    await user.keyboard('{End}');
    expect(handle()).toHaveValue('50');
  });

  it('takes its name from the label of a field, or from other text on the page', async () => {
    await render(
      `<div t0Field><label t0FieldLabel>Kitchen</label>${compare('', '')}</div>
       <p id="title">Bathroom</p>${compare('', 'aria-labelledby="title"')}`,
      { imports: [...imports, Field, FieldLabel] },
    );
    expect(handle('Kitchen')).toBeInTheDocument();
    expect(handle('Bathroom')).toBeInTheDocument();
  });

  it('submits its value with a form and goes back to its first value on a reset', async () => {
    const user = userEvent.setup();
    const { container } = await render(`<form>${compare('name="place" [defaultValue]="50"')}<button type="reset">Reset</button></form>`, { imports });
    const data = () => new FormData(container.querySelector('form')!).get('place');
    handle().focus();
    await user.keyboard('{End}');
    expect(data()).toBe('100');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(data()).toBe('50');
    expect(position()).toBe('50%');
  });

  it('works with Signal Forms: value, disabled, touched and a refused change', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(SignalFormHost);
    const host = fixture.componentInstance;
    expect(handle()).toHaveValue('20');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(host.model().place).toBe(21);
    expect(host.settings.place().touched()).toBe(false);
    host.refuse = true;
    await user.keyboard('{ArrowRight}');
    expect([host.model().place, position()]).toEqual([21, '21%']);
    await user.tab();
    expect(host.touches).toBe(1);
    expect(host.settings.place().touched()).toBe(true);
    host.model.update((value) => ({ ...value, locked: true }));
    await fixture.whenStable();
    expect(handle()).toBeDisabled();
  });

  it('follows a reactive FormControl, and the control follows it', async () => {
    @Component({
      imports: [...imports, ReactiveFormsModule],
      template: `<div t0ImageCompare [formControl]="place">${images}<div t0ImageCompareHandle aria-label="Repair"></div></div>`,
    })
    class Host {
      readonly place = new FormControl<number | number[]>(30);
    }
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    expect(handle()).toHaveValue('30');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(fixture.componentInstance.place.value).toBe(31);
    fixture.componentInstance.place.setValue(60);
    await fixture.whenStable();
    expect(position()).toBe('60%');
  });

  it('can be found by an agent, which moves it by name', async () => {
    const { fixture } = await render(SignalFormHost);
    const names = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component)).map((entry) => entry.label);
    expect(names).toContain('Repair');
    const result = await agent.act({ steps: [{ ref: 'Repair', action: 'setValue', args: [80] }] });
    expect(result.ok, result.error?.message).toBe(true);
    await fixture.whenStable();
    expect(fixture.componentInstance.model().place).toBe(80);
    expect(fixture.componentInstance.sources).toEqual(['imperative:agent']);
    expect(handle()).toHaveValue('80');
  });

  it('draws the content of the handle in place of its icon', async () => {
    await render(
      `${compare()}<div t0ImageCompare>${images}<div t0ImageCompareHandle aria-label="Own"><b data-testid="grip">II</b></div></div>`,
      { imports },
    );
    const grip = (name: string) => handle(name).parentElement!;
    expect(grip('Repair').querySelector('svg')).toBeInTheDocument();
    expect(grip('Own').querySelector('svg')).not.toBeInTheDocument();
    expect(grip('Own')).toContainElement(screen.getByTestId('grip'));
  });

  describe('a finger on the photo', () => {
    const pointer = (type: string, x: number, y: number, pointerType = 'touch') =>
      document.querySelector('[data-slot="slider-control"]')!.dispatchEvent(
        new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, pointerType, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y }),
      );
    const setup = async (attributes = '[defaultValue]="50"') => {
      const commits: unknown[] = [];
      const view = await render(compare(`${attributes} (valueCommit)="commits.push($event.value)"`), { imports, componentProperties: { commits } });
      // jsdom has no layout. This is a photo of 200 by 100 pixels.
      const track = document.querySelector('[data-slot="slider-track"]')!;
      vi.spyOn(track, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 100));
      const after = async (type: string, x: number, y: number, pointerType?: string) => {
        pointer(type, x, y, pointerType);
        await frames(2);
        await view.fixture.whenStable();
        return handle().value;
      };
      return { after, commits };
    };

    it('moves nothing until it is lifted, so a scroll leaves the photo alone', async () => {
      const { after, commits } = await setup();
      expect(await after('pointerdown', 180, 50)).toBe('50');
      expect(await after('pointermove', 182, 20)).toBe('50');
      expect(await after('pointercancel', 182, 10)).toBe('50');
      expect(commits).toEqual([]);
    });

    it('moves to a tap', async () => {
      const { after, commits } = await setup();
      expect(await after('pointerdown', 180, 50)).toBe('50');
      expect(await after('pointerup', 180, 50)).toBe('90');
      expect(commits).toEqual([90]);
    });

    it('follows a drag along the axis', async () => {
      const { after, commits } = await setup();
      expect(await after('pointerdown', 100, 50)).toBe('50');
      expect(await after('pointermove', 104, 50)).toBe('50');
      expect(await after('pointermove', 140, 52)).toBe('70');
      expect(await after('pointermove', 60, 95)).toBe('30');
      await after('pointerup', 60, 95);
      expect(commits).toEqual([30]);
    });

    it('follows a drag up and down when vertical', async () => {
      const { after } = await setup('[defaultValue]="50" orientation="vertical"');
      expect(await after('pointerdown', 100, 50)).toBe('50');
      expect(await after('pointermove', 130, 52)).toBe('50');
      expect(await after('pointermove', 130, 90)).toBe('10');
    });

    it('waits for a finger only, not for a mouse or a pen', async () => {
      const { after } = await setup();
      expect(await after('pointerdown', 180, 50, 'mouse')).toBe('90');
      await after('pointerup', 180, 50, 'mouse');
      expect(await after('pointerdown', 20, 50, 'pen')).toBe('10');
    });

    it('moves nothing when read-only', async () => {
      const { after } = await setup('[defaultValue]="50" readOnly');
      await after('pointerdown', 180, 50);
      expect(await after('pointerup', 180, 50)).toBe('50');
    });

    it('eases the way to a press, and no step of a drag', async () => {
      const { after } = await setup();
      pointer('pointerdown', 180, 50, 'mouse');
      await frames(1);
      // Wherever the spring is, it has not passed the start.
      expect(lag()).toBeLessThanOrEqual(0);
      await vi.waitFor(() => expect(lag()).toBe(0), { timeout: 4000 });
      await after('pointermove', 100, 50, 'mouse');
      expect([position(), lag()]).toEqual(['50%', 0]);
    });
  });
});
