import { Component, computed, signal } from '@angular/core';
import { LucideCheck, LucideCopy } from '@lucide/angular';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-action-swap-lab',
  imports: [ActionSwap, ActionSwapItem, Button, LucideCheck, LucideCopy, Spinner],
  template: `
    <div class="flex flex-col items-start gap-6 text-sm">
      <button t0Button variant="secondary" (action)="step.set(step() + 1)">Next state</button>

      <div class="flex flex-wrap items-center gap-4">
        @for (variant of variants; track variant) {
          <button t0Button [variant]="variant">
            <span t0ActionSwap [value]="state()">
              <span t0ActionSwapItem value="idle">Send {{ variant }}</span>
              <span t0ActionSwapItem value="busy"><svg t0Spinner aria-hidden="true" /> Sending the {{ variant }} one</span>
              <span t0ActionSwapItem value="done"><svg lucideCheck /> Sent {{ variant }}</span>
            </span>
          </button>
        }
      </div>

      <div class="flex flex-wrap items-center gap-4">
        @for (size of sizes; track size) {
          <button t0Button variant="outline" [size]="size">
            <span t0ActionSwap [value]="state()">
              <span t0ActionSwapItem value="idle">Upload {{ size }}</span>
              <span t0ActionSwapItem value="busy"><svg t0Spinner aria-hidden="true" /> Uploading the {{ size }} file</span>
              <span t0ActionSwapItem value="done"><svg lucideCheck /> Uploaded {{ size }}</span>
            </span>
          </button>
        }
        <button t0Button variant="outline" size="icon" aria-label="Copy">
          <span t0ActionSwap [value]="state()">
            <span t0ActionSwapItem value="idle"><svg lucideCopy /></span>
            <span t0ActionSwapItem value="busy"><svg t0Spinner aria-hidden="true" /></span>
            <span t0ActionSwapItem value="done"><svg lucideCheck /></span>
          </span>
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <button t0Button variant="outline">
          <span t0ActionSwap stable [value]="state()">
            <span t0ActionSwapItem value="idle">Keep the width</span>
            <span t0ActionSwapItem value="busy"><svg t0Spinner aria-hidden="true" /> Keeping the width of the widest</span>
            <span t0ActionSwapItem value="done"><svg lucideCheck /> Kept</span>
          </span>
        </button>
        <button t0Button variant="outline" dir="rtl" lang="ar">
          <span t0ActionSwap [value]="state()">
            <span t0ActionSwapItem value="idle">حفظ</span>
            <span t0ActionSwapItem value="busy"><svg t0Spinner aria-hidden="true" /> جارٍ حفظ التغييرات</span>
            <span t0ActionSwapItem value="done"><svg lucideCheck /> تم الحفظ</span>
          </span>
        </button>
      </div>

      <p>
        The draft is
        <span t0ActionSwap [value]="state()" class="font-medium">
          <span t0ActionSwapItem value="idle">not saved</span>
          <span t0ActionSwapItem value="busy">on its way to the server</span>
          <span t0ActionSwapItem value="done">saved</span>
        </span>
        since you opened it.
      </p>

      <div class="w-72 rounded-lg border p-3">
        <div t0ActionSwap [value]="state()" class="w-full justify-items-start">
          <span t0ActionSwapItem value="idle">At the start of a wide box</span>
          <span t0ActionSwapItem value="busy" class="flex-col items-start">
            <span class="font-medium">Two lines</span>
            <span class="text-muted-foreground">The height follows too</span>
          </span>
          <span t0ActionSwapItem value="done">One line</span>
        </div>
      </div>

      <div t0ActionSwap [value]="state()">
        <span t0ActionSwapItem value="idle" class="px-1"><button t0Button variant="outline">Remove member</button></span>
        <span t0ActionSwapItem value="busy" class="gap-2 px-1">
          <button t0Button variant="ghost">Back</button>
          <button t0Button variant="destructive">Yes, remove</button>
        </span>
      </div>
    </div>
  `,
})
export class ActionSwapLab {
  protected readonly variants = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const;
  protected readonly sizes = ['xs', 'sm', 'default', 'lg'] as const;
  protected readonly step = signal(0);
  protected readonly state = computed(() => ['idle', 'busy', 'done'][this.step() % 3]!);
}
