import { Component } from '@angular/core';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { SignaturePad, SignaturePadCanvas, SignaturePadClear, type Signature } from '@/components/ui/signature-pad/signature-pad';

type Point = readonly [x: number, y: number, width: number];
const stroke = (...points: readonly Point[]) => points.map(([x, y, width]) => ({ x, y, width }));

// A value as valueChange gives it. The pad starts with it, so the page shows what ink looks like.
const SIGNED: Signature = {
  width: 384,
  height: 154,
  strokes: [
    stroke(
      [62, 46, 2.7], [70, 53, 2], [78, 69, 1.6], [86, 90, 1.5], [93, 109, 1.8], [101, 119, 2.4], [109, 118, 2.3], [117, 107, 1.8],
      [125, 89, 1.5], [133, 71, 1.6], [141, 58, 2.1], [149, 55, 2.6], [156, 61, 2], [164, 76, 1.6], [172, 93, 1.5], [180, 108, 1.9],
      [188, 115, 2.5], [196, 114, 2.3], [204, 104, 1.7], [211, 89, 1.5], [219, 75, 1.7], [227, 65, 2.2], [235, 63, 2.6], [243, 69, 1.9],
      [251, 81, 1.6], [259, 95, 1.5], [267, 106, 1.9], [274, 112, 2.5], [282, 110, 2.2], [290, 101, 1.7], [298, 90, 1.5],
    ),
    stroke([58, 133, 1.8], [102, 129, 1.4], [150, 126, 1.2], [200, 125, 1.2], [250, 126, 1.2], [296, 129, 1.4], [330, 133, 1.8]),
  ],
};

@Component({
  selector: 'docs-signature-pad-demo',
  imports: [Field, FieldGroup, FieldLabel, Input, SignaturePad, SignaturePadCanvas, SignaturePadClear],
  template: `
    <div t0FieldGroup class="w-full max-w-sm">
      <div t0Field>
        <label t0FieldLabel>Signature</label>
        <div t0SignaturePad [defaultValue]="signed">
          <canvas t0SignaturePadCanvas></canvas>
          <button t0SignaturePadClear>Clear</button>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Or type your name</label>
        <input t0Input autocomplete="name" />
      </div>
    </div>
  `,
})
export class SignaturePadDemo {
  protected readonly signed = SIGNED;
}
