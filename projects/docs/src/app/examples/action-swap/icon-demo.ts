import { Component, DestroyRef, inject, signal } from '@angular/core';
import { LucideCheck, LucideCopy } from '@lucide/angular';
import { announce } from '@ui-sdk/core';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-action-swap-icon-demo',
  imports: [ActionSwap, ActionSwapItem, Button, LucideCheck, LucideCopy],
  template: `
    <button t0Button variant="outline" size="icon" aria-label="Copy link" (action)="$event.waitUntil(copy())">
      <span t0ActionSwap [value]="copied() ? 'copied' : 'copy'">
        <span t0ActionSwapItem value="copy"><svg lucideCopy /></span>
        <span t0ActionSwapItem value="copied"><svg lucideCheck /></span>
      </span>
    </button>
  `,
})
export class ActionSwapIconDemo {
  protected readonly copied = signal(false);
  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));
  }

  protected async copy() {
    await navigator.clipboard.writeText('https://example.com/invite');
    clearTimeout(this.#timer);
    this.copied.set(true);
    announce('Copied');
    this.#timer = setTimeout(() => this.copied.set(false), 2000);
  }
}
