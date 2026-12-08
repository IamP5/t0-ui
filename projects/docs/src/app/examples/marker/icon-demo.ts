import { Component } from '@angular/core';
import { LucideBookOpenCheck, LucideGitBranch, LucideSearch } from '@lucide/angular';
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker/marker';

@Component({
  selector: 'docs-marker-icon-demo',
  imports: [LucideBookOpenCheck, LucideGitBranch, LucideSearch, Marker, MarkerContent, MarkerIcon],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-12 py-12">
      <div t0Marker>
        <span t0MarkerIcon><svg lucideGitBranch /></span>
        <span t0MarkerContent>Switched to a new branch</span>
      </div>
      <div t0Marker variant="separator">
        <span t0MarkerIcon><svg lucideSearch /></span>
        <span t0MarkerContent>Explored 4 files</span>
      </div>
      <div t0Marker class="flex-col">
        <span t0MarkerIcon><svg lucideBookOpenCheck /></span>
        <span t0MarkerContent>Syncing completed</span>
      </div>
    </div>
  `,
})
export class MarkerIconDemo {}
