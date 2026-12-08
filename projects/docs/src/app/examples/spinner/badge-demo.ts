import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-spinner-badge-demo',
  imports: [Badge, Spinner],
  template: `
    <div class="flex items-center gap-4 [--radius:1.2rem]">
      <span t0Badge>
        <svg t0Spinner data-icon="inline-start" aria-hidden="true" />
        Syncing
      </span>
      <span t0Badge variant="secondary">
        <svg t0Spinner data-icon="inline-start" aria-hidden="true" />
        Updating
      </span>
      <span t0Badge variant="outline">
        <svg t0Spinner data-icon="inline-start" aria-hidden="true" />
        Processing
      </span>
    </div>
  `,
})
export class SpinnerBadgeDemo {}
