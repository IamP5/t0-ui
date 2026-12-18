import { Component, signal } from '@angular/core';
import { LucideChevronUp, LucideSearch } from '@lucide/angular';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog/alert-dialog';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import { Card, CardContent } from '@/components/ui/card/card';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuHighlight,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { Field, FieldGroup } from '@/components/ui/field/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group/input-group';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item/item';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';
import { Slider } from '@/components/ui/slider/slider';
import { Switch } from '@/components/ui/switch/switch';
import { Textarea } from '@/components/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 't0-ui-elements',
  imports: [
    AlertDialog,
    AlertDialogBackdrop,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
    Badge,
    Button,
    ButtonGroup,
    Card,
    CardContent,
    Checkbox,
    Field,
    FieldGroup,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    InputGroupText,
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemTitle,
    LucideChevronUp,
    LucideSearch,
    Menu,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuHighlight,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    Radio,
    RadioGroup,
    Slider,
    Switch,
    Textarea,
  ],
  template: `
    <div t0Card class="w-full">
      <div t0CardContent class="flex flex-col gap-6">
        <div class="flex flex-col gap-4">
          <div class="flex flex-wrap gap-2">
            <button t0Button aria-label="Default button">Button</button>
            <button t0Button variant="secondary">Secondary</button>
            <button t0Button variant="outline">Outline</button>
            <button t0Button variant="ghost">Ghost</button>
          </div>
          <div t0Item variant="outline">
            <div t0ItemContent>
              <div t0ItemTitle>Two-factor authentication</div>
              <p t0ItemDescription class="text-pretty xl:hidden 2xl:block">Verify via email or phone number.</p>
            </div>
            <div t0ItemActions class="hidden md:flex">
              <button t0Button size="sm" variant="secondary" aria-label="Enable two-factor authentication">Enable</button>
            </div>
          </div>
        </div>
        <div
          t0Slider
          [value]="sliderValue()"
          (valueChange)="setSliderValue($event)"
          [max]="1000"
          [min]="0"
          [step]="10"
          class="flex-1"
          aria-label="Slider"
        ></div>
        <div t0FieldGroup>
          <div t0Field>
            <div t0InputGroup>
              <input t0InputGroupInput placeholder="Name" aria-label="Search by name" />
              <div t0InputGroupAddon align="inline-end">
                <span t0InputGroupText>
                  <svg lucideSearch />
                </span>
              </div>
            </div>
          </div>
          <div t0Field class="flex-1">
            <textarea t0Textarea placeholder="Message" aria-label="Message" class="resize-none"></textarea>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <div class="flex gap-2">
            <span t0Badge>Badge</span>
            <span t0Badge variant="secondary">Secondary</span>
            <span t0Badge variant="outline">Outline</span>
          </div>
          <div t0RadioGroup defaultValue="apple" aria-label="Fruit" class="ml-auto flex w-fit gap-3">
            <button t0Radio value="apple" aria-label="Apple"></button>
            <button t0Radio value="banana" aria-label="Banana"></button>
          </div>
          <div class="flex gap-3">
            <button t0Checkbox defaultChecked aria-label="First checkbox"></button>
            <button t0Checkbox aria-label="Second checkbox"></button>
          </div>
        </div>
        <div class="flex items-center gap-4">
          <ng-container t0AlertDialog>
            <button t0AlertDialogTrigger variant="outline" aria-label="Alert Dialog">
              <span class="hidden md:flex">Alert Dialog</span>
              <span class="flex md:hidden">Dialog</span>
            </button>
            <div t0AlertDialogBackdrop></div>
            <div t0AlertDialogContent size="sm">
              <ng-container *t0PopupLazy>
                <div t0AlertDialogHeader>
                  <h2 t0AlertDialogTitle>Allow accessory to connect?</h2>
                  <p t0AlertDialogDescription>
                    Do you want to allow the USB accessory to connect to this device and your data?
                  </p>
                </div>
                <div t0AlertDialogFooter>
                  <button t0AlertDialogClose>Don't allow</button>
                  <button t0AlertDialogClose value="confirm" variant="default">Allow</button>
                </div>
              </ng-container>
            </div>
          </ng-container>
          <div t0ButtonGroup aria-label="Conversation actions">
            <button t0Button variant="outline">Button Group</button>
            <ng-container t0Menu presentation="auto">
              <button t0MenuTrigger variant="outline" size="icon" aria-label="More actions">
                <svg lucideChevronUp />
              </button>
              <div t0MenuContent align="end" side="top" class="w-fit">
                <ng-container *t0PopupLazy>
                  <span t0MenuHighlight></span>
                  <div t0MenuGroup>
                    <div t0MenuGroupLabel>Quick Actions</div>
                    <div t0MenuItem value="mute">Mute Conversation</div>
                    <div t0MenuItem value="read">Mark as Read</div>
                    <div t0MenuItem value="block">Block User</div>
                  </div>
                  <div t0MenuSeparator></div>
                  <div t0MenuGroup>
                    <div t0MenuGroupLabel>Conversation</div>
                    <div t0MenuItem value="share">Share Conversation</div>
                    <div t0MenuItem value="copy">Copy Conversation</div>
                    <div t0MenuItem value="report">Report Conversation</div>
                  </div>
                  <div t0MenuSeparator></div>
                  <div t0MenuGroup>
                    <div t0MenuItem value="delete" variant="destructive" data-agent-confirm="Deletes the conversation">
                      Delete Conversation
                    </div>
                  </div>
                </ng-container>
              </div>
            </ng-container>
          </div>
          <button t0Switch defaultChecked aria-label="Switch" class="ml-auto"></button>
        </div>
      </div>
    </div>
  `,
})
export class UiElements {
  protected readonly sliderValue = signal<number[]>([500]);

  protected setSliderValue(value: number | readonly number[]): void {
    this.sliderValue.set(typeof value === 'number' ? [value] : [...value]);
  }
}
