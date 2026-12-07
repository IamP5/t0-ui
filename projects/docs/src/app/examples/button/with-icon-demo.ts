import { Component } from '@angular/core';
import { LucideGitBranch, LucideGitFork } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';

// Upstream draws tabler's IconGitBranch and IconGitFork. t0-ui draws lucide only, so these are lucide's glyphs of the same names.
@Component({
  selector: 'docs-button-with-icon-demo',
  imports: [Button, LucideGitBranch, LucideGitFork],
  template: `
    <div class="flex gap-2">
      <button t0Button variant="outline"><svg lucideGitBranch data-icon="inline-start" /> New Branch</button>
      <button t0Button variant="outline">
        Fork
        <svg lucideGitFork data-icon="inline-end" />
      </button>
    </div>
  `,
})
export class ButtonWithIconDemo {}
