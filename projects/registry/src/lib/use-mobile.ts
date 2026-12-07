import { DOCUMENT, DestroyRef, inject, signal, type Signal } from '@angular/core';

const MOBILE_QUERY = '(max-width: 767px)';

/**
 * Whether the viewport is narrower than 768px, kept current as it resizes. Call it in an
 * injection context. It is false where there is no `matchMedia`, such as on the server.
 */
export function injectIsMobile(): Signal<boolean> {
  const query = inject(DOCUMENT).defaultView?.matchMedia?.(MOBILE_QUERY);
  const isMobile = signal(query?.matches ?? false);
  if (query) {
    const onChange = () => isMobile.set(query.matches);
    query.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', onChange));
  }
  return isMobile.asReadonly();
}
