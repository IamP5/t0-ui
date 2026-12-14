import { Component } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { Toolbar, ToolbarButton, ToolbarLink, ToolbarSeparator } from '@/components/ui/toolbar/toolbar';

@Component({
  selector: 'docs-toolbar-links-demo',
  imports: [LucideCheck, Toolbar, ToolbarButton, ToolbarLink, ToolbarSeparator],
  template: `
    <div t0Toolbar aria-label="Pull request">
      <button t0ToolbarButton variant="secondary"><svg lucideCheck data-icon="inline-start" /> Approve</button>
      <div t0ToolbarSeparator></div>
      <a t0ToolbarLink href="#">Files</a>
      <a t0ToolbarLink href="#">Commits</a>
    </div>
  `,
})
export class ToolbarLinksDemo {}
