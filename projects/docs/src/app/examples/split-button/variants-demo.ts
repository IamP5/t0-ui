import { Component } from '@angular/core';
import { Menu, MenuContent, MenuItem } from '@/components/ui/dropdown-menu/dropdown-menu';
import { SplitButton, SplitButtonAction, SplitButtonTrigger } from '@/components/ui/split-button/split-button';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-split-button-variants-demo',
  imports: [Menu, MenuContent, MenuItem, PopupLazy, SplitButton, SplitButtonAction, SplitButtonTrigger],
  template: `
    <div class="flex flex-wrap items-center gap-3">
      @for (variant of variants; track variant) {
        <div t0SplitButton [variant]="variant" [attr.aria-label]="variant">
          <button t0SplitButtonAction>Build {{ variant }}</button>
          <ng-container t0Menu>
            <button t0SplitButtonTrigger [aria-label]="variant + ' options'"></button>
            <div t0MenuContent align="end">
              <div t0MenuItem value="later" *t0PopupLazy>Build later</div>
            </div>
          </ng-container>
        </div>
      }
    </div>
  `,
})
export class SplitButtonVariantsDemo {
  protected readonly variants = ['default', 'secondary', 'outline', 'destructive'] as const;
}
