import { Component, signal } from '@angular/core';
import { LucideCopy, LucideFileText, LucideLink } from '@lucide/angular';
import { Menu, MenuContent, MenuItem } from '@/components/ui/dropdown-menu/dropdown-menu';
import { SplitButton, SplitButtonAction, SplitButtonTrigger } from '@/components/ui/split-button/split-button';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-split-button-actions-demo',
  imports: [LucideCopy, LucideFileText, LucideLink, Menu, MenuContent, MenuItem, PopupLazy, SplitButton, SplitButtonAction, SplitButtonTrigger],
  template: `
    <div t0SplitButton variant="outline" size="sm" aria-label="Page">
      <button t0SplitButtonAction [label]="copied() ? 'Copied' : 'Copy page'" (action)="copy()">
        <svg lucideCopy data-icon="inline-start" />
      </button>
      <ng-container t0Menu (action)="copy()">
        <button t0SplitButtonTrigger aria-label="Other ways to share the page"></button>
        <div t0MenuContent align="end" class="w-52">
          <ng-container *t0PopupLazy>
            <div t0MenuItem value="markdown"><svg lucideFileText /> Copy as Markdown</div>
            <div t0MenuItem value="link"><svg lucideLink /> Copy the link</div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class SplitButtonActionsDemo {
  protected readonly copied = signal(false);
  #timer: ReturnType<typeof setTimeout> | undefined;

  protected copy(): void {
    clearTimeout(this.#timer);
    this.copied.set(true);
    this.#timer = setTimeout(() => this.copied.set(false), 2000);
  }
}
