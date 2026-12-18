import { Component, signal } from '@angular/core';
import { MenuContent, MenuHighlight, MenuRadioGroup, MenuRadioItem, Menu } from '@/components/ui/dropdown-menu/dropdown-menu';
import { SplitButton, SplitButtonAction, SplitButtonTrigger } from '@/components/ui/split-button/split-button';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-split-button-demo',
  imports: [Menu, MenuContent, MenuHighlight, MenuRadioGroup, MenuRadioItem, PopupLazy, SplitButton, SplitButtonAction, SplitButtonTrigger],
  template: `
    <div t0SplitButton aria-label="Merge">
      <button t0SplitButtonAction [label]="method()" (action)="$event.waitUntil(merge())"></button>
      <ng-container t0Menu presentation="auto">
        <button t0SplitButtonTrigger aria-label="Merge options"></button>
        <div t0MenuContent align="end" class="w-60">
          <ng-container *t0PopupLazy>
            <span t0MenuHighlight></span>
            <div t0MenuRadioGroup [(value)]="method">
              @for (name of methods; track name) {
                <div t0MenuRadioItem [value]="name" closeOnSelect>{{ name }}</div>
              }
            </div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class SplitButtonDemo {
  protected readonly methods = ['Create a merge commit', 'Squash and merge', 'Rebase and merge'];
  protected readonly method = signal('Squash and merge');

  protected merge(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 800));
  }
}
