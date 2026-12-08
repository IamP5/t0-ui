// @lucide/angular is one large module. Loading it here keeps that cost out of the first test's timeout.
import '@lucide/angular';
import { afterEach, vi } from 'vitest';
import { removeAnnouncers } from '../registry/testing/announcers';

// A first render can pass the 5s default when other suites run beside this one.
vi.setConfig({ testTimeout: 30_000 });

// ui-sdk's live regions outlive the test, and the files of one worker share a document, so a later
// test would find a second `alert` and `status`. Mirrors projects/registry/test-setup.ts.
afterEach(() => removeAnnouncers());
