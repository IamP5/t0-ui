import {
  Directive,
  InjectionToken,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
  type Signal,
} from '@angular/core';

/** Provided by every popup content part, so parts inside it can read whether it's open. */
export const POPUP_CONTENT = new InjectionToken<{ readonly state: Signal<{ open: boolean }> }>(
  'POPUP_CONTENT',
);

// Trade-off: the template renders the first time the popup opens and then stays. Closed popups
// cost nothing until used, an exit animation never loses its content, and state survives reopening.
@Directive({ selector: '[t0PopupLazy]' })
export class PopupLazy {
  readonly #state = inject(POPUP_CONTENT).state;
  readonly #template = inject(TemplateRef);
  readonly #container = inject(ViewContainerRef);

  constructor() {
    const watch = effect(() => {
      if (!this.#state().open) return;
      this.#container.createEmbeddedView(this.#template);
      watch.destroy();
    });
  }
}
