import { Component } from '@angular/core';
import { SignaturePad, SignaturePadCanvas, SignaturePadClear } from '@/components/ui/signature-pad/signature-pad';

@Component({
  selector: 'docs-signature-pad-ink-demo',
  imports: [SignaturePad, SignaturePadCanvas, SignaturePadClear],
  template: `
    <div t0SignaturePad strokeWidth="5" class="max-w-sm">
      <canvas t0SignaturePadCanvas class="aspect-[3/1] text-blue-700 dark:text-blue-400"></canvas>
      <button t0SignaturePadClear>Clear</button>
    </div>
  `,
})
export class SignaturePadInkDemo {}
