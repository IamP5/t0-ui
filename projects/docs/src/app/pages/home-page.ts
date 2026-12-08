import { NgComponentOutlet, DOCUMENT } from '@angular/common';
import { Component, DestroyRef, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@ui-sdk/angular/button';
import { Announcement } from '../site/announcement';
import { HeroButton } from '../site/hero-button';
import { PageActions, PageHeader, PageHeaderDescription, PageHeaderHeading } from '../site/page-header';

// Upstream's app/(app)/(root)/page.tsx. Below md it shows a picture of the cards and not the cards,
// so the grid's code loads once the viewport is md or wider: a phone never fetches it.
// The hero's description is upstream's sentence and not siteConfig.description, because parity
// claims the hero's pixels and masks only the announcement. `uiButton` makes each action a ui-sdk
// part, which is how an agent finds it: siteHeroButton alone is only the look.
@Component({
  selector: 'docs-home-page',
  imports: [Announcement, Button, HeroButton, NgComponentOutlet, PageActions, PageHeader, PageHeaderDescription, PageHeaderHeading, RouterLink],
  host: { class: 'flex flex-1 flex-col' },
  template: `
    <section sitePageHeader class="md:**:[.container]:pb-8 lg:**:[.container]:pb-12">
      <site-announcement />
      <h1 sitePageHeaderHeading class="max-w-4xl">The Foundation for your Design System</h1>
      <p sitePageHeaderDescription>
        Composable, accessible components with thoughtful defaults. Build your own component library with code you can
        customize, extend, and make your own.
      </p>
      <div sitePageActions>
        <a siteHeroButton uiButton routerLink="/docs/installation" class="h-[35px]">Get Started</a>
        <a siteHeroButton uiButton variant="secondary" routerLink="/docs/components">View Components</a>
      </div>
    </section>
    <div class="container-wrapper flex-1 p-0">
      <div class="container overflow-hidden md:px-0 lg:max-w-none">
        <section class="-mx-4 w-[140vw] overflow-hidden md:hidden">
          <img src="/images/landing-light.png" width="2560" height="2764" alt="The landing cards" loading="lazy" class="block h-auto w-full dark:hidden" />
          <img src="/images/landing-dark.png" width="2560" height="2764" alt="The landing cards" loading="lazy" class="hidden h-auto w-full dark:block" />
        </section>
        <section class="hidden md:block">
          @if (cards.value(); as type) {
            <ng-container *ngComponentOutlet="type" />
          } @else {
            <div class="min-h-svh bg-muted dark:bg-background"></div>
          }
        </section>
      </div>
    </div>
  `,
})
export class HomePage {
  // Tailwind's md, where the cards section starts to show.
  readonly #md = inject(DOCUMENT).defaultView!.matchMedia('(min-width: 48rem)');
  readonly #wide = signal(this.#md.matches);
  protected readonly cards = resource({
    params: () => this.#wide() || undefined,
    loader: () => import('./landing/cards-demo').then((m) => m.CardsDemo),
  });

  constructor() {
    const update = () => this.#wide.set(this.#md.matches);
    this.#md.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => this.#md.removeEventListener('change', update));
  }
}
