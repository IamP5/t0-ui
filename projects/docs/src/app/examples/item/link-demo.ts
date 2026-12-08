import { Component } from '@angular/core';
import { LucideChevronRight, LucideExternalLink } from '@lucide/angular';
import { ItemActions, ItemContent, ItemDescription, ItemLink, ItemTitle } from '@/components/ui/item/item';

@Component({
  selector: 'docs-item-link-demo',
  imports: [ItemActions, ItemContent, ItemDescription, ItemLink, ItemTitle, LucideChevronRight, LucideExternalLink],
  template: `
    <div class="flex w-full max-w-md flex-col gap-4">
      <a t0ItemLink href="#">
        <div t0ItemContent>
          <div t0ItemTitle>Visit our documentation</div>
          <p t0ItemDescription>Learn how to get started with our components.</p>
        </div>
        <div t0ItemActions>
          <svg lucideChevronRight class="size-4" />
        </div>
      </a>
      <a t0ItemLink variant="outline" href="#" target="_blank" rel="noopener noreferrer">
        <div t0ItemContent>
          <div t0ItemTitle>External resource</div>
          <p t0ItemDescription>Opens in a new tab with security attributes.</p>
        </div>
        <div t0ItemActions>
          <svg lucideExternalLink class="size-4" />
        </div>
      </a>
    </div>
  `,
})
export class ItemLinkDemo {}
