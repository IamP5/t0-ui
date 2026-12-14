import { Component } from '@angular/core';
import { SignaturePad, SignaturePadCanvas } from '@/components/ui/signature-pad/signature-pad';

@Component({
  selector: 'docs-signature-pad-disabled-demo',
  imports: [SignaturePad, SignaturePadCanvas],
  template: `
    <div t0SignaturePad disabled class="max-w-sm">
      <canvas t0SignaturePadCanvas></canvas>
    </div>
  `,
})
export class SignaturePadDisabledDemo {}
