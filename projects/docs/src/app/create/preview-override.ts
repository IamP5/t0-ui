import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { samePick, type PreviewPick } from './builder';

/**
 * How long the pointer must settle before a preview applies, upstream's PREVIEW_OVERRIDE_DEBOUNCE_MS.
 * Every move over an item re-arms the timer, so nothing applies while the pointer is in motion.
 */
export const PREVIEW_DEBOUNCE_MS = 50;

/**
 * Upstream's components/preview-override.tsx: the value a picker's highlighted item would set,
 * drawn in the preview and nowhere else. It stays out of the URL and the history, so hovering
 * makes no undo entry and no link. Setting waits for the pointer to settle; clearing is at once,
 * so leaving a list or closing it puts the committed value back without delay.
 */
@Injectable()
export class PreviewOverride {
  private readonly pick = signal<PreviewPick | null>(null, { equal: samePick });
  readonly value = this.pick.asReadonly();
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancel());
  }

  set(next: PreviewPick): void {
    this.cancel();
    this.timer = setTimeout(() => {
      this.timer = null;
      this.pick.set(next);
    }, PREVIEW_DEBOUNCE_MS);
  }

  clear(): void {
    this.cancel();
    this.pick.set(null);
  }

  private cancel(): void {
    if (this.timer === null) return;
    clearTimeout(this.timer);
    this.timer = null;
  }
}
