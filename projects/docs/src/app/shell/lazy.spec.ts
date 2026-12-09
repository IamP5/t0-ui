import '../../testing/jsdom';
import type { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lazy, lazyFailed, tab } from './lazy';

// lazy() is the one place a lazy file of the docs app loads through. A tab that was open before a
// deploy asks for files the server no longer has, so the first load that fails reloads the tab, once.

const gone = new Error('the server answered 404');
const fails = () => Promise.reject(gone);
/** Resolves to 'pending' for a promise that has not settled after the microtasks that are queued. */
const settled = async (promise: Promise<unknown>) => Promise.race([promise.then(() => 'resolved', () => 'rejected'), Promise.resolve().then(() => Promise.resolve()).then(() => 'pending')]);

const original = { ...tab };
let reload: ReturnType<typeof vi.fn<() => void>>;

beforeEach(() => {
  sessionStorage.clear();
  lazyFailed.set(false);
  history.replaceState(null, '', '/docs/installation');
  reload = vi.fn<() => void>();
  tab.reload = reload;
  tab.router = undefined;
});

afterEach(() => {
  Object.assign(tab, original);
  vi.restoreAllMocks();
});

const navigatingTo = (url: string | null) =>
  ({ currentNavigation: () => (url === null ? null : { extractedUrl: { toString: () => url } }) }) as unknown as Router;

describe('lazy', () => {
  it('gives what the load gives, and reloads nothing', async () => {
    await expect(lazy(() => Promise.resolve('page'))).resolves.toBe('page');
    expect(reload).not.toHaveBeenCalled();
    expect(lazyFailed()).toBe(false);
  });

  it('reloads the tab once when a load fails, and settles nothing while the tab reloads', async () => {
    const load = lazy(fails);
    expect(await settled(load)).toBe('pending');
    expect(reload).toHaveBeenCalledTimes(1);
    expect(location.pathname).toBe('/docs/installation');
    expect(lazyFailed()).toBe(false);
  });

  it('reloads to the address the router was on its way to', async () => {
    tab.router = navigatingTo('/docs/components/accordion?tab=code#usage');
    const before = history.length;
    void lazy(fails);
    await Promise.resolve();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(location.pathname + location.search + location.hash).toBe('/docs/components/accordion?tab=code#usage');
    expect(history.length).toBe(before + 1);
  });

  it('adds no history entry when the address is already the one the router loads', async () => {
    tab.router = navigatingTo('/docs/installation');
    const before = history.length;
    void lazy(fails);
    await Promise.resolve();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(history.length).toBe(before);
  });

  it('does not reload a second time: the next load that fails rejects, and the shell is told', async () => {
    void lazy(fails);
    await Promise.resolve();
    await expect(lazy(fails)).rejects.toBe(gone);
    await expect(lazy(fails)).rejects.toBe(gone);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(lazyFailed()).toBe(true);
  });

  it('keeps the guard when another load succeeds, so a page with one missing file cannot reload for ever', async () => {
    void lazy(fails);
    await Promise.resolve();
    await lazy(() => Promise.resolve('another file'));
    await expect(lazy(fails)).rejects.toBe(gone);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('does not reload where the session storage throws, since nothing could count the reload', async () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    await expect(lazy(fails)).rejects.toBe(gone);
    expect(reload).not.toHaveBeenCalled();
    expect(lazyFailed()).toBe(true);
  });

  it('does not reload offline, where a reload would lose the page', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await expect(lazy(fails)).rejects.toBe(gone);
    expect(reload).not.toHaveBeenCalled();
    expect(lazyFailed()).toBe(true);
  });
});
