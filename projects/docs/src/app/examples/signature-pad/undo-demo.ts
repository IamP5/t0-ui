import { Component } from '@angular/core';
import { LucideTrash2, LucideUndo2 } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { SignaturePad, SignaturePadCanvas, SignaturePadClear } from '@/components/ui/signature-pad/signature-pad';

@Component({
  selector: 'docs-signature-pad-undo-demo',
  imports: [Button, LucideTrash2, LucideUndo2, SignaturePad, SignaturePadCanvas, SignaturePadClear],
  template: `
    <div t0SignaturePad #pad="t0SignaturePad" class="max-w-sm">
      <canvas t0SignaturePadCanvas aria-label="Initials"></canvas>
      <div class="flex justify-end gap-1">
        <button t0Button variant="ghost" size="icon" aria-label="Undo the last stroke" [disabled]="!pad.state().value" focusableWhenDisabled (action)="pad.undo()">
          <svg lucideUndo2 />
        </button>
        <button t0SignaturePadClear size="icon" aria-label="Clear the initials"><svg lucideTrash2 /></button>
      </div>
    </div>
  `,
})
export class SignaturePadUndoDemo {}
