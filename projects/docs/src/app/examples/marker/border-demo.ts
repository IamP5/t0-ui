import { Component } from '@angular/core';
import { LucideFileText, LucideGitBranch, LucideSearch } from '@lucide/angular';
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker/marker';

@Component({
  selector: 'docs-marker-border-demo',
  imports: [LucideFileText, LucideGitBranch, LucideSearch, Marker, MarkerContent, MarkerIcon],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-3 py-12">
      <div t0Marker variant="border">
        <span t0MarkerIcon><svg lucideGitBranch /></span>
        <span t0MarkerContent>Switched to release-candidate</span>
      </div>
      <div t0Marker variant="border">
        <span t0MarkerIcon><svg lucideSearch /></span>
        <span t0MarkerContent>Reviewed 8 related files</span>
      </div>
      <div t0Marker variant="border">
        <span t0MarkerIcon><svg lucideFileText /></span>
        <span t0MarkerContent>Opened implementation notes</span>
      </div>
    </div>
  `,
})
export class MarkerBorderDemo {}
