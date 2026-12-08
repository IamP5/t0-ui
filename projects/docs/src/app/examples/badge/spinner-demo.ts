import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-badge-spinner-demo',
  imports: [Badge, Spinner],
  template: `
    <div class="flex flex-wrap gap-2">
      <span t0Badge variant="destructive">
        <svg t0Spinner data-icon="inline-start" />
        Deleting
      </span>
      <span t0Badge variant="secondary">
        Generating
        <svg t0Spinner data-icon="inline-end" />
      </span>
    </div>
  `,
})
export class BadgeSpinnerDemo {}
