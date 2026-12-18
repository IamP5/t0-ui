import { Component, signal } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxHighlight,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox/combobox';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

const USERS = ['shadcn', 'maxleiter', 'evilrabbit', 'pranathip', 'jorgezreik', 'shuding', 'rauchg'];

@Component({
  selector: 't0-assign-issue',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Combobox,
    ComboboxChip,
    ComboboxChips,
    ComboboxChipsInput,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxHighlight,
    ComboboxItem,
    ComboboxList,
    LucidePlus,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    <div t0Card class="w-full max-w-sm" size="sm">
      <div t0CardHeader class="border-b">
        <div t0CardTitle class="text-sm">Assign Issue</div>
        <div t0CardDescription class="text-sm">Select users to assign to this issue.</div>
        <div t0CardAction>
          <ng-container t0Tooltip>
            <button t0Button t0TooltipTrigger variant="outline" size="icon-xs"><svg lucidePlus /></button>
            <div t0TooltipContent>Add user</div>
          </ng-container>
        </div>
      </div>
      <div t0CardContent>
        <ng-container t0Combobox multiple [autoHighlight]="true" [items]="users" [(value)]="assignees">
          <div t0ComboboxChips #chips>
            @for (username of assignees(); track username) {
              <span t0ComboboxChip [value]="username">
                <span t0Avatar class="size-4">
                  <img t0AvatarImage [src]="'https://github.com/' + username + '.png'" [alt]="username" />
                  <span t0AvatarFallback>{{ username.charAt(0) }}</span>
                </span>
                {{ username }}
              </span>
            }
            <input
              t0ComboboxChipsInput
              aria-label="Assignees"
              [placeholder]="assignees().length > 0 ? '' : 'Select a item...'"
            />
          </div>
          <div t0ComboboxContent [anchor]="chips">
            <div t0ComboboxEmpty>No users found.</div>
            <div t0ComboboxList>
              <span t0ComboboxHighlight></span>
              @for (username of users; track username) {
                <div t0ComboboxItem [value]="username">
                  <span t0Avatar class="size-5">
                    <img t0AvatarImage [src]="'https://github.com/' + username + '.png'" [alt]="username" />
                    <span t0AvatarFallback>{{ username.charAt(0) }}</span>
                  </span>
                  {{ username }}
                </div>
              }
            </div>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class AssignIssue {
  protected readonly users = USERS;
  protected readonly assignees = signal<string[]>([USERS[0]!]);
}
