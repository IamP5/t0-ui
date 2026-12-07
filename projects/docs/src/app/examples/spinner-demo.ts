import { Component } from '@angular/core';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-spinner-demo',
  imports: [Spinner],
  template: `
    <div class="flex w-full max-w-xs items-center gap-2.5 rounded-2xl bg-muted/50 px-3 py-2.5 text-sm">
      <svg t0Spinner role="status" />
      <span class="line-clamp-1 flex-1 font-medium">Processing payment...</span>
      <span class="tabular-nums">$100.00</span>
    </div>
  `,
})
export class SpinnerDemo {}
