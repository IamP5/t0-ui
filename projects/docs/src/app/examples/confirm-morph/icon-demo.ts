import { Component, signal } from '@angular/core';
import { LucideTrash2 } from '@lucide/angular';
import { ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger } from '@/components/ui/confirm-morph/confirm-morph';
import { Item, ItemActions, ItemContent, ItemGroup, ItemTitle } from '@/components/ui/item/item';

@Component({
  selector: 'docs-confirm-morph-icon-demo',
  imports: [ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger, Item, ItemActions, ItemContent, ItemGroup, ItemTitle, LucideTrash2],
  template: `
    <div t0ItemGroup #list tabindex="-1" aria-label="Access keys" class="w-full max-w-sm outline-none">
      @for (key of keys(); track key) {
        <div t0Item variant="outline" size="sm">
          <div t0ItemContent>
            <div t0ItemTitle>{{ key }}</div>
          </div>
          <div t0ItemActions>
            <div t0ConfirmMorph (confirm)="revoke(key); list.focus()">
              <button t0ConfirmMorphTrigger variant="ghost" size="icon-sm" [attr.aria-label]="'Revoke ' + key"><svg lucideTrash2 /></button>
              <div t0ConfirmMorphActions>
                <span t0ConfirmMorphQuestion>Revoke?</span>
                <button t0ConfirmMorphConfirm size="sm">Yes</button>
                <button t0ConfirmMorphCancel size="sm">No</button>
              </div>
            </div>
          </div>
        </div>
      } @empty {
        <p class="text-center text-sm text-muted-foreground">No keys left</p>
      }
    </div>
  `,
})
export class ConfirmMorphIconDemo {
  protected readonly keys = signal(['Laptop', 'Build server', 'Old phone']);

  protected revoke(key: string): void {
    this.keys.update((keys) => keys.filter((other) => other !== key));
  }
}
