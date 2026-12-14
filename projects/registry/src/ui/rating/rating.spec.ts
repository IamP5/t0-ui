import { Component, signal } from '@angular/core';
import { FormField, form, readonly, required } from '@angular/forms/signals';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createRatingController, type RatingValueChange } from '@ui-sdk/angular/rating';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Rating } from './rating';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [Rating];
const score = (attributes = '', content = '') => `<div t0Rating aria-label="Score" ${attributes}>${content}</div>`;
const group = () => screen.getByRole('radiogroup', { name: 'Score' });
const star = (name: string) => screen.getByRole('radio', { name });
const checked = () => screen.getAllByRole('radio').find((radio) => radio.getAttribute('aria-checked') === 'true')?.getAttribute('aria-label') ?? null;
const items = () => [...document.querySelectorAll<HTMLElement>('[data-slot="rating-item"]')];
const fills = () => items().map((item) => Number(item.style.getPropertyValue('--rating-fill')));
/** The place of each star in the wave of fills, and in the row of pops. */
const order = () => items().map((item) => item.querySelector<HTMLElement>('.motion-wipe')!.style.getPropertyValue('--motion-index'));
const pops = () =>
  items().map((item) => {
    const layer = item.querySelector<HTMLElement>('[aria-hidden]')!;
    return layer.classList.contains('motion-pop') ? layer.style.getPropertyValue('--motion-index') : null;
  });
/** How many stars pop from a larger scale, because they were full before. */
const grown = () => items().filter((item) => item.querySelector<HTMLElement>('[aria-hidden]')!.style.getPropertyValue('--motion-pop-from') === '1.2').length;

@Component({
  imports: [Field, FieldLabel, FormField, Rating],
  template: `
    <div t0Field><label t0FieldLabel>Stay</label><div t0Rating [formField]="review.stay"></div></div>
    <button>After</button>
  `,
})
class SignalFormHost {
  readonly model = signal<{ stay: number | null }>({ stay: null });
  readonly review = form(this.model, (path) => required(path.stay));
}

@Component({
  imports: [FormField, Rating],
  template: `<div t0Rating aria-label="Stay" [formField]="review.stay" [readOnly]="review.stay().readonly()"></div>`,
})
class ReadonlyFormHost {
  readonly locked = signal(true);
  readonly review = form(signal<{ stay: number | null }>({ stay: 3 }), (path) => readonly(path.stay, () => this.locked()));
}

