import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress/progress';

@Component({
  selector: 'docs-progress-complete-demo',
  imports: [Button, Progress, ProgressLabel, ProgressValue],
  template: `
    <div class="flex w-full max-w-sm flex-col items-start gap-4">
      <div
        t0Progress
        [value]="value()"
        class="w-full *:data-[slot=progress-track]:data-complete:motion-pop *:data-[slot=progress-track]:data-complete:[--motion-pop-from:0.96]"
      >
        <span t0ProgressLabel>{{ value() === 100 ? 'Photos uploaded' : 'Uploading photos' }}</span>
        <span t0ProgressValue></span>
      </div>
      <button t0Button variant="outline" size="sm" (action)="upload()">Upload again</button>
    </div>
  `,
})
export class ProgressCompleteDemo {
  protected readonly value = signal(60);
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.timer));
  }

  protected upload() {
    clearInterval(this.timer);
    this.value.set(0);
    this.timer = setInterval(() => {
      this.value.update((value) => value + 20);
      if (this.value() === 100) clearInterval(this.timer);
    }, 500);
  }
}
