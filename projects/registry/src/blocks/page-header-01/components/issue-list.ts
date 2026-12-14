import { Component } from '@angular/core';
import { Avatar, AvatarFallback } from '@/components/ui/avatar/avatar';
import { Badge } from '@/components/ui/badge/badge';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item/item';

@Component({
  selector: 't0-issue-list',
  imports: [Avatar, AvatarFallback, Badge, Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle],
  template: `
    <div t0ItemGroup aria-label="Issues">
      @for (issue of issues; track issue.id) {
        <div t0Item variant="outline" size="sm" role="listitem">
          <div t0ItemContent>
            <div t0ItemTitle>{{ issue.title }}</div>
            <p t0ItemDescription>{{ issue.id }}, {{ issue.owner }}</p>
          </div>
          <div t0ItemActions>
            <span t0Badge variant="outline" class="max-sm:hidden">{{ issue.label }}</span>
            <span t0Avatar size="sm" aria-hidden="true"><span t0AvatarFallback>{{ issue.initials }}</span></span>
          </div>
        </div>
      }
    </div>
  `,
})
export class IssueList {
  protected readonly issues = [
    { id: 'CHK-138', title: 'Saved card list cuts off the expiry date', label: 'Bug', owner: 'Sofia Ramirez', initials: 'SR' },
    { id: 'CHK-136', title: 'Edit link beside each part of the review step', label: 'Design', owner: 'Emma Collins', initials: 'EC' },
    { id: 'CHK-133', title: 'Show the delivery date before payment', label: 'Research', owner: 'Ava Mitchell', initials: 'AM' },
    { id: 'CHK-131', title: 'Promo code field loses focus after a wrong code', label: 'Bug', owner: 'Marcus Johnson', initials: 'MJ' },
  ];
}
