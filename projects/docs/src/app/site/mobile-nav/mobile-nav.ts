import { Component, DestroyRef, ViewContainerRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { lazy } from '../../shell/lazy';
import { MobileNavLabel, TRIGGER_CLASS } from './trigger';

// The header is in the initial script and the popover part may not be, so the popover and the page tree load
// when the browser is idle. A press on the placeholder before then opens the menu once it arrives.
// Not @defer: its runtime added 11.8 kB to the initial script, and this costs a few hundred bytes.
@Component({
  selector: 'site-mobile-nav',
  imports: [Button, MobileNavLabel],
  template: `
    @if (!loaded()) {
      <button t0Button variant="ghost" [class]="trigger" (click)="load(true)">
        <site-mobile-nav-label />
      </button>
    }
    <ng-container #menu />
  `,
})
export class MobileNav {
  protected readonly trigger = TRIGGER_CLASS;
  protected readonly loaded = signal(false);

  private readonly menu = viewChild.required('menu', { read: ViewContainerRef });
  #loading?: Promise<void>;
  #pressed = false;
  readonly #destroyRef = inject(DestroyRef);

  constructor() {
    // Nothing cancels it: load() draws nothing once the header is gone.
    afterNextRender(() => (window.requestIdleCallback ?? setTimeout)(() => void this.load(false)));
  }

  protected load(pressed: boolean): Promise<void> {
    this.#pressed ||= pressed;
    this.#loading ??= lazy(() => import('./mobile-nav-menu')).then(({ MobileNavMenu }) => {
      if (this.#destroyRef.destroyed) return;
      this.menu().createComponent(MobileNavMenu).setInput('open', this.#pressed);
      this.loaded.set(true);
    });
    return this.#loading;
  }
}
