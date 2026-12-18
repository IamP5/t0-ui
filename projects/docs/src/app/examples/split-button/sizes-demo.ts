import { Component } from '@angular/core';
import { Menu, MenuContent, MenuItem } from '@/components/ui/dropdown-menu/dropdown-menu';
import { SplitButton, SplitButtonAction, SplitButtonTrigger } from '@/components/ui/split-button/split-button';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-split-button-sizes-demo',
  imports: [Menu, MenuContent, MenuItem, PopupLazy, SplitButton, SplitButtonAction, SplitButtonTrigger],
  template: `
    <div class="flex flex-wrap items-center gap-3">
      @for (size of sizes; track size) {
        <div t0SplitButton variant="outline" [size]="size" [attr.aria-label]="size">
          <button t0SplitButtonAction>Deploy {{ size }}</button>
          <ng-container t0Menu>
            <button t0SplitButtonTrigger [aria-label]="size + ' options'"></button>
            <div t0MenuContent align="end">
              <div t0MenuItem value="preview" *t0PopupLazy>Deploy a preview</div>
            </div>
          </ng-container>
        </div>
      }
    </div>
  `,
})
export class SplitButtonSizesDemo {
  protected readonly sizes = ['xs', 'sm', 'default', 'lg'] as const;
}
