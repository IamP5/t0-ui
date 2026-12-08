import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowRight } from '@lucide/angular';
import { Button } from '@ui-sdk/angular/button';
import { cn } from '@/lib/utils';

/**
 * What the badge announces and where it leads. Upstream's names its latest release. During the beta
 * it leads to the known-issues page, which no other link on the site names.
 */
export const ANNOUNCEMENT = {
  text: 't0-ui is in beta. Known issues',
  path: '/docs/known-issues',
} as const;

// Upstream's components/announcement.tsx: the new-york-v4 Badge, variant secondary, as a link, with
// `bg-muted` over it. These are that badge's classes token for token (registry/new-york-v4/ui/badge.tsx),
// because the registry badge is nova and 2px shorter. Site code only.
const BADGE = cn(
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3',
  'bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90',
  'bg-muted',
);

@Component({
  selector: 'site-announcement',
  imports: [Button, LucideArrowRight, RouterLink],
  // The link is the flex item of the page header, as upstream's is. ui-sdk's Button rides along so an
  // agent finds it.
  host: { class: 'contents' },
  template: `
    <a uiButton data-slot="badge" data-variant="secondary" [routerLink]="announcement.path" [class]="badge">
      {{ announcement.text }} <svg lucideArrowRight />
    </a>
  `,
})
export class Announcement {
  protected readonly announcement = ANNOUNCEMENT;
  protected readonly badge = BADGE;
}
