import { Component, computed, signal } from '@angular/core';
import type { DrawerOpenChange } from '@ui-sdk/angular/drawer';
import { Badge } from '@/components/ui/badge/badge';
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer/drawer';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from '@/components/ui/field/field';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';
import { PopupLazy } from '@/lib/popup';
import { injectIsMobile } from '@/lib/use-mobile';

interface DeliveryTime {
  readonly value: string;
  readonly label: string;
  readonly description: string;
  readonly badge?: string;
}

@Component({
  selector: 'docs-drawer-demo',
  imports: [
    Badge,
    Drawer,
    DrawerBackdrop,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
    Field,
    FieldContent,
    FieldDescription,
    FieldLabel,
    FieldTitle,
    PopupLazy,
    Radio,
    RadioGroup,
  ],
  template: `
    <div class="flex flex-col items-center gap-3">
      <ng-container
        t0Drawer
        [showSwipeHandle]="isMobile()"
        [side]="isMobile() ? 'bottom' : 'right'"
        (beforeOpenChange)="confirm($event)"
      >
        <button t0DrawerTrigger variant="secondary">Open Drawer</button>
        <div t0DrawerBackdrop></div>
        <div t0DrawerContent>
          <ng-container *t0PopupLazy>
            <div t0DrawerHeader>
              <h2 t0DrawerTitle>Pick a delivery time</h2>
              <p t0DrawerDescription>We'll prepare your order as soon as possible.</p>
            </div>
            <div class="flex-1 overflow-y-auto p-4">
              <div
                t0RadioGroup
                aria-label="Delivery time"
                class="gap-2"
                [value]="deliveryTime()"
                (valueChange)="deliveryTime.set($event)"
              >
                @for (time of deliveryTimes; track time.value) {
                  <label t0FieldLabel>
                    <div t0Field orientation="horizontal">
                      <div t0FieldContent>
                        <div t0FieldTitle class="flex items-center gap-2">
                          {{ time.label }}
                          @if (time.badge) {
                            <span t0Badge variant="secondary">{{ time.badge }}</span>
                          }
                        </div>
                        <p t0FieldDescription>{{ time.description }}</p>
                      </div>
                      <button t0Radio [value]="time.value"></button>
                    </div>
                  </label>
                }
              </div>
            </div>
            <div t0DrawerFooter>
              <button t0DrawerClose value="confirm" variant="default" class="h-[34px]">
                Confirm Delivery Time
              </button>
              <button t0DrawerClose variant="outline">Cancel</button>
            </div>
          </ng-container>
        </div>
      </ng-container>
      @if (confirmed(); as time) {
        <p role="status" class="text-sm text-muted-foreground">
          Delivery time confirmed: {{ time.label }}
        </p>
      }
    </div>
  `,
})
export class DrawerDemo {
  protected readonly isMobile = injectIsMobile();
  protected readonly deliveryTimes: readonly DeliveryTime[] = [
    {
      value: 'asap',
      label: 'Standard delivery',
      description: '25–35 min · Driver assigned now',
      badge: 'Fastest',
    },
    { value: '5-00', label: '5:00 PM – 5:15 PM', description: 'Prep starts at 4:45 PM' },
    { value: '5-30', label: '5:30 PM – 5:45 PM', description: "Good if you're heading home" },
    { value: '6-00', label: '6:00 PM – 6:15 PM', description: 'Most popular · High demand' },
    { value: '6-30', label: '6:30 PM – 6:45 PM', description: 'Last slot before kitchen closes' },
  ];
  protected readonly deliveryTime = signal('asap');
  readonly #confirmedValue = signal<string | undefined>(undefined);
  protected readonly confirmed = computed(() =>
    this.deliveryTimes.find((time) => time.value === this.#confirmedValue()),
  );

  protected confirm(change: DrawerOpenChange): void {
    if (!change.value && change.returnValue === 'confirm') this.#confirmedValue.set(this.deliveryTime());
  }
}
