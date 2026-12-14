import { Component } from '@angular/core';
import { Avatar, AvatarFallback } from '@/components/ui/avatar/avatar';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuHighlight,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  TriggerMenuStatus,
} from '@/components/ui/mention-input/mention-input';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-mention-input-demo',
  imports: [
    Avatar,
    AvatarFallback,
    Field,
    FieldDescription,
    FieldLabel,
    Textarea,
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuEmpty,
    TriggerMenuHighlight,
    TriggerMenuInput,
    TriggerMenuItem,
    TriggerMenuItemIcon,
    TriggerMenuList,
    TriggerMenuStatus,
  ],
  template: `
    <ng-container t0TriggerMenu [triggers]="triggers">
      <div t0Field class="w-full max-w-sm">
        <label t0FieldLabel>Comment</label>
        <textarea t0Textarea t0TriggerMenuInput placeholder="Type @ to mention someone"></textarea>
        <p t0FieldDescription>People you mention get a notification.</p>
      </div>
      <div t0TriggerMenuStatus></div>
      <div t0TriggerMenuContent>
        <span t0TriggerMenuHighlight></span>
        <div t0TriggerMenuEmpty>No one found</div>
        <div t0TriggerMenuList>
          @for (person of people; track person.value) {
            <div t0TriggerMenuItem [value]="person.value" [label]="person.label" [keywords]="[person.team]">
              <span t0TriggerMenuItemIcon>
                <span t0Avatar size="sm"><span t0AvatarFallback>{{ person.initials }}</span></span>
              </span>
              <span class="truncate">{{ person.label }}</span>
              <span class="ms-auto text-muted-foreground">{{ person.team }}</span>
            </div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class MentionInputDemo {
  protected readonly triggers = [{ char: '@' }];
  protected readonly people = [
    { value: 'hollis', label: 'Hollis Grant', initials: 'HG', team: 'Design' },
    { value: 'ines', label: 'Inès Moreau', initials: 'IM', team: 'Support' },
    { value: 'kofi', label: 'Kofi Mensah', initials: 'KM', team: 'Sales' },
    { value: 'wren', label: 'Wren Takahashi', initials: 'WT', team: 'Design' },
    { value: 'tomasz', label: 'Tomasz Wójcik', initials: 'TW', team: 'Legal' },
  ];
}
