import { Component } from '@angular/core';
import { ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger } from '@/components/ui/confirm-morph/confirm-morph';

@Component({
  selector: 'docs-confirm-morph-sizes-demo',
  imports: [ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-3 text-sm">
      @for (row of rows; track row.size) {
        <div class="flex items-center justify-between gap-3">
          {{ row.name }}
          <div t0ConfirmMorph>
            <button t0ConfirmMorphTrigger [size]="row.size">{{ row.label }}</button>
            <div t0ConfirmMorphActions>
              <span t0ConfirmMorphQuestion>Sure?</span>
              <button t0ConfirmMorphConfirm [size]="row.size">Yes</button>
              <button t0ConfirmMorphCancel [size]="row.size">No</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ConfirmMorphSizesDemo {
  protected readonly rows = [
    { size: 'xs', name: 'Filter', label: 'Clear' },
    { size: 'sm', name: 'Channel', label: 'Leave' },
    { size: 'default', name: 'Trial', label: 'End' },
    { size: 'lg', name: 'Account', label: 'Reset' },
  ] as const;
}
