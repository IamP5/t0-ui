import { Component, computed, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { TextMorph } from '@/components/ui/text-morph/text-morph';

const STATUSES = ['Connecting', 'Connected', 'Disconnected'];

@Component({
  selector: 'docs-text-morph-status-demo',
  imports: [Button, TextMorph],
  template: `
    <div class="flex flex-col items-center gap-4">
      <p aria-live="polite" class="text-sm text-muted-foreground">
        <span t0TextMorph [text]="status()"></span>
      </p>
      <button t0Button variant="outline" size="sm" (action)="step.set(step() + 1)">Next status</button>
    </div>
  `,
})
export class TextMorphStatusDemo {
  protected readonly step = signal(0);
  protected readonly status = computed(() => STATUSES[this.step() % STATUSES.length]!);
}
