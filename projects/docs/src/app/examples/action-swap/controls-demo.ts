import { Component, signal } from '@angular/core';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-action-swap-controls-demo',
  imports: [ActionSwap, ActionSwapItem, Button],
  template: `
    <div t0ActionSwap [value]="step()">
      <span t0ActionSwapItem value="ask" class="px-1">
        <button t0Button variant="outline" (action)="step.set('confirm')">Archive project</button>
      </span>
      <span t0ActionSwapItem value="confirm" class="gap-2 px-1">
        <button t0Button variant="ghost" (action)="step.set('ask')">Cancel</button>
        <button t0Button variant="destructive" (action)="step.set('done')">Yes, archive</button>
      </span>
      <span t0ActionSwapItem value="done" class="gap-2 px-1 text-sm">
        Project archived
        <button t0Button variant="link" (action)="step.set('ask')">Undo</button>
      </span>
    </div>
  `,
})
export class ActionSwapControlsDemo {
  protected readonly step = signal<'ask' | 'confirm' | 'done'>('ask');
}
