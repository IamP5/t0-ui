import { Component, signal } from '@angular/core';
import {
  LucideArchive,
  LucideArrowLeft,
  LucideCalendarPlus,
  LucideClock,
  LucideEllipsis,
  LucideListFilter,
  LucideMailCheck,
  LucideTag,
  LucideTrash,
} from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-button-group-demo',
  imports: [
    Button,
    ButtonGroup,
    LucideArchive,
    LucideArrowLeft,
    LucideCalendarPlus,
    LucideClock,
    LucideEllipsis,
    LucideListFilter,
    LucideMailCheck,
    LucideTag,
    LucideTrash,
    Menu,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <div t0ButtonGroup>
      <div t0ButtonGroup class="hidden sm:flex">
        <button t0Button variant="outline" size="icon" aria-label="Go Back"><svg lucideArrowLeft /></button>
      </div>
      <div t0ButtonGroup>
        <button t0Button variant="outline">Archive</button>
        <button t0Button variant="outline">Report</button>
      </div>
      <div t0ButtonGroup>
        <button t0Button variant="outline">Snooze</button>
        <ng-container t0Menu>
          <button t0MenuTrigger variant="outline" size="icon" aria-label="More Options"><svg lucideEllipsis /></button>
          <div t0MenuContent align="end" class="w-40">
            <ng-container *t0PopupLazy>
              <div t0MenuGroup>
                <div t0MenuItem value="read"><svg lucideMailCheck /> Mark as Read</div>
                <div t0MenuItem value="archive"><svg lucideArchive /> Archive</div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuGroup>
                <div t0MenuItem value="snooze"><svg lucideClock /> Snooze</div>
                <div t0MenuItem value="calendar"><svg lucideCalendarPlus /> Add to Calendar</div>
                <div t0MenuItem value="list"><svg lucideListFilter /> Add to List</div>
                <ng-container t0MenuSub>
                  <div t0MenuSubTrigger><svg lucideTag /> Label As...</div>
                  <div t0MenuSubContent>
                    <div t0MenuRadioGroup [value]="label()" (valueChange)="label.set($event)">
                      <div t0MenuRadioItem value="personal">Personal</div>
                      <div t0MenuRadioItem value="work">Work</div>
                      <div t0MenuRadioItem value="other">Other</div>
                    </div>
                  </div>
                </ng-container>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuGroup>
                <div
                  t0MenuItem
                  value="trash"
                  variant="destructive"
                  data-agent-confirm="Moves the conversation to the trash"
                >
                  <svg lucideTrash /> Trash
                </div>
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class ButtonGroupDemo {
  protected readonly label = signal('personal');
}
