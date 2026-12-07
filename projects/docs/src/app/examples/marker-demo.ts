import { Component } from '@angular/core';
import { LucideGitBranch, LucideSearch } from '@lucide/angular';
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker/marker';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-marker-demo',
  imports: [LucideGitBranch, LucideSearch, Marker, MarkerContent, MarkerIcon, Spinner],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Marker>
        <span t0MarkerIcon><svg lucideGitBranch /></span>
        <span t0MarkerContent>Switched to a new branch</span>
      </div>
      <div t0Marker role="status">
        <span t0MarkerIcon><svg t0Spinner /></span>
        <span t0MarkerContent>Thinking...</span>
      </div>
      <div t0Marker variant="separator">
        <span t0MarkerContent>Conversation compacted</span>
      </div>
      <div t0Marker>
        <span t0MarkerIcon><svg lucideSearch /></span>
        <span t0MarkerContent>Explored 4 files</span>
      </div>
    </div>
  `,
})
export class MarkerDemo {}
