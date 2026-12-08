import { Component } from '@angular/core';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-spinner-size-demo',
  imports: [Spinner],
  template: `
    <div class="flex items-center gap-6">
      <svg t0Spinner class="size-3" />
      <svg t0Spinner class="size-4" />
      <svg t0Spinner class="size-6" />
      <svg t0Spinner class="size-8" />
    </div>
  `,
})
export class SpinnerSizeDemo {}
