import { Component } from '@angular/core';
import { LucideCopy, LucidePlus } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group/input-group';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectHighlight,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Separator } from '@/components/ui/separator/separator';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 't0-invite-team',
  imports: [
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Field,
    FieldLabel,
    Input,
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
    LucideCopy,
    LucidePlus,
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectHighlight,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Separator,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Invite Team</div>
        <div t0CardDescription>Add members to your workspace</div>
      </div>
      <div t0CardContent class="flex flex-col gap-4">
        <div class="flex flex-col gap-3">
          @for (invite of invites; track invite.email; let index = $index) {
            <div class="flex items-center gap-2">
              <input
                t0Input
                [defaultValue]="invite.email"
                class="flex-1"
                [attr.aria-label]="'Email of member ' + (index + 1)"
              />
              <ng-container t0Select presentation="auto" [items]="roles" [defaultValue]="invite.role.toLowerCase()">
                <button t0SelectTrigger class="w-24" [attr.aria-label]="'Role of member ' + (index + 1)">
                  <span t0SelectValue></span>
                </button>
                <div t0SelectContent [alignItemWithTrigger]="false" align="end">
                  <ng-container *t0PopupLazy>
                    <span t0SelectHighlight></span>
                    <div t0SelectGroup>
                      @for (role of roles; track role.value) {
                        <div t0SelectItem [value]="role.value">{{ role.label }}</div>
                      }
                    </div>
                  </ng-container>
                </div>
              </ng-container>
            </div>
          }
        </div>
        <button t0Button variant="outline">
          <svg lucidePlus data-icon="inline-start" />
          Add another
        </button>
        <div t0Separator></div>
        <div t0Field>
          <label t0FieldLabel>Or share invite link</label>
          <div t0InputGroup>
            <input t0InputGroupInput defaultValue="https://app.co/invite/x8f2k" readOnly />
            <div t0InputGroupAddon align="inline-end">
              <button t0InputGroupButton size="icon-xs" aria-label="Copy link">
                <svg lucideCopy />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button class="w-full" data-agent-confirm="Sends an invite to each member in the list">
          Send Invites
        </button>
      </div>
    </div>
  `,
})
export class InviteTeam {
  protected readonly invites = [
    { email: 'alex@example.com', role: 'Editor' },
    { email: 'sam@example.com', role: 'Viewer' },
  ];

  protected readonly roles = [
    { label: 'Admin', value: 'admin' },
    { label: 'Editor', value: 'editor' },
    { label: 'Viewer', value: 'viewer' },
  ];
}
