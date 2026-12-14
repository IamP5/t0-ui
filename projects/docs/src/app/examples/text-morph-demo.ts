import { Component, DestroyRef, inject, signal } from '@angular/core';
import { announce } from '@ui-sdk/core';
import { Button } from '@/components/ui/button/button';
import { TextMorph } from '@/components/ui/text-morph/text-morph';

@Component({
  selector: 'docs-text-morph-demo',
  imports: [Button, TextMorph],
  template: `
    <button t0Button pendingAnnouncement="Publishing" (action)="$event.waitUntil(publish())">
      <span t0TextMorph [text]="label()"></span>
    </button>
  `,
})
export class TextMorphDemo {
  protected readonly label = signal<'Publish' | 'Publishing' | 'Published'>('Publish');
  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));
  }

  protected async publish() {
    clearTimeout(this.#timer);
    this.label.set('Publishing');
    // Your request goes here.
    await new Promise((resolve) => setTimeout(resolve, 1500));
    this.label.set('Published');
    announce('Published');
    this.#timer = setTimeout(() => this.label.set('Publish'), 2000);
  }
}
