import { Component, signal } from '@angular/core';
import { LucideCheck, LucideHash, LucideTag } from '@lucide/angular';
import { Chip, ChipGroup } from '@/components/ui/chip-group/chip-group';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';

@Component({
  selector: 'docs-chip-group-lab',
  imports: [Chip, ChipGroup, Field, FieldDescription, FieldLabel, LucideCheck, LucideHash, LucideTag],
  template: `
    <div class="flex flex-col items-start gap-6">
      <div t0ChipGroup multiple [defaultValue]="['marked', 'swapped', 'bare', 'tagged']" aria-label="Every content, selected">
        <button t0Chip value="marked"><svg lucideCheck data-show="selected" /> Marked on</button>
        <button t0Chip value="swapped"><svg lucideHash data-show="idle" /><svg lucideCheck data-show="selected" /> Swapped on</button>
        <button t0Chip value="bare">Bare on</button>
        <button t0Chip value="tagged"><svg lucideTag /> Tagged on</button>
      </div>
      <div t0ChipGroup multiple aria-label="Every content, not selected">
        <button t0Chip value="marked"><svg lucideCheck data-show="selected" /> Marked off</button>
        <button t0Chip value="swapped"><svg lucideHash data-show="idle" /><svg lucideCheck data-show="selected" /> Swapped off</button>
        <button t0Chip value="bare">Bare off</button>
        <button t0Chip value="tagged"><svg lucideTag /> Tagged off</button>
      </div>

      <div t0ChipGroup multiple class="w-56" [defaultValue]="['two']" aria-label="Wraps into lines">
        @for (name of ['one', 'two', 'three', 'four', 'five']; track name) {
          <button t0Chip [value]="name"><svg lucideCheck data-show="selected" /> Line {{ name }}</button>
        }
      </div>

      <div t0ChipGroup orientation="vertical" [defaultValue]="['north']" [loop]="false" aria-label="Column of one choice">
        <button t0Chip value="north"><svg lucideCheck data-show="selected" /> North</button>
        <button t0Chip value="south"><svg lucideCheck data-show="selected" /> South</button>
      </div>

      <div t0ChipGroup multiple disabled [defaultValue]="['locked']" aria-label="Whole group disabled">
        <button t0Chip value="locked"><svg lucideCheck data-show="selected" /> Locked on</button>
        <button t0Chip value="shut"><svg lucideCheck data-show="selected" /> Locked off</button>
      </div>

      <div t0Field class="w-72">
        <label t0FieldLabel>Days in a field</label>
        <div t0ChipGroup multiple [(value)]="days">
          <button t0Chip value="mon"><svg lucideCheck data-show="selected" /> Monday</button>
          <button t0Chip value="tue"><svg lucideCheck data-show="selected" /> Tuesday</button>
        </div>
        <p t0FieldDescription>Chosen: {{ days().join(', ') || 'none' }}</p>
      </div>

      <button t0Chip defaultPressed><svg lucideCheck data-show="selected" /> Alone</button>

      <div t0ChipGroup multiple [defaultValue]="['brand']" aria-label="Colored">
        <button
          t0Chip
          value="brand"
          class="data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary"
        >
          <svg lucideCheck data-show="selected" /> Primary fill
        </button>
      </div>
    </div>
  `,
})
export class ChipGroupLab {
  protected readonly days = signal<string[]>(['mon']);
}
