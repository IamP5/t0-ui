import { Component } from '@angular/core';
import { SignaturePad, SignaturePadCanvas, type Signature } from '@/components/ui/signature-pad/signature-pad';

type Point = readonly [x: number, y: number, width: number];
const stroke = (...points: readonly Point[]) => points.map(([x, y, width]) => ({ x, y, width }));

// What valueChange gave when it was signed.
const SIGNED: Signature = {
  width: 384,
  height: 154,
  strokes: [
    stroke([58, 112, 2], [66, 97, 2], [72, 83, 2.1], [77, 69, 2.2], [79, 57, 2.3], [78, 46, 2.3], [74, 38, 2.4], [69, 31, 2.4], [62, 27, 2.5], [56, 26, 2.6]),
    stroke([62, 33, 2], [78, 27, 2], [96, 29, 2], [108, 38, 2.1], [111, 51, 2.2], [105, 63, 2.2], [93, 70, 2.1], [78, 71, 2.1], [66, 64, 2.2], [62, 53, 2.2], [65, 41, 2.2]),
    stroke(
      [96, 79, 2], [112, 83, 2.1], [113, 91, 2.6], [109, 86, 2.4], [117, 73, 2], [135, 72, 2], [145, 84, 2.1], [141, 91, 2.6], [141, 83, 2.3],
      [155, 77, 2], [172, 85, 2], [175, 97, 2.3], [170, 97, 2.6], [177, 87, 2.1], [195, 85, 2], [206, 95, 2.1], [203, 101, 2.6], [202, 93, 2.3],
      [215, 82, 2], [232, 85, 2], [237, 95, 2.4], [232, 94, 2.5], [237, 82, 2.1], [254, 78, 2], [267, 87, 2.1], [266, 96, 2.5], [263, 89, 2.4],
      [275, 79, 2], [292, 82, 2], [299, 94, 2.3],
    ),
    stroke([62, 129, 1.5], [99, 123, 1.5], [137, 119, 1.5], [174, 115, 1.5], [212, 113, 1.5], [249, 113, 1.5], [287, 115, 1.5], [324, 119, 1.5]),
  ],
};

@Component({
  selector: 'docs-signature-pad-read-only-demo',
  imports: [SignaturePad, SignaturePadCanvas],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-2">
      <div t0SignaturePad readOnly [value]="signed">
        <canvas t0SignaturePadCanvas aria-label="Signature of Robin Marsh"></canvas>
      </div>
      <p class="text-sm text-muted-foreground">Signed by Robin Marsh on May 4, 2026.</p>
    </div>
  `,
})
export class SignaturePadReadOnlyDemo {
  protected readonly signed = SIGNED;
}
