import { Component } from '@angular/core';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { SignaturePad, SignaturePadCanvas, SignaturePadClear, type Signature } from '@/components/ui/signature-pad/signature-pad';

const wave = (y: number, width: number) => Array.from({ length: 33 }, (_, step) => ({ x: 30 + step * 10, y: y + 24 * Math.sin(step / 1.6), width }));
const WAVES: Signature = { width: 384, height: 154, strokes: [wave(50, 2), wave(95, 5), [{ x: 366, y: 126, width: 3 }]] };

@Component({
  selector: 'docs-signature-pad-lab',
  imports: [Field, FieldError, FieldLabel, SignaturePad, SignaturePadCanvas, SignaturePadClear],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-6">
      <div t0SignaturePad [defaultValue]="waves">
        <canvas t0SignaturePadCanvas aria-label="Filled"></canvas>
        <button t0SignaturePadClear aria-label="Clear the filled one">Clear</button>
      </div>
      <div t0Field invalid>
        <label t0FieldLabel>Wrong</label>
        <div t0SignaturePad>
          <canvas t0SignaturePadCanvas></canvas>
          <button t0SignaturePadClear aria-label="Clear the wrong one">Clear</button>
        </div>
        <p t0FieldError>Sign before you go on.</p>
      </div>
      <div t0SignaturePad disabled [defaultValue]="waves">
        <canvas t0SignaturePadCanvas aria-label="Locked"></canvas>
        <button t0SignaturePadClear aria-label="Clear the locked one">Clear</button>
      </div>
      <div class="flex gap-4">
        <div t0SignaturePad readOnly [defaultValue]="waves" class="w-32">
          <canvas t0SignaturePadCanvas aria-label="Small"></canvas>
        </div>
        <div t0SignaturePad readOnly [defaultValue]="waves" class="flex-1">
          <canvas t0SignaturePadCanvas aria-label="Another shape" class="aspect-auto h-28"></canvas>
        </div>
      </div>
      <div t0SignaturePad [defaultValue]="waves">
        <canvas t0SignaturePadCanvas aria-label="On a card" class="border-dashed bg-card text-primary [--signature-pad-line:transparent]"></canvas>
      </div>
    </div>
  `,
})
export class SignaturePadLab {
  protected readonly waves = WAVES;
}
