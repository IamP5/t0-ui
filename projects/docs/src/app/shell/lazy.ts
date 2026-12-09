import { signal } from '@angular/core';
import type { Router } from '@angular/router';

// Every lazy file of the docs app loads through lazy(). A load that fails means the tab runs a build
// the server no longer holds, since a deploy renames the files, so the tab reloads into the new one.
// It decides by the rejected import() alone: each browser words the error its own way.

/** True once a lazy file is still missing after the reload. The shell then says so. */
export const lazyFailed = signal(false);

/** What lazy() needs from the tab, where a spec can replace it: jsdom cannot reload, and its `location` cannot be stubbed. */
export const tab: { router?: Router; reload(): void } = { reload: () => location.reload() };

// The guard is the address of the script this tab runs, kept for the tab. The name of the script
// carries the hash of the build, so a reload that lands on the same build does not reload again,
// and a later deploy gets its own reload. Nothing clears it: a page whose other files load would
// then reload for ever over the one that is missing.
const BUILD = import.meta.url;

export function lazy<T>(load: () => Promise<T>): Promise<T> {
  return load().catch((error: unknown) => {
    try {
      // Offline, a reload would trade the page for the browser's own error.
      if (navigator.onLine && sessionStorage['t0-reloaded'] !== BUILD) {
        sessionStorage['t0-reloaded'] = BUILD;
        // The router changes the address after the files of a route load, so the reload takes it there first.
        // pushState and not location.assign, which does not reload for an address that differs by its fragment.
        const to = tab.router?.currentNavigation()?.extractedUrl + '';
        if (to[0] === '/' && location.origin + to !== location.href) history.pushState(null, '', to);
        tab.reload();
        return new Promise<T>(() => {});
      }
    } catch {
      // No session storage, as in some private windows: nothing can count the reload, so there is none.
    }
    lazyFailed.set(true);
    throw error;
  });
}
