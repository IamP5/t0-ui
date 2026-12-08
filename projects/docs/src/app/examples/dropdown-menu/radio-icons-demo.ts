import { Component, signal } from '@angular/core';
import { LucideBuilding, LucideCreditCard, LucideWallet } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-radio-icons-demo',
  imports: [
    Menu,
    MenuContent,
    MenuGroupLabel,
    MenuRadioGroup,
    MenuRadioItem,
    MenuTrigger,
    PopupLazy,
    LucideBuilding,
    LucideCreditCard,
    LucideWallet,
  ],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline">Payment Method</button>
      <div t0MenuContent class="min-w-56">
        <ng-container *t0PopupLazy>
          <div t0MenuRadioGroup [(value)]="paymentMethod">
            <div t0MenuGroupLabel>Select Payment Method</div>
            <div t0MenuRadioItem value="card"><svg lucideCreditCard /> Credit Card</div>
            <div t0MenuRadioItem value="paypal"><svg lucideWallet /> PayPal</div>
            <div t0MenuRadioItem value="bank"><svg lucideBuilding /> Bank Transfer</div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuRadioIconsDemo {
  protected readonly paymentMethod = signal('card');
}
