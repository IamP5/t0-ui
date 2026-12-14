import { Component, computed, signal } from '@angular/core';
import { LucideClock } from '@lucide/angular';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from '@/components/ui/segmented-control/segmented-control';
import { Select, SelectContent, SelectGroup, SelectHighlight, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { PopupLazy } from '@/lib/popup';

type Clock = '12h' | '24h';

/** The times of a day from 00:00, one every `step` minutes. The value is the same on both clocks. */
function timeSlots(step: number, clock: Clock) {
  return Array.from({ length: Math.ceil(1440 / step) }, (_, index) => {
    const hour = Math.floor((index * step) / 60);
    const minute = String((index * step) % 60).padStart(2, '0');
    const value = String(hour).padStart(2, '0') + ':' + minute;
    return { value, label: clock === '24h' ? value : (hour % 12 || 12) + ':' + minute + (hour < 12 ? ' AM' : ' PM') };
  });
}

@Component({
  selector: 'docs-select-time-slots-demo',
  imports: [
    Field,
    FieldLabel,
    LucideClock,
    PopupLazy,
    SegmentedControl,
    SegmentedControlIndicator,
    SegmentedControlItem,
    Select,
    SelectContent,
    SelectGroup,
    SelectHighlight,
    SelectItem,
    SelectTrigger,
    SelectValue,
  ],
  template: `
    <div class="flex w-full max-w-56 flex-col gap-4">
      <div t0Field>
        <label t0FieldLabel>Start time</label>
        <ng-container t0Select [items]="slots()" [(value)]="time">
          <button t0SelectTrigger class="w-full tabular-nums">
            <svg lucideClock class="text-muted-foreground" />
            <span t0SelectValue></span>
          </button>
          <div t0SelectContent class="max-h-64 scroll-py-24 hover:scroll-py-0 tabular-nums">
            <ng-container *t0PopupLazy>
              <span t0SelectHighlight></span>
              <div t0SelectGroup>
                @for (slot of slots(); track slot.value) {
                  <div t0SelectItem [value]="slot.value">{{ slot.label }}</div>
                }
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>
      <div t0SegmentedControl [(value)]="clock" size="sm" aria-label="Clock">
        <span t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem value="12h">12 hours</button>
        <button t0SegmentedControlItem value="24h">24 hours</button>
      </div>
    </div>
  `,
})
export class SelectTimeSlotsDemo {
  protected readonly time = signal<string | null>('14:30');
  protected readonly clock = signal<Clock>('12h');
  protected readonly slots = computed(() => timeSlots(30, this.clock()));
}
