import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { SignaturePad, SignaturePadCanvas, SignaturePadClear } from '@/components/ui/signature-pad/signature-pad';

@Component({
  selector: 'docs-signature-pad-image-demo',
  imports: [Button, SignaturePad, SignaturePadCanvas, SignaturePadClear],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-4">
      <div t0SignaturePad #pad="t0SignaturePad">
        <canvas t0SignaturePadCanvas></canvas>
        <div class="flex justify-end gap-2">
          <button t0SignaturePadClear>Clear</button>
          <button t0Button variant="outline" [disabled]="!pad.state().value" focusableWhenDisabled (action)="image.set(pad.toDataURL({ background: 'white', trim: true }))">
            Make an image
          </button>
        </div>
      </div>
      @if (image()) {
        <img [src]="image()" alt="The signature as an image" class="max-h-24 self-start border bg-white p-2" />
      }
    </div>
  `,
})
export class SignaturePadImageDemo {
  protected readonly image = signal('');
}
