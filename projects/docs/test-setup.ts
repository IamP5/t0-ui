// @lucide/angular is one large module. Loading it here keeps that cost out of the first test's timeout.
import '@lucide/angular';
import { vi } from 'vitest';

// A first render can pass the 5s default when other suites run beside this one.
vi.setConfig({ testTimeout: 30_000 });
