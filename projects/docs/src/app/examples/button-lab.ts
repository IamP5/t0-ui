import { Component } from '@angular/core';
import { LucideArrowRight, LucidePlus } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-button-lab',
  imports: [Button, LucideArrowRight, LucidePlus, Spinner],
  template: `
    <div class="flex flex-col gap-4">
      @for (size of sizes; track size) {
        <div class="flex flex-wrap items-center gap-2">
          @for (variant of variants; track variant) {
            <button t0Button [variant]="variant" [size]="size">{{ variant }} {{ size }}</button>
          }
        </div>
      }
      <div class="flex flex-wrap items-center gap-2">
        @for (size of sizes; track size) {
          <button t0Button variant="outline" [size]="size"><svg lucidePlus data-icon="inline-start" /> Add {{ size }}</button>
          <button t0Button variant="outline" [size]="size">
            Next {{ size }} <svg lucideArrowRight data-icon="inline-end" class="rtl:rotate-180" />
          </button>
        }
      </div>
      <div class="flex flex-wrap items-center gap-2">
        @for (size of iconSizes; track size) {
          <button t0Button variant="outline" [size]="size" [attr.aria-label]="'Add, ' + (size === 'icon' ? 'icon default' : size)">
            <svg lucidePlus />
          </button>
        }
        <a t0Button variant="link" href="/components/button">Anchor</a>
        <button t0Button disabled>Disabled</button>
        <button t0Button variant="outline" aria-invalid="true">Invalid</button>
        <button t0Button variant="ghost" aria-expanded="true">Expanded</button>
        <button t0Button variant="secondary" pendingAnnouncement="Saving" (action)="$event.waitUntil(wait(1500))">
          <span data-show="idle">Save</span>
          <span data-show="pending">Saving…</span>
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        @for (size of sizes; track size) {
          <button t0Button variant="outline" [size]="size" pendingAnnouncement="Publishing" (action)="$event.waitUntil(wait(1500))">
            <span class="motion-swap gap-[inherit]">
              <span data-show="idle">Publish {{ size }}</span>
              <span data-show="pending" class="inline-flex items-center gap-[inherit]"><svg t0Spinner aria-hidden="true" [class]="size === 'xs' ? 'size-3' : size === 'sm' ? 'size-3.5' : ''" /> Publishing {{ size }}</span>
            </span>
          </button>
        }
        <button t0Button variant="outline" (action)="$event.waitUntil(wait(1500))">
          Next page
          <span class="motion-swap" data-icon="inline-end">
            <svg lucideArrowRight data-show="idle" class="rtl:rotate-180" />
            <svg t0Spinner data-show="pending" aria-hidden="true" />
          </span>
        </button>
        <button t0Button variant="outline" size="icon" aria-label="Add a page" (action)="$event.waitUntil(wait(1500))">
          <span class="motion-swap">
            <svg lucidePlus data-show="idle" />
            <svg t0Spinner data-show="pending" aria-hidden="true" />
          </span>
        </button>
      </div>
    </div>
  `,
})
export class ButtonLab {
  protected readonly variants = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const;
  // The spinner is `size-4`. A small button draws its icons smaller, and a spinner takes that size from a class.
  protected readonly sizes = ['xs', 'sm', 'default', 'lg'] as const;
  protected readonly iconSizes = ['icon-xs', 'icon-sm', 'icon', 'icon-lg'] as const;

  protected wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
