import { Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';
import { Progress } from '@/components/ui/progress/progress';

@Component({
  selector: 'docs-progress-demo',
  imports: [Progress],
  template: `<div t0Progress [value]="progress()" aria-label="Upload" class="w-[60%]"></div>`,
})
export class ProgressDemo {
  protected readonly progress = signal(13);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const timer = setTimeout(() => this.progress.set(66), 500);
      destroyRef.onDestroy(() => clearTimeout(timer));
    });
  }
}
