import { Component, signal } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup, ButtonGroupSeparator } from '@/components/ui/button-group/button-group';
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-button-group-split-menu-demo',
  imports: [
    Button,
    ButtonGroup,
    ButtonGroupSeparator,
    LucideChevronDown,
    Menu,
    MenuContent,
    MenuRadioGroup,
    MenuRadioItem,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <div
      t0ButtonGroup
      aria-label="Merge"
      class="motion-press not-has-[>[data-slot=button]:active]:[--motion-press-scale:1] *:[--motion-press-scale:1]"
    >
      <button t0Button>{{ method() }}</button>
      <div t0ButtonGroupSeparator orientation="vertical"></div>
      <ng-container t0Menu>
        <button t0MenuTrigger variant="default" size="icon" aria-label="Merge method">
          <svg lucideChevronDown class="motion-morph group-aria-expanded/button:rotate-180" />
        </button>
        <div t0MenuContent align="end" class="w-60">
          <div t0MenuRadioGroup [(value)]="method" *t0PopupLazy>
            @for (name of methods; track name) {
              <div t0MenuRadioItem [value]="name" closeOnSelect>{{ name }}</div>
            }
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class ButtonGroupSplitMenuDemo {
  protected readonly methods = ['Create a merge commit', 'Squash and merge', 'Rebase and merge'];
  protected readonly method = signal('Squash and merge');
}
