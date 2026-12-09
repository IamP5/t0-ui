import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/dom';
import { afterEach, beforeEach, vi } from 'vitest';

import { removeAnnouncers } from './testing/announcers';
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
