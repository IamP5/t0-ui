import { Component } from '@angular/core';
import { LucideCloud } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty/empty';

// Upstream draws tabler's IconCloud. t0-ui draws lucide only, so this is lucide's glyph of the same name.
@Component({
  selector: 'docs-empty-outline-demo',
  imports: [Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, LucideCloud],
  template: `
    <div t0Empty class="border border-dashed">
      <div t0EmptyHeader>
        <div t0EmptyMedia variant="icon">
          <svg lucideCloud />
        </div>
        <div t0EmptyTitle>Cloud Storage Empty</div>
        <div t0EmptyDescription>Upload files to your cloud storage to access them anywhere.</div>
      </div>
      <div t0EmptyContent>
        <button t0Button variant="outline" size="sm">Upload Files</button>
      </div>
    </div>
  `,
})
export class EmptyOutlineDemo {}
