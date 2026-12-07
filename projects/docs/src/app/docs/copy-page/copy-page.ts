import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { SiteIcon, tablerCheck, tablerCopy } from '../../site/icons';
import { CHROME_BUTTON } from '../../site/config';

const COPIED_MS = 2000;

// Copies the page as markdown. Upstream's DocsCopyPage also has an open-in menu beside the button.
@Component({
  selector: 'docs-copy-page',
  imports: [Button, SiteIcon],
  host: { class: 'contents' },
  template: `
    <div class="group/buttons relative flex rounded-lg bg-secondary">
      <button t0Button variant="secondary" size="sm" (action)="copy()" [class]="['h-8 gap-1.5 shadow-none md:h-7 md:text-[0.8rem]', chrome]">
        <svg [siteIcon]="copied() ? check : copyIcon" class="size-4" />
        Copy Page
      </button>
    </div>
  `,
})
export class CopyPage {
  readonly markdown = input.required<string>();

  protected readonly copied = signal(false);
  protected readonly check = tablerCheck;
  protected readonly copyIcon = tablerCopy;
  protected readonly chrome = CHROME_BUTTON;

  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));
  }

  protected async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.markdown());
    this.copied.set(true);
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.copied.set(false), COPIED_MS);
  }
}
