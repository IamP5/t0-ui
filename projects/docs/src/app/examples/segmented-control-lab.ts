import { Component, signal } from '@angular/core';
import { LucideGrid2x2, LucideList } from '@lucide/angular';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@/components/ui/segmented-control/segmented-control';

@Component({
  selector: 'docs-segmented-control-lab',
  imports: [
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
    LucideGrid2x2,
    LucideList,
    SegmentedControl,
    SegmentedControlIndicator,
    SegmentedControlItem,
  ],
  template: `
    <div class="flex flex-col items-start gap-6">
      @for (size of sizes; track size) {
        <div class="flex flex-wrap items-start gap-4">
          <div t0SegmentedControl [size]="size" defaultValue="list" [attr.aria-label]="'View ' + size">
            <span t0SegmentedControlIndicator></span>
            <button t0SegmentedControlItem value="list">List {{ size }}</button>
            <button t0SegmentedControlItem value="board">Board {{ size }}</button>
            <button t0SegmentedControlItem value="calendar">Calendar {{ size }}</button>
          </div>
          <div t0SegmentedControl [size]="size" defaultValue="rows" [attr.aria-label]="'Layout with icons ' + size">
            <span t0SegmentedControlIndicator></span>
            <button t0SegmentedControlItem value="rows"><svg lucideList data-icon="inline-start" /> Rows {{ size }}</button>
            <button t0SegmentedControlItem value="tiles">Tiles {{ size }} <svg lucideGrid2x2 data-icon="inline-end" /></button>
          </div>
        </div>
      }

      <div class="flex flex-wrap items-start gap-4">
        @for (size of sizes; track size) {
          <div
            t0SegmentedControl
            orientation="vertical"
            [size]="size"
            defaultValue="middle"
            [attr.aria-label]="'Position vertical-' + size"
          >
            <span t0SegmentedControlIndicator></span>
            <button t0SegmentedControlItem value="top">Top vertical-{{ size }}</button>
            <button t0SegmentedControlItem value="middle">Middle vertical-{{ size }}</button>
            <button t0SegmentedControlItem value="bottom">Bottom vertical-{{ size }}</button>
          </div>
        }
      </div>

      <div class="flex flex-wrap items-start gap-4">
        <div t0SegmentedControl aria-label="Nothing chosen">
          <span t0SegmentedControlIndicator></span>
          <button t0SegmentedControlItem value="hot">Hot</button>
          <button t0SegmentedControlItem value="cold">Cold</button>
        </div>
        <div t0SegmentedControl defaultValue="home" aria-label="Follows the pointer">
          <span t0SegmentedControlIndicator followHover></span>
          <button t0SegmentedControlItem value="home">Home</button>
          <button t0SegmentedControlItem value="work">Work</button>
          <button t0SegmentedControlItem value="travel">Travel</button>
        </div>
        <div t0SegmentedControl defaultValue="first" [loop]="false" aria-label="Stops at the ends">
          <span t0SegmentedControlIndicator></span>
          <button t0SegmentedControlItem value="first">First</button>
          <button t0SegmentedControlItem value="second">Second</button>
          <button t0SegmentedControlItem value="third">Third</button>
        </div>
      </div>

      <div class="flex flex-wrap items-start gap-4">
        <div t0SegmentedControl defaultValue="on" disabled aria-label="Whole control disabled">
          <span t0SegmentedControlIndicator></span>
          <button t0SegmentedControlItem value="on">Locked on</button>
          <button t0SegmentedControlItem value="off">Locked off</button>
        </div>
        <div t0SegmentedControl defaultValue="free" aria-label="One item disabled">
          <span t0SegmentedControlIndicator></span>
          <button t0SegmentedControlItem value="free">Available</button>
          <button t0SegmentedControlItem value="taken" disabled>Sold out</button>
          <button t0SegmentedControlItem value="soon">Preorder</button>
        </div>
        <div t0SegmentedControl defaultValue="stable" readOnly aria-label="Read-only channel">
          <span t0SegmentedControlIndicator></span>
          <button t0SegmentedControlItem value="stable">Stable</button>
          <button t0SegmentedControlItem value="nightly">Nightly</button>
        </div>
      </div>

      <div t0Field [invalid]="true" class="w-72">
        <label t0FieldLabel>Plan in an invalid field</label>
        <div t0SegmentedControl class="w-full" required name="plan">
          <span t0SegmentedControlIndicator></span>
          <button t0SegmentedControlItem value="hobby">Hobby</button>
          <button t0SegmentedControlItem value="team">Team</button>
        </div>
        <p t0FieldDescription>You can change it later.</p>
        <p t0FieldError>Choose a plan.</p>
      </div>

      <div class="w-56">
        <div t0SegmentedControl defaultValue="Saturday" aria-label="Day in a narrow place">
          <span t0SegmentedControlIndicator></span>
          @for (day of days; track day) {
            <button t0SegmentedControlItem [value]="day">{{ day }}</button>
          }
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <div t0SegmentedControl [value]="'kept'" aria-label="Kept by its parent">
          <span t0SegmentedControlIndicator></span>
          <button t0SegmentedControlItem value="kept">Kept</button>
          <button t0SegmentedControlItem value="refused">Refused</button>
        </div>
        <div t0SegmentedControl [(value)]="unit" aria-label="Controlled unit">
          <span t0SegmentedControlIndicator></span>
          <button t0SegmentedControlItem value="metric">Metric</button>
          <button t0SegmentedControlItem value="imperial">Imperial</button>
        </div>
        <span class="text-sm text-muted-foreground">Unit: {{ unit() }}</span>
      </div>
    </div>
  `,
})
export class SegmentedControlLab {
  protected readonly sizes = ['sm', 'default', 'lg'] as const;
  protected readonly unit = signal<string | null>('metric');
  protected readonly days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
}
