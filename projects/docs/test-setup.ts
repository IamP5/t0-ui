// @lucide/angular is one large module. Loading it here keeps that cost out of the first test's timeout.
import '@lucide/angular';
import { configure } from '@testing-library/dom';
import { afterEach, vi } from 'vitest';
import { removeAnnouncers } from '../registry/testing/announcers';
import { keepFramesRunning } from '../registry/testing/frames';
import { scaled } from '../registry/testing/timeouts';

// A first render can pass the 5s default when other suites run beside this one.
vi.setConfig({ testTimeout: scaled(30_000) });
// Testing Library's waits, 1s unless a spec gives its own, which is scaled too.
configure({ asyncUtilTimeout: scaled(1000) });

// A test never gives the page an idle period. jsdom has no requestIdleCallback, so the shell's
// command menu and mobile nav would fall back to setTimeout and start an import() nobody awaits,
// which fails the run when it is still loading as its spec file ends. A press still loads them.
window.requestIdleCallback = () => 0;
window.cancelIdleCallback = () => {};

// The files of one worker share a page, so a test that fakes the clock must not stop its frames.
keepFramesRunning();

// ui-sdk's live regions outlive the test, and the files of one worker share a document, so a later
// test would find a second `alert` and `status`. Mirrors projects/registry/test-setup.ts.
afterEach(() => removeAnnouncers());