describe('Rating', () => {
  it('draws one star per score, five unless max says otherwise', async () => {
    const { getAllByRole, rerender } = await render('<div t0Rating aria-label="Score" [max]="max"></div>', { imports, componentProperties: { max: 5 } });
    expect(getAllByRole('radio').map((radio) => radio.getAttribute('aria-label'))).toEqual(['1 star', '2 stars', '3 stars', '4 stars', '5 stars']);
    await rerender({ componentProperties: { max: 3 } });
    expect(items()).toHaveLength(3);
  });

  it('fills the stars up to the score, and a part of the last one', async () => {
    await render(score('readOnly [value]="3.25" [getValueLabel]="label"').replace('aria-label="Score"', ''), {
      imports,
      componentProperties: { label: (value: number, max: number) => `Rated ${value} out of ${max}` },
    });
    expect(fills()).toEqual([1, 1, 1, 0.25, 0]);
    expect(screen.getByRole('img', { name: 'Rated 3.25 out of 5' })).toBeInTheDocument();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('picks a half with step 0.5', async () => {
    const user = userEvent.setup();
    await render(score('[step]="0.5"'), { imports });
    await user.click(star('2.5 stars'));
    expect(fills()).toEqual([1, 1, 0.5, 0, 0]);
  });

  it('moves the score with the arrow keys and stops at the ends', async () => {
    const user = userEvent.setup();
    const change = vi.fn<(value: number | null) => void>();
    await render(score('[defaultValue]="4" (valueChange)="change($event)"'), { imports, componentProperties: { change } });
    await user.tab();
    expect(star('4 stars')).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowLeft}{ArrowDown}{ArrowUp}');
    expect(change.mock.calls).toEqual([[5], [4], [5], [4]]);
    expect(checked()).toBe('4 stars');
  });

  it('previews the score under the pointer and returns to the picked one', async () => {
    const { fixture } = await render(score('[defaultValue]="2"'), { imports });
    const point = async (type: 'pointerMove' | 'pointerLeave', target: HTMLElement) => {
      fireEvent[type](target, { pointerType: 'mouse' });
      await fixture.whenStable();
    };
    await point('pointerMove', star('4 stars'));
    expect([fills(), checked()]).toEqual([[1, 1, 1, 1, 0], '2 stars']);
    await point('pointerLeave', group());
    expect(fills()).toEqual([1, 1, 0, 0, 0]);
  });

  it('keeps the score when a handler cancels the change', async () => {
    const user = userEvent.setup();
    const guard = (change: RatingValueChange) => {
      if (change.value === 1) change.cancel();
    };
    await render(score('[defaultValue]="3" (beforeValueChange)="guard($event)"'), { imports, componentProperties: { guard } });
    await user.click(star('1 star'));
    expect([checked(), pops()]).toEqual(['3 stars', [null, null, null, null, null]]);
    await user.click(star('2 stars'));
    expect(checked()).toBe('2 stars');
  });

  it('clears the score with a press on the picked star when it is deselectable', async () => {
    const user = userEvent.setup();
    await render(score('[defaultValue]="3" deselectable'), { imports });
    await user.click(star('3 stars'));
    // Until the pointer leaves, the stars preview what another press would pick.
    await user.unhover(star('3 stars'));
    expect([checked(), fills(), pops()]).toEqual([null, [0, 0, 0, 0, 0], [null, null, null, null, null]]);
  });

  it('submits the score with a native form', async () => {
    await render(`<form data-testid="form">${score('name="stay" [defaultValue]="4"')}</form>`, { imports });
    expect(new FormData(screen.getByTestId('form')).get('stay')).toBe('4');
  });

  it('takes a controller', async () => {
    const controller = createRatingController();
    const { fixture } = await render(score('[defaultValue]="2" [controller]="controller"'), { imports, componentProperties: { controller } });
    controller.setValue(4);
    await fixture.whenStable();
    expect([controller.getValue(), star('4 stars').getAttribute('aria-checked')]).toEqual([4, 'true']);
  });

  describe('motion', () => {
    it('is still at load: no star pops and none waits', async () => {
      await render(score('[defaultValue]="4"'), { imports });
      expect(pops()).toEqual([null, null, null, null, null]);
    });

    it('fills the new stars one after the other, and empties them from the end', async () => {
      const user = userEvent.setup();
      await render(score('[defaultValue]="2" [previewOnHover]="false"'), { imports });
      await user.click(star('5 stars'));
      expect(order()).toEqual(['0', '0', '0', '1', '2']);
      await user.click(star('1 star'));
      expect(order()).toEqual(['4', '3', '2', '1', '0']);
    });

    it('pops the stars a new score fills, or the last one that is left', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(score('[defaultValue]="2" [step]="0.5" [previewOnHover]="false"'), { imports });
      await user.click(star('4 stars'));
      expect(pops()).toEqual([null, null, '0', '1', null]);
      fireEvent.animationEnd(items()[2]!.querySelector('[aria-hidden]')!);
      await fixture.whenStable();
      expect(pops()).toEqual([null, null, null, '1', null]);
      await user.click(star('1.5 stars'));
      expect([pops(), grown()]).toEqual([[null, '0', null, null, null], 1]);
    });

    it('pops the picked star alone where the pointer had filled the stars, and does not shrink it', async () => {
      const user = userEvent.setup();
      await render(score('[defaultValue]="1"'), { imports });
      await user.click(star('4 stars'));
      expect([pops(), grown()]).toEqual([[null, null, null, '0', null], 1]);
    });

    it('does not pop for a score the app refuses, and not for one a form brings back', async () => {
      const user = userEvent.setup();
      const inForm = score('name="stay" [defaultValue]="4" [previewOnHover]="false"');
      await render(`${score('[value]="2" [previewOnHover]="false"')}<form>${inForm}<button type="reset">Reset</button></form>`, { imports });
      const none = Array<null>(5).fill(null);
      await user.click(screen.getAllByRole('radio', { name: '5 stars' })[0]!);
      expect([fills().slice(0, 5), pops().slice(0, 5)]).toEqual([[1, 1, 0, 0, 0], none]);
      await user.click(screen.getAllByRole('radio', { name: '1 star' })[1]!);
      fireEvent.animationEnd(items()[5]!.querySelector('[aria-hidden]')!);
      await user.click(screen.getByRole('button', { name: 'Reset' }));
      await vi.waitFor(() => expect(fills().slice(5)).toEqual([1, 1, 1, 1, 0]));
      expect(pops().slice(5)).toEqual(none);
    });

    it('does not pop when the app sets the score', async () => {
      const { rerender } = await render('<div t0Rating aria-label="Score" [value]="value"></div>', { imports, componentProperties: { value: 1 } });
      await rerender({ componentProperties: { value: 4 } });
      expect([fills(), pops()]).toEqual([
        [1, 1, 1, 1, 0],
        [null, null, null, null, null],
      ]);
    });
  });

  it('draws a template in place of the star, twice, and gives it the number of the star', async () => {
    await render(score('[max]="2"', '<ng-template let-star><i>{{ star }}</i></ng-template>'), { imports });
    expect(items().map((item) => [...item.querySelectorAll('i')].map((icon) => icon.textContent))).toEqual([
      ['1', '1'],
      ['2', '2'],
    ]);
    expect(group().querySelector('svg')).toBeNull();
  });

  it('gives a template its state through the reference', async () => {
    await render('<div t0Rating #rating="t0Rating" aria-label="Score" [defaultValue]="3"></div><output>{{ rating.state().value }}</output>', { imports });
    expect(screen.getByRole('status')).toHaveTextContent('3');
  });

  describe('in a signal form', () => {
    it('writes the score to the field, and takes one from it', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      expect(screen.getByRole('radiogroup', { name: 'Stay' })).toHaveAttribute('aria-required', 'true');
      await user.click(star('3 stars'));
      expect(fixture.componentInstance.model().stay).toBe(3);
      fixture.componentInstance.model.set({ stay: 5 });
      await fixture.whenStable();
      expect(checked()).toBe('5 stars');
    });

    it('is touched when focus leaves the rating, not between two stars', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const touched = () => fixture.componentInstance.review.stay().touched();
      await user.tab();
      await user.keyboard('{ArrowRight}');
      expect(touched()).toBe(false);
      await user.tab();
      expect([touched(), screen.getByRole('button', { name: 'After' }) === document.activeElement]).toEqual([true, true]);
    });
  });

  it('is locked by a form that binds its readonly, as the page says', async () => {
    const { fixture } = await render(ReadonlyFormHost);
    expect(screen.getByRole('img', { name: 'Stay' })).toBeInTheDocument();
    fixture.componentInstance.locked.set(false);
    await fixture.whenStable();
    expect(checked()).toBe('3 stars');
  });

  it('reads the label and the score of a read-only rating in a field, and the label alone once it can be picked', async () => {
    const { rerender, fixture } = await render(
      `<div t0Field><label t0FieldLabel>{{ label }}</label><div t0Rating [readOnly]="locked" [value]="value" [getValueLabel]="words"></div>
        <p t0FieldDescription>From 128 reviews.</p></div>`,
      { imports: [Rating, Field, FieldDescription, FieldLabel], componentProperties: { label: 'Stay', locked: true, value: 4.2, words: undefined as ((score: number, max: number) => string) | undefined } },
    );
    const image = () => screen.getByRole('img', { name: 'Stay' });
    await fixture.whenStable();
    expect(image()).toHaveAccessibleDescription('4.2 stars From 128 reviews.');
    // Outside a field the name of the image is the score, in the same words.
    expect(image()).toHaveAttribute('aria-label', '4.2 stars');
    await rerender({ componentProperties: { label: 'Stay', locked: true, value: 1, words: undefined } });
    expect(image()).toHaveAccessibleDescription('1 star From 128 reviews.');
    expect(image()).toHaveAttribute('aria-label', '1 star');
    await rerender({ componentProperties: { label: 'Stay', locked: true, value: 3, words: (score, max) => `Rated ${score} out of ${max}` } });
    expect(image()).toHaveAccessibleDescription('Rated 3 out of 5 From 128 reviews.');
    await rerender({ componentProperties: { label: 'Stay', locked: false, value: 3, words: undefined } });
    await fixture.whenStable();
    expect(screen.getByRole('radiogroup', { name: 'Stay' })).toHaveAccessibleDescription('From 128 reviews.');
  });

  it('lets an agent find the rating by name and pick a score', async () => {
    await render(score('[defaultValue]="2"'), { imports });
    for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    expect(entries().find((entry) => entry.label === 'Score')).toMatchObject({ actions: ['setValue'] });
    const result = await agent.act({ steps: [{ ref: 'Score', action: 'setValue', args: [4] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(checked()).toBe('4 stars');
  });

  it('refuses an agent as it refuses a person: a disabled and a read-only rating', async () => {
    await render(`${score('[defaultValue]="2" disabled')}<div t0Rating readOnly [value]="3"></div>`, { imports });
    for (const { ref } of entries()) await agent.act({ steps: [{ ref: ref!, action: 'setValue', args: [5] }] });
    expect(fills()).toEqual([1, 1, 0, 0, 0, 1, 1, 1, 0, 0]);
  });
});
