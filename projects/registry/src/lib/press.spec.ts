import { afterPress, isSecondClick, pressOnce } from './press';

const key = (type: 'keydown' | 'keyup', target: EventTarget, init: KeyboardEventInit) => {
  const event = new KeyboardEvent(type, { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};

describe('press', () => {
  let part: HTMLButtonElement;
  let elsewhere: HTMLButtonElement;
  beforeEach(() => {
    [part, elsewhere] = [document.createElement('button'), document.createElement('button')];
    document.body.append(part, elsewhere);
    part.addEventListener('keydown', pressOnce);
  });
  afterEach(() => {
    for (const name of ['Enter', ' ']) key('keyup', document.body, { key: name });
    document.body.replaceChildren();
  });

  it.each(['Enter', ' '])('holds the repeats of "%s" back wherever the focus went, until the key goes up', (name) => {
    const heard = vi.fn();
    elsewhere.addEventListener('keydown', heard);
    expect(key('keydown', part, { key: name }).defaultPrevented).toBe(false);
    part.remove();
    expect(key('keydown', elsewhere, { key: name, repeat: true }).defaultPrevented).toBe(true);
    expect(heard).not.toHaveBeenCalled();
    key('keyup', elsewhere, { key: name });
    expect(key('keydown', elsewhere, { key: name, repeat: true }).defaultPrevented).toBe(false);
    expect(heard).toHaveBeenCalledOnce();
  });

  it('presses nothing with a key that was down before the focus came', () => {
    expect(key('keydown', part, { key: 'Enter', repeat: true }).defaultPrevented).toBe(true);
    expect(key('keydown', elsewhere, { key: 'Enter', repeat: true }).defaultPrevented).toBe(false);
  });

  it('lets go when the window loses the key, and on a new press', () => {
    key('keydown', part, { key: 'Enter' });
    // Not the blur of an element, which an answer causes too.
    part.dispatchEvent(new FocusEvent('blur'));
    expect(key('keydown', elsewhere, { key: 'Enter', repeat: true }).defaultPrevented).toBe(true);
    document.defaultView!.dispatchEvent(new FocusEvent('blur'));
    expect(key('keydown', elsewhere, { key: 'Enter', repeat: true }).defaultPrevented).toBe(false);
    key('keydown', part, { key: 'Enter' });
    expect(key('keydown', elsewhere, { key: 'Enter' }).defaultPrevented).toBe(false);
    expect(key('keydown', elsewhere, { key: 'Enter', repeat: true }).defaultPrevented).toBe(false);
  });

  it('leaves every other key alone', () => {
    key('keydown', part, { key: 'Enter' });
    expect(key('keydown', elsewhere, { key: 'a', repeat: true }).defaultPrevented).toBe(false);
    key('keyup', elsewhere, { key: 'Enter' });
    expect(key('keydown', part, { key: 'Tab', repeat: true }).defaultPrevented).toBe(false);
    key('keydown', part, { key: 'Tab' });
    expect(key('keydown', elsewhere, { key: 'Tab', repeat: true }).defaultPrevented).toBe(false);
  });

  it.each(['pointerup', 'pointercancel'])('runs once, after the click of the press that ends with %s', async (end) => {
    const order: string[] = [];
    document.body.addEventListener('click', () => order.push('click'), { once: true });
    afterPress(document, () => order.push('then'));
    part.dispatchEvent(new Event(end, { bubbles: true }));
    part.click();
    expect(order).toEqual(['click']);
    await new Promise((resolve) => setTimeout(resolve));
    part.dispatchEvent(new Event(end, { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve));
    expect(order).toEqual(['click', 'then']);
  });

  it('tells the second click of a double click from a later one and from a key', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const click = (detail: number) => new MouseEvent('click', { detail });
    expect([isSecondClick(click(2), 700), isSecondClick(click(1), 700)]).toEqual([true, true]);
    expect([isSecondClick(click(1), 600), isSecondClick(click(0), 999), isSecondClick(undefined, 999), isSecondClick(click(1), -Infinity)]).toEqual([false, false, false, false]);
    now.mockRestore();
  });
});
