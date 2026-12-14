import { Component } from '@angular/core';
import { Toolbar, ToolbarButton } from '@/components/ui/toolbar/toolbar';

@Component({
  selector: 'docs-toolbar-disabled-demo',
  imports: [Toolbar, ToolbarButton],
  template: `
    <div class="flex flex-col items-center gap-4">
      <div t0Toolbar aria-label="Message">
        <button t0ToolbarButton>Reply</button>
        <button t0ToolbarButton disabled>Archive</button>
        <button t0ToolbarButton disabled [focusableWhenDisabled]="false">Delete</button>
      </div>
      <div t0Toolbar disabled aria-label="Draft">
        <button t0ToolbarButton>Send</button>
        <button t0ToolbarButton>Schedule</button>
      </div>
    </div>
  `,
})
export class ToolbarDisabledDemo {}
