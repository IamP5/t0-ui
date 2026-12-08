import { Component } from '@angular/core';
import { LucideArrowUpRight } from '@lucide/angular';
import { BadgeLink } from '@/components/ui/badge/badge';

@Component({
  selector: 'docs-badge-link-demo',
  imports: [BadgeLink, LucideArrowUpRight],
  template: `
    <a t0BadgeLink href="#link">
      Open Link
      <svg lucideArrowUpRight data-icon="inline-end" />
    </a>
  `,
})
export class BadgeLinkDemo {}
