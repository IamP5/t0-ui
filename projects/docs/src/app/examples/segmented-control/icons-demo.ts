import { Component } from '@angular/core';
import { LucideMonitor, LucideMoon, LucideSun } from '@lucide/angular';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@/components/ui/segmented-control/segmented-control';

@Component({
  selector: 'docs-segmented-control-icons-demo',
  imports: [LucideMonitor, LucideMoon, LucideSun, SegmentedControl, SegmentedControlIndicator, SegmentedControlItem],
  template: `
    <div class="flex flex-col items-center gap-4">
      <div t0SegmentedControl defaultValue="light" aria-label="Theme">
        <span t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem value="light"><svg lucideSun data-icon="inline-start" /> Light</button>
        <button t0SegmentedControlItem value="dark"><svg lucideMoon data-icon="inline-start" /> Dark</button>
        <button t0SegmentedControlItem value="system"><svg lucideMonitor data-icon="inline-start" /> System</button>
      </div>
      <div t0SegmentedControl defaultValue="light" aria-label="Icon only">
        <span t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem value="light" aria-label="Use light">
          <svg lucideSun />
        </button>
        <button t0SegmentedControlItem value="dark" aria-label="Use dark">
          <svg lucideMoon />
        </button>
        <button t0SegmentedControlItem value="system" aria-label="Use system">
          <svg lucideMonitor />
        </button>
      </div>
    </div>
  `,
})
export class SegmentedControlIconsDemo {}
