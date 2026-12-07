import { DOCUMENT, inject } from '@angular/core';
import { Router } from '@angular/router';

/**
 * `<base href="/">` resolves a link written `href="#"` or `href="#id"` against the site root, so
 * the browser leaves the page for the home route. Examples copied from shadcn write such links.
 * Keep them on the page: `#` does nothing, as on ui.shadcn.com, and `#id` moves to that fragment
 * of the current route. Call in an injection context. Returns the cleanup.
 */
export function keepFragmentLinksOnPage(): () => void {
  const document = inject(DOCUMENT);
  const router = inject(Router);
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    const href = link?.getAttribute('href');
    if (!href?.startsWith('#') || link!.hasAttribute('download')) return;
    if ((link!.getAttribute('target') ?? '_self') !== '_self') return;
    event.preventDefault();
    if (href === '#') return;
    // Reload so a second click on the same link scrolls to its fragment again.
    void router.navigateByUrl(router.url.split('#')[0] + href, { onSameUrlNavigation: 'reload' });
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}
