import '../../testing/jsdom';
import { Component, DestroyRef, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { fireEvent } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { keepFragmentLinksOnPage } from './in-page-links';

// The docs shell keeps a link written `href="#"` or `href="#id"` on the page, as the root
// component does for every route. Without it the document's `<base href="/">` sends the
// browser to the home route.

@Component({
  imports: [RouterLink],
  template: `
    <a href="#">Next</a>
    <a href="#installation">Installation</a>
    <a routerLink="/docs/components/card">Card</a>
    <h2 id="installation">Installation</h2>
  `,
})
class ComponentPage {
  constructor() {
    inject(DestroyRef).onDestroy(keepFragmentLinksOnPage());
  }
}

@Component({ template: `<h1>Card</h1>` })
class CardPage {}

@Component({ template: `<h1>Home</h1>` })
class HomePage {}

const PAGE = '/docs/components/pagination';
let base: HTMLBaseElement;

beforeEach(() => {
  base = document.createElement('base');
  base.href = '/';
  document.head.prepend(base);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: '', component: HomePage },
        { path: 'docs/components/card', component: CardPage },
        { path: 'docs/components/:name', component: ComponentPage },
      ]),
    ],
  });
});

afterEach(() => base.remove());

/**
 * Click a link the way a browser does. The router sees no location change in a test, so when
 * nothing prevents the click this follows the link as the browser would: it loads the link's
 * `href`, resolved against `<base href="/">`, and the router serves that URL.
 */
async function click(harness: RouterTestingHarness, name: string): Promise<void> {
  const link = [...harness.routeNativeElement!.querySelectorAll('a')].find((a) => a.textContent === name)!;
  if (fireEvent.click(link)) {
    const url = new URL(link.href);
    await TestBed.inject(Router).navigateByUrl(url.pathname + url.search + url.hash);
  }
  await harness.fixture.whenStable();
}

describe('a link on a docs page', () => {
  it('written href="#" stays on the page and keeps its URL', async () => {
    const harness = await RouterTestingHarness.create(PAGE);
    await click(harness, 'Next');
    expect(TestBed.inject(Router).url).toBe(PAGE);
  });

  it('written href="#installation" moves to that fragment of the same page', async () => {
    const harness = await RouterTestingHarness.create(PAGE);
    await click(harness, 'Installation');
    expect(TestBed.inject(Router).url).toBe(`${PAGE}#installation`);
  });

  it('with routerLink still opens its route', async () => {
    const harness = await RouterTestingHarness.create(PAGE);
    await click(harness, 'Card');
    expect(TestBed.inject(Router).url).toBe('/docs/components/card');
    expect(harness.routeNativeElement!.textContent).toContain('Card');
  });
});
