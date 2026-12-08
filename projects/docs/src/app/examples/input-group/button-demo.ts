import { Component, DestroyRef, inject, signal } from '@angular/core';
import { LucideCheck, LucideCopy, LucideInfo, LucideStar } from '@lucide/angular';
import { buttonVariants } from '@/components/ui/button/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  inputGroupButtonVariants,
} from '@/components/ui/input-group/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';
import { cn } from '@/lib/utils';

// Upstream draws tabler's IconCopy, IconCheck, IconInfoCircle and IconStar. t0-ui draws lucide only, so these are
// lucide's glyphs of the same names. A popover trigger is a ui-sdk part, so it takes the input group button's classes
// instead of being a t0InputGroupButton: one element holds one ui-sdk part. Its content sits outside the group, which
// upstream portals it out of, so it does not take the group's --radius.
@Component({
  selector: 'docs-input-group-button-demo',
  imports: [
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
    LucideCheck,
    LucideCopy,
    LucideInfo,
    LucideStar,
    Popover,
    PopoverContent,
    PopoverTrigger,
    PopupLazy,
  ],
  template: `
    <div class="grid w-full max-w-sm gap-6">
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Profile link" placeholder="https://x.com/shadcn" readOnly />
        <div t0InputGroupAddon align="inline-end">
          <button t0InputGroupButton aria-label="Copy" title="Copy" size="icon-xs" (action)="copy('https://x.com/shadcn')">
            @if (copied()) {
              <svg lucideCheck />
            } @else {
              <svg lucideCopy />
            }
          </button>
        </div>
      </div>
      <ng-container t0Popover>
        <div t0InputGroup class="[--radius:9999px]">
          <div t0InputGroupAddon>
            <button t0PopoverTrigger [class]="infoButton" aria-label="Connection info">
              <svg lucideInfo />
            </button>
          </div>
          <div t0InputGroupAddon class="pl-1.5 text-muted-foreground">https://</div>
          <input t0InputGroupInput aria-label="Secure address" />
          <div t0InputGroupAddon align="inline-end">
            <button
              t0InputGroupButton
              size="icon-xs"
              aria-label="Favorite"
              [attr.aria-pressed]="favorite()"
              (action)="favorite.set(!favorite())"
            >
              <svg
                lucideStar
                [attr.data-favorite]="favorite()"
                class="data-[favorite=true]:fill-blue-600 data-[favorite=true]:stroke-blue-600"
              />
            </button>
          </div>
        </div>
        <div t0PopoverContent align="start" class="flex flex-col gap-1 rounded-xl text-sm">
          <ng-container *t0PopupLazy>
            <p class="font-medium">Your connection is not secure.</p>
            <p>You should not enter any sensitive information on this site.</p>
          </ng-container>
        </div>
      </ng-container>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Keywords" placeholder="Type to search..." />
        <div t0InputGroupAddon align="inline-end">
          <button t0InputGroupButton variant="secondary">Search</button>
        </div>
      </div>
    </div>
  `,
})
export class InputGroupButtonDemo {
  protected readonly infoButton = cn(buttonVariants({ variant: 'secondary' }), inputGroupButtonVariants({ size: 'icon-xs' }));
  protected readonly copied = signal(false);
  protected readonly favorite = signal(false);

  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));
  }

  protected async copy(text: string) {
    await navigator.clipboard?.writeText(text);
    this.copied.set(true);
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.copied.set(false), 2000);
  }
}
