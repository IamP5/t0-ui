import { Component, DestroyRef, inject, signal } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { announce } from '@ui-sdk/core';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-action-swap-demo',
  imports: [ActionSwap, ActionSwapItem, Button, LucideCheck, Spinner],
  template: `
    <button t0Button pendingAnnouncement="Saving" (action)="$event.waitUntil(save())">
      <span t0ActionSwap [value]="state()">
        <span t0ActionSwapItem value="idle">Save changes</span>
        <span t0ActionSwapItem value="saving"><svg t0Spinner aria-hidden="true" /> Saving</span>
        <span t0ActionSwapItem value="saved"><svg lucideCheck /> Saved</span>
      </span>
    </button>
  `,
})
export class ActionSwapDemo {
  protected readonly state = signal<'idle' | 'saving' | 'saved'>('idle');
  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));
  }

  protected async save() {
    clearTimeout(this.#timer);
    this.state.set('saving');
    // Your request goes here.
    await new Promise((resolve) => setTimeout(resolve, 1500));
    this.state.set('saved');
    announce('Saved');
    this.#timer = setTimeout(() => this.state.set('idle'), 2000);
  }
}
