// For a part whose drag locks the mouse, as a scrub does, through `bindDrag` of ui-sdk.
//
// A locked mouse is never let go unseen: the release comes to the locked element as a pointerup. So a
// move without a button while the mouse is locked, or while the drag waits for the lock, was made by
// the browser, not the hand. Headless Chromium on Linux makes one each time it locks the mouse, at
// times before it says it locked it: it moves the hidden cursor to the left edge with no button held,
// and from then on gives each move as the distance from that edge.
// `bindDrag` takes a move without a button for a release it missed and ends the drag, so the scrub
// stopped after its first move. A browser that keeps its own moves to itself never sends one, and
// keeps its lock.

/**
 * Keeps a drag of a mouse on `el` going when the browser locks the mouse and then moves it itself. It
 * lets go of that lock, so the drag counts the moves of the hand from there, and holds back each move
 * without a button until the press ends, so the drag never hears one. The browser goes on sending them
 * after the lock is gone, between moves of the hand. Such a drag ends at the pointerup alone.
 * Returns what ends this.
 */
export function keepLockedDrag(el: HTMLElement): () => void {
  const doc = el.ownerDocument;
  const view = doc.defaultView ?? window;
  const press = (down: PointerEvent) => {
    if (down.pointerType !== 'mouse' || down.button !== 0 || typeof el.requestPointerLock !== 'function') return;
    const held = new AbortController();
    const options = { capture: true, signal: held.signal };
    const ours = (event: PointerEvent) => event.pointerId === down.pointerId;
    /** Whether the drag asked for the lock. The browser may move the mouse before it says it locked it. */
    let asked = false;
    /** Whether the browser moved the mouse itself during this press. */
    let moved = false;
    const leave = () => doc.pointerLockElement === el && doc.exitPointerLock();
    // The drag asks with `requestPointerLock` of the element, and no event tells of that.
    const request = el.requestPointerLock;
    el.requestPointerLock = function (...args: Parameters<HTMLElement['requestPointerLock']>) {
      asked = true;
      return request.apply(this, args);
    };
    held.signal.addEventListener('abort', () => delete (el as Partial<HTMLElement>).requestPointerLock);
    // Before the listeners of `bindDrag`, which are on the document.
    view.addEventListener(
      'pointermove',
      (move) => {
        if (!ours(move) || move.buttons !== 0 || !(moved || asked)) return;
        moved = true;
        leave();
        move.stopImmediatePropagation();
      },
      options,
    );
    doc.addEventListener('pointerlockchange', () => moved && leave(), options);
    // A refused lock leaves the mouse to the hand, and a move without a button is a release again.
    doc.addEventListener('pointerlockerror', () => (asked = false), options);
    for (const type of ['pointerup', 'pointercancel'] as const) view.addEventListener(type, (end) => ours(end) && held.abort(), options);
    view.addEventListener('blur', (event) => event.target === view && held.abort(), options);
  };
  el.addEventListener('pointerdown', press, true);
  return () => el.removeEventListener('pointerdown', press, true);
}
