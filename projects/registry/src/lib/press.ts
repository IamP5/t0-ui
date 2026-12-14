// For a part whose press puts other buttons in the place of the pressed one, such as a question with its
// answers. The same press must not answer it.

/** The second click of a double click comes within this time, in ms. */
const DOUBLE_CLICK = 400;

/**
 * Whether a click is the second one of a double click whose first one changed the part at `changedAt`,
 * a time of `performance.now()`. A click from a key has no `detail`, and neither has one from a switch
 * or a voice, so those are never one.
 */
export function isSecondClick(event: Event | undefined, changedAt: number): boolean {
  return ((event as UIEvent | undefined)?.detail ?? 0) > 0 && performance.now() - changedAt < DOUBLE_CLICK;
}

/**
 * Makes one press of Enter or Space one press. Call it with each `keydown` of the part.
 *
 * A key that stays down goes on to press whatever has focus, and an answer moves the focus: to another
 * button, or to a dialog the answer opened. This holds the repeats back until the key goes up. It
 * outlives the part, which an answer may take off the page.
 */
export function pressOnce(event: KeyboardEvent): void {
  const { key } = event;
  if (key !== 'Enter' && key !== ' ') return;
  // One that was down before the focus came here presses nothing here either.
  if (event.repeat) return event.preventDefault();

  const doc = (event.target as Node).ownerDocument!;
  const down = new AbortController();
  const options = { capture: true, signal: down.signal };
  const repeat = (event: KeyboardEvent): void => {
    if (event.key !== key) return;
    if (!event.repeat) return down.abort();
    event.preventDefault();
    event.stopPropagation();
  };
  doc.addEventListener('keydown', repeat, options);
  doc.addEventListener('keyup', (event) => event.key === key && down.abort(), options);
  doc.defaultView?.addEventListener('blur', (event) => event.target === event.currentTarget && down.abort(), options);
}

/**
 * Runs `then` once the press that is down now is over, and its click too.
 *
 * A part that closes on a press elsewhere moves what is beside it. Closed at once, the button under the
 * mouse would be gone before the click, and the press would do nothing.
 */
export function afterPress(doc: Document, then: () => void): void {
  const press = new AbortController();
  const over = (): void => {
    press.abort();
    // The click comes after `pointerup`.
    setTimeout(then);
  };
  for (const type of ['pointerup', 'pointercancel']) doc.addEventListener(type, over, { capture: true, signal: press.signal });
}
