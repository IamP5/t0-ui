import { Component } from '@angular/core';
import { ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger } from '@/components/ui/confirm-morph/confirm-morph';

@Component({
  selector: 'docs-confirm-morph-sizes-demo',
  imports: [ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger],
  template: `
    <div class="flex flex-col items-center gap-3">
      @for (row of rows; track row.size) {
        <div t0ConfirmMorph>
          <button t0ConfirmMorphTrigger [size]="row.size">{{ row.label }}</button>
          <div t0ConfirmMorphActions>
            <span t0ConfirmMorphQuestion>Sure?</span>
            <button t0ConfirmMorphConfirm [size]="row.size">Yes</button>
            <button t0ConfirmMorphCancel [size]="row.size">No</button>
          </div>
        </div>
      }
    </div>
  `,
})
export class ConfirmMorphSizesDemo {
  protected readonly rows = [
    { size: 'xs', label: 'Clear filter' },
    { size: 'sm', label: 'Leave channel' },
    { size: 'default', label: 'End trial' },
    { size: 'lg', label: 'Reset account' },
  ] as const;
}
