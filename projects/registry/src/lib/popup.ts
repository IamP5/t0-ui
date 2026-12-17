import {
  DestroyRef,
  Directive,
  InjectionToken,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
  type Signal,
} from '@angular/core';

/** Provided by every popup content part, so parts inside it can read whether it's open. */
export const POPUP_CONTENT = new InjectionToken<{
  readonly state: Signal<{ open: boolean }>;
  /** The popup, when a part puts its content in an element of its own inside it. */
  readonly element?: HTMLElement;
}>('POPUP_CONTENT');

// Trade-off: the template renders the first time the popup opens and then stays. Closed popups
// cost nothing until used, an exit animation never loses its content, and state survives reopening.
@Directive({ selector: '[t0PopupLazy]' })
export class PopupLazy {
  readonly #popup = inject(POPUP_CONTENT);
  readonly #template = inject(TemplateRef);
  readonly #container = inject(ViewContainerRef);

  constructor() {
    const popup: HTMLElement | null = this.#popup.element ?? this.#container.element.nativeElement.parentElement;
    const stop = () => {
      popup?.removeEventListener('beforetoggle', onToggle);
      watch.destroy();
    };
    // The browser fires beforetoggle inside showPopover, and ui-sdk measures the popup to place it
    // right after, before any effect runs. Content that arrives later is measured as an empty box.
    const onToggle = (event: Event) => {
      if ((event as ToggleEvent).newState !== 'open') return;
      stop();
      this.#container.createEmbeddedView(this.#template).detectChanges();
    };
    popup?.addEventListener('beforetoggle', onToggle);
    const watch = effect(() => {
      if (!this.#popup.state().open) return;
      stop();
      this.#container.createEmbeddedView(this.#template);
    });
    inject(DestroyRef).onDestroy(stop);
  }
}
