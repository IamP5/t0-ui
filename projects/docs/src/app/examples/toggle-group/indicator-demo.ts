import { Component } from '@angular/core';
import { LucideTextAlignCenter, LucideTextAlignEnd, LucideTextAlignStart } from '@lucide/angular';
import { ToggleGroup, ToggleGroupIndicator, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

@Component({
  selector: 'docs-toggle-group-indicator-demo',
  imports: [LucideTextAlignCenter, LucideTextAlignEnd, LucideTextAlignStart, ToggleGroup, ToggleGroupIndicator, ToggleGroupItem],
  template: `
    <div class="flex flex-col items-center gap-4">
      <div t0ToggleGroup variant="outline" [spacing]="0" [defaultValue]="['all']" [deselectable]="false" aria-label="Call filter">
        <span t0ToggleGroupIndicator></span>
        <button t0ToggleGroupItem value="all">All</button>
        <button t0ToggleGroupItem value="missed">Missed</button>
        <button t0ToggleGroupItem value="voicemail">Voicemail</button>
      </div>
      <div t0ToggleGroup [spacing]="1" [defaultValue]="['start']" [deselectable]="false" aria-label="Text alignment">
        <span t0ToggleGroupIndicator></span>
        <button t0ToggleGroupItem value="start" aria-label="Align start">
          <svg lucideTextAlignStart />
        </button>
        <button t0ToggleGroupItem value="center" aria-label="Align center">
          <svg lucideTextAlignCenter />
        </button>
        <button t0ToggleGroupItem value="end" aria-label="Align end">
          <svg lucideTextAlignEnd />
        </button>
      </div>
    </div>
  `,
})
export class ToggleGroupIndicatorDemo {}
