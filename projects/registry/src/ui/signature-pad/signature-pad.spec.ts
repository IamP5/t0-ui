import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { SignaturePad, SignaturePadCanvas, SignaturePadClear, type Signature, type SignaturePadValueChange } from './signature-pad';

// jsdom has no canvas and no layout, so this spec reads the value. What is drawn, the width of a fast
// line, the size of the pad and the images are in verification/motion/signature-pad.test.ts.
const agent = createAgent();
const imports = [Field, FieldDescription, FieldLabel, SignaturePad, SignaturePadCanvas, SignaturePadClear];
const pad = (attributes = '') => `
  <div t0SignaturePad #pad="t0SignaturePad" ${attributes}>
    <canvas t0SignaturePadCanvas></canvas>
    <button t0SignaturePadClear>Clear</button>
  </div>
  <button (click)="pad.undo()">Undo</button>`;
const canvas = () => document.querySelector('canvas')!;
const root = () => document.querySelector<HTMLElement>('[t0SignaturePad]')!;
const clear = () => screen.getByText('Clear');

const point = (type: string, x: number, y: number, rest: PointerEventInit = {}) =>
  canvas().dispatchEvent(
    new PointerEvent(`pointer${type}`, { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', buttons: type === 'up' ? 0 : 1, bubbles: true, cancelable: true, ...rest }),
  );
/** A line in steps of 10 pixels, its release, and the value that comes back from the app. */
const draw = async (x: number, y: number, steps = 3, rest: PointerEventInit = {}) => {
  point('down', x, y, rest);
  for (let step = 1; step <= steps; step++) point('move', x + step * 10, y, rest);
  point('up', x + steps * 10, y, rest);
  await settled();
};
const settled = async () => {
  // ui-sdk swallows the click a browser sends after a drag, until the next task.
  await new Promise((done) => setTimeout(done));
  await TestBed.inject(ApplicationRef).whenStable();
};
const press = (name: string) => {
  screen.getByText(name).click();
  return settled();
};
const DOT: Signature = { width: 200, height: 80, strokes: [[{ x: 20, y: 30, width: 3 }]] };
const places = (value: Signature | null) => value?.strokes.map((stroke) => stroke.map(({ x, y }) => [x, y]));

describe('SignaturePad', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(200);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(80);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterEach(() => vi.restoreAllMocks());

  it('records a stroke from the press to the release, in the pixels of the pad', async () => {
    const value = signal<Signature | null>(null);
    await render(pad('[(value)]="value"'), { imports, componentProperties: { value } as never });
    point('down', 10, 20);
    point('move', 20, 20);
    expect(value()).toBeNull();
    point('move', 30, 25);
    point('up', 40, 30);
    await settled();
    expect(places(value())).toEqual([[[10, 20], [20, 20], [30, 25], [40, 30]]]);
    expect([value()!.width, value()!.height]).toEqual([200, 80]);
    await draw(50, 50, 1);
    expect(places(value())![1]).toEqual([[50, 50], [60, 50]]);
  });

  it('takes a tap as a dot', async () => {
    const value = signal<Signature | null>(null);
    await render(pad('[(value)]="value"'), { imports, componentProperties: { value } as never });
    point('down', 10, 20);
    point('up', 10, 20);
    expect(places(value())).toEqual([[[10, 20]]]);
    expect(value()!.strokes[0]![0]!.width).toBe(3);
  });

  it('takes every point a fast hand sent in one event', async () => {
    const value = signal<Signature | null>(null);
    await render(pad('[(value)]="value"'), { imports, componentProperties: { value } as never });
    point('down', 10, 20);
    const move = new PointerEvent('pointermove', { clientX: 40, clientY: 20, pointerId: 1, buttons: 1, bubbles: true });
    move.getCoalescedEvents = () => [20, 30, 40].map((x) => new PointerEvent('pointermove', { clientX: x, clientY: 20, pointerId: 1 }));
    canvas().dispatchEvent(move);
    point('up', 40, 20);
    expect(places(value())).toEqual([[[10, 20], [20, 20], [30, 20], [40, 20]]]);
  });

  it('makes a pen that presses harder draw a thicker line, and leaves a mouse alone', async () => {
    const value = signal<Signature | null>(null);
    await render(pad('[(value)]="value"'), { imports, componentProperties: { value } as never });
    const width = async (rest: PointerEventInit) => {
      value.set(null);
      await settled();
      await draw(10, 10, 0, rest);
      return value()!.strokes[0]![0]!.width;
    };
    expect(await width({ pointerType: 'pen', pressure: 1 })).toBe(4.5);
    expect(await width({ pointerType: 'pen', pressure: 0.2 })).toBe(2.1);
    expect(await width({ pointerType: 'touch', pressure: 1 })).toBe(3);
  });

  it('draws with the main button alone', async () => {
    await render(pad(), { imports });
    await draw(10, 10, 2, { button: 2 });
    expect(root()).not.toHaveAttribute('data-filled');
    await draw(10, 10, 2);
    expect(root()).toHaveAttribute('data-filled');
  });

  it('follows one pointer, and lets a pen take over from a hand', async () => {
    const value = signal<Signature | null>(null);
    await render(pad('[(value)]="value"'), { imports, componentProperties: { value } as never });
    const hand = { pointerId: 2, pointerType: 'touch' };
    const pen = { pointerId: 3, pointerType: 'pen', pressure: 0.5 };
    point('down', 100, 70, hand);
    point('down', 150, 70, { ...hand, pointerId: 4 });
    point('move', 160, 70, { ...hand, pointerId: 4 });
    point('up', 160, 70, { ...hand, pointerId: 4 });
    expect(value()).toBeNull();
    point('down', 10, 10, pen);
    point('move', 120, 70, hand);
    point('move', 20, 10, pen);
    point('up', 120, 70, hand);
    point('up', 30, 10, pen);
    expect(places(value())).toEqual([[[10, 10], [20, 10], [30, 10]]]);
  });

  it('takes the stroke back on Escape, and keeps one that the browser ends', async () => {
    const value = signal<Signature | null>(null);
    const heard: string[] = [];
    await render(`<div (keydown)="heard.push($event.key)">${pad('[(value)]="value"')}</div>`, { imports, componentProperties: { value, heard } as never });
    point('down', 10, 20);
    point('move', 20, 20);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    point('up', 30, 20);
    expect([value(), heard]).toEqual([null, []]);
    point('down', 10, 20);
    point('move', 20, 20);
    point('cancel', 20, 20);
    expect(places(value())).toEqual([[[10, 20], [20, 20]]]);
  });

  it.each(['disabled', 'readOnly'])('draws nothing and clears nothing while it is %s, and drops a stroke when it becomes so', async (name) => {
    const value = signal<Signature | null>(DOT);
    const locked = signal(true);
    const { fixture } = await render(pad(`[(value)]="value" [${name}]="locked()"`), { imports, componentProperties: { value, locked } as never });
    await draw(10, 10);
    await press('Undo');
    await press('Clear');
    expect(value()).toBe(DOT);
    expect(clear()).toBeDisabled();
    locked.set(false);
    await fixture.whenStable();
    point('down', 10, 20);
    point('move', 20, 20);
    locked.set(true);
    await fixture.whenStable();
    point('up', 30, 20);
    expect(value()).toBe(DOT);
  });

  it('undoes one stroke at a time, and is empty after the last', async () => {
    const value = signal<Signature | null>(null);
    await render(pad('[(value)]="value"'), { imports, componentProperties: { value } as never });
    await draw(10, 10);
    await draw(10, 30);
    await press('Undo');
    expect(places(value())).toEqual([[[10, 10], [20, 10], [30, 10], [40, 10]]]);
    await press('Undo');
    expect(value()).toBeNull();
    await press('Undo');
    expect(value()).toBeNull();
  });

  it('clears from its button, which keeps the focus', async () => {
    const user = userEvent.setup();
    const value = signal<Signature | null>(DOT);
    await render(pad('[(value)]="value"'), { imports, componentProperties: { value } as never });
    clear().focus();
    await user.keyboard('{Enter}{Enter}');
    expect(value()).toBeNull();
    expect(clear()).toHaveAttribute('aria-disabled', 'true');
    expect(clear()).toHaveFocus();
    await draw(10, 10);
    expect(clear()).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('says why the value changes, and lets the app refuse it', async () => {
    const value = signal<Signature | null>(null);
    const reasons: string[] = [];
    const refuse = signal(false);
    const check = (change: SignaturePadValueChange) => {
      reasons.push(`${change.reason} ${change.value?.strokes.length ?? 'empty'}`);
      if (refuse()) change.cancel();
    };
    await render(`${pad('[(value)]="value" (beforeValueChange)="check($event)"')}<button (click)="pad.clear()">Reset</button>`, { imports, componentProperties: { value, check } as never });
    await draw(10, 10);
    await draw(10, 30);
    await press('Undo');
    await press('Reset');
    await draw(10, 10);
    refuse.set(true);
    await settled();
    const kept = value();
    await draw(10, 50);
    await press('Clear');
    expect(value()).toBe(kept);
    expect(reasons).toEqual(['draw 1', 'draw 2', 'undo 1', 'imperative empty', 'draw 1', 'draw 2', 'clear-press empty']);
  });

  it('keeps the size of a saved signature, and puts a new stroke where it was drawn', async () => {
    // Saved at twice the size of this pad, which is also taller than the signature.
    const value = signal<Signature | null>({ width: 400, height: 100, strokes: [[{ x: 40, y: 60, width: 6 }]] });
    await render(pad('[(value)]="value"'), { imports, componentProperties: { value } as never });
    await draw(10, 70, 0);
    const { width, height, strokes } = value()!;
    expect([width, height]).toEqual([400, 160]);
    expect(strokes[1]).toEqual([{ x: 20, y: 140, width: 6 }]);
    expect(strokes[0]).toEqual([{ x: 40, y: 60, width: 6 }]);
  });

  it('is an image with a name, and takes its label, its help and its disabled state from a field', async () => {
    const { rerender } = await render(
      `<div t0Field [disabled]="disabled"><label t0FieldLabel>Your signature</label>${pad()}<p t0FieldDescription>Help</p></div>`,
      { imports, componentProperties: { disabled: false } as never },
    );
    expect(screen.getByRole('img', { name: 'Your signature' })).toBe(canvas());
    expect(canvas()).toHaveAccessibleDescription('Help');
    await rerender({ componentProperties: { disabled: true } as never });
    expect(canvas()).toHaveAttribute('data-disabled');
    await draw(10, 10);
    expect(root()).not.toHaveAttribute('data-filled');
  });

  it.each([
    ['Signature', ''],
    ['Initials', 'aria-label="Initials"'],
    ['Initials', `[attr.aria-label]="'Initials'"`],
  ])('has the name %s outside a field', async (name, attribute) => {
    await render(`<div t0SignaturePad><canvas t0SignaturePadCanvas ${attribute}></canvas></div>`, { imports });
    expect(screen.getByRole('img', { name })).toBe(canvas());
  });

  it('is touched after a stroke, and when focus leaves it', async () => {
    const user = userEvent.setup();
    let touched = 0;
    await render(pad('(touch)="touch()"'), { imports, componentProperties: { touch: () => touched++ } as never });
    await draw(10, 10);
    expect(touched).toBe(1);
    await user.tab();
    expect([document.activeElement, touched]).toEqual([clear(), 1]);
    await user.tab();
    expect(touched).toBe(2);
  });

  it('an agent undoes and clears, and neither signs nor reads the signature', async () => {
    const value = signal<Signature | null>(null);
    await render(pad('[(value)]="value" aria-label="Agreement"'), { imports, componentProperties: { value } as never });
    await draw(10, 10);
    await draw(10, 30);
    const entry = () => agent.snapshot().find(({ component }) => component === 'signature-pad')!;
    expect(entry().actions).toEqual(['undo', 'clear']);
    expect(JSON.stringify(entry())).not.toContain('strokes');
    const act = (action: string) => agent.act({ steps: [{ ref: entry().ref, action }] });
    expect((await act('undo')).ok).toBe(true);
    expect(value()!.strokes).toHaveLength(1);
    expect((await act('clear')).ok).toBe(true);
    expect(value()).toBeNull();
    expect((await act('setValue')).ok).toBe(false);
  });
});
