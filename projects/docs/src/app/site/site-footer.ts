import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { siteConfig } from './config';

@Component({
  selector: 'footer[siteFooter]',
  imports: [Button],
  host: {
    class:
      'group-has-[.docs-nav]/layout:pb-20 group-has-[.section-soft]/layout:bg-surface/40 group-has-[[data-slot=designer]]/layout:hidden group-has-[[data-slot=docs]]/layout:hidden group-has-[.docs-nav]/layout:sm:pb-0 dark:bg-transparent dark:group-has-[.section-soft]/layout:bg-surface/40 3xl:fixed:bg-transparent',
  },
  template: `
    <div class="container-wrapper px-4 xl:px-6">
      <div class="flex h-(--footer-height) items-center justify-between">
        <div class="w-full px-1 text-center text-xs leading-loose text-muted-foreground sm:text-sm">
          Built on
          <a t0Button variant="link" [href]="links.uiSdk" target="_blank" rel="noreferrer" [class]="link">ui-sdk</a>
          in the
          <a t0Button variant="link" [href]="links.shadcn" target="_blank" rel="noreferrer" [class]="link">shadcn</a>
          format. The source code is available on
          <a t0Button variant="link" [href]="links.github" target="_blank" rel="noreferrer" [class]="link">GitHub</a
          >.
        </div>
      </div>
    </div>
  `,
})
export class SiteFooter {
  protected readonly links = siteConfig.links;
  // Upstream's links are plain anchors. These undo the button box so the registry part reads as text.
  protected readonly link =
    'inline h-auto rounded-none border-0 p-0 text-[length:inherit] leading-[inherit] font-medium text-muted-foreground underline underline-offset-4 select-auto';
}
