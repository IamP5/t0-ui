// `ng test` runs the spec files of one worker in one page. A global that a file leaves replaced stays
// replaced for the next file, where it looks like a timeout in a spec that did nothing wrong. The
// usual way there: a test fakes the clock, stubs `requestAnimationFrame`, and then goes back to real
// timers before `vi.unstubAllGlobals()`, which puts back the fake function it found.

const WATCHED = [
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'queueMicrotask',
  'matchMedia',
  'ResizeObserver',
  'IntersectionObserver',
  'CSS',
  'Intl',
] as const;

// `vi.spyOn` of the getter and then of the setter of one property cannot be undone: the second puts back
// the getter of the first. So these are put back after each file, and no file fails for it.
const SCROLL = ['scrollLeft', 'scrollTop'] as const;

const FIRST = Symbol.for('t0-ui/testing/globals');
const PLACES = Symbol.for('t0-ui/testing/scroll');
type Page = Record<string, unknown> & { [FIRST]?: Map<string, unknown>; [PLACES]?: PropertyDescriptorMap };

/** Remembers the globals of the page, once per worker. Call it from a setup file, after the setup's own stubs. */
export function rememberGlobals(): void {
  const page = globalThis as unknown as Page;
  page[FIRST] ??= new Map(WATCHED.map((name) => [name, page[name]]));
  page[PLACES] ??= Object.fromEntries(SCROLL.map((name) => [name, Object.getOwnPropertyDescriptor(Element.prototype, name)!]));
}

/** The names that are not what they were, put back so that only the file that replaced them fails. */
export function restoreGlobals(): string[] {
  const page = globalThis as unknown as Page;
  const left = [...(page[FIRST] ?? [])].filter(([name, first]) => page[name] !== first);
  for (const [name, first] of left) {
    if (first === undefined) Reflect.deleteProperty(page, name);
    else page[name] = first;
  }
  if (page[PLACES]) Object.defineProperties(Element.prototype, page[PLACES]);
  return left.map(([name]) => name);
}
