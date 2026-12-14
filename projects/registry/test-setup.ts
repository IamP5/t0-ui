import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/dom';
import { afterAll, afterEach, beforeEach, vi } from 'vitest';

import { removeAnnouncers } from './testing/announcers';
import { rememberGlobals, restoreGlobals } from './testing/globals';
import { scaled } from './testing/timeouts';

// A K4 search or a first render can pass the 5s default when other suites run beside this one.
vi.setConfig({ testTimeout: scaled(30_000) });
// Testing Library's waits, 1s unless a spec gives its own, which is scaled too.
configure({ asyncUtilTimeout: scaled(1000) });

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}
globalThis.__UI_SDK_STRICT__ = true;

// jsdom lacks these, or has them without the parts ui-sdk reads. Assign, never `??=`.
HTMLElement.prototype.showPopover = function () {};
HTMLElement.prototype.hidePopover = function () {};
Element.prototype.getAnimations = () => [];
Element.prototype.scrollIntoView = function () {};
Element.prototype.checkVisibility = () => true;
Element.prototype.getClientRects = () => [] as unknown as DOMRectList;
document.elementFromPoint = () => null;
document.elementsFromPoint = () => [];
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
document.head.append(
  Object.assign(document.createElement('style'), {
    textContent: '[popover] { display: block !important }',
  }),
);

// A test that renders without `mount`, such as one that uses Testing Library, leaves them too.
// An announcement on a timer, such as a listbox's typeahead count, can land after `afterEach`,
// even after the last test of a file, so each test also starts by clearing them.
beforeEach(() => removeAnnouncers());
afterEach(() => removeAnnouncers());

// The files of one worker share a page, so a file that leaves a global replaced fails here, by name,
// and not as a timeout in the next file. `keepFramesRunning` of the docs app is left out on purpose:
// it keeps jsdom's focus check running too, and the K4 rules of the menus then see other states.
rememberGlobals();
afterAll(async () => {
  vi.useRealTimers();
  const left = restoreGlobals();
  if (left.length) throw new Error(`This spec file left ${left.join(', ')} replaced. Call vi.unstubAllGlobals() before vi.useRealTimers().`);
  // jsdom runs its frames from an interval, and never makes a second one while it holds the id of one
  // that a faked `setInterval` made.
  const frame = await new Promise<boolean>((done) => {
    requestAnimationFrame(() => done(true));
    setTimeout(() => done(false), scaled(2000));
  });
  if (!frame) throw new Error('No animation frame runs after this spec file. Leave setInterval out of the timers it fakes, with toFake.');
});
