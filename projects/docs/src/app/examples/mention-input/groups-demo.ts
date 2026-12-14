import { Component } from '@angular/core';
import { LucideBell, LucideMegaphone, LucideUsers } from '@lucide/angular';
import { Field, FieldLabel } from '@/components/ui/field/field';
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
  TriggerMenuHighlight,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  TriggerMenuSeparator,
  TriggerMenuStatus,
} from '@/components/ui/mention-input/mention-input';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-mention-input-groups-demo',
  imports: [
    Field,
    FieldLabel,
    LucideBell,
    LucideMegaphone,
    LucideUsers,
    Textarea,
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuEmpty,
    TriggerMenuGroup,
    TriggerMenuGroupLabel,
    TriggerMenuHighlight,
    TriggerMenuInput,
    TriggerMenuItem,
    TriggerMenuItemIcon,
    TriggerMenuList,
    TriggerMenuSeparator,
    TriggerMenuStatus,
  ],
  template: `
    <ng-container t0TriggerMenu [triggers]="triggers">
      <div t0Field class="w-full max-w-sm">
        <label t0FieldLabel>Announcement</label>
        <textarea t0Textarea t0TriggerMenuInput placeholder="Type @ for a person or a group"></textarea>
      </div>
      <div t0TriggerMenuStatus></div>
      <div t0TriggerMenuContent>
        <span t0TriggerMenuHighlight></span>
        <div t0TriggerMenuEmpty>No match</div>
        <div t0TriggerMenuList>
          <div t0TriggerMenuGroup>
            <div t0TriggerMenuGroupLabel>People</div>
            <div t0TriggerMenuItem value="kofi">Kofi Mensah</div>
            <div t0TriggerMenuItem value="wren">Wren Takahashi</div>
            <div t0TriggerMenuItem value="tomasz" label="Tomasz Wójcik" disabled>
              Tomasz Wójcik
              <span class="ms-auto text-muted-foreground">Away</span>
            </div>
          </div>
          <div t0TriggerMenuSeparator></div>
          <div t0TriggerMenuGroup>
            <div t0TriggerMenuGroupLabel>Groups</div>
            <div t0TriggerMenuItem value="here" label="here" [keywords]="['online']">
              <span t0TriggerMenuItemIcon><svg lucideBell /></span>
              Everyone online
            </div>
            <div t0TriggerMenuItem value="design" label="design-team">
              <span t0TriggerMenuItemIcon><svg lucideUsers /></span>
              Design team
            </div>
            <div t0TriggerMenuItem value="everyone" label="everyone">
              <span t0TriggerMenuItemIcon><svg lucideMegaphone /></span>
              Everyone
            </div>
          </div>
        </div>
      </div>
    </ng-container>
  `,
})
export class MentionInputGroupsDemo {
  protected readonly triggers = [{ char: '@' }];
}
