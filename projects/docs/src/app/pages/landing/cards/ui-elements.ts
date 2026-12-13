import { Component } from '@angular/core';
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
} from '../../../create/generated/ui/alert-dialog/alert-dialog';
import { Badge } from '../../../create/generated/ui/badge/badge';
import { Button } from '../../../create/generated/ui/button/button';
import { ButtonGroup } from '../../../create/generated/ui/button-group/button-group';
import { Card, CardContent } from '../../../create/generated/ui/card/card';
import { Checkbox } from '../../../create/generated/ui/checkbox/checkbox';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '../../../create/generated/ui/dropdown-menu/dropdown-menu';
import { Field, FieldGroup } from '../../../create/generated/ui/field/field';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '../../../create/generated/ui/input-group/input-group';
import { Radio, RadioGroup } from '../../../create/generated/ui/radio-group/radio-group';
import { Switch } from '../../../create/generated/ui/switch/switch';
import { Textarea } from '../../../create/generated/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';
import { LandingIcon } from './icons';

// Upstream's app/(app)/(root)/cards/ui-elements.tsx.
@Component({
  selector: 'docs-landing-ui-elements',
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
    LandingIcon,
    Menu,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    Radio,
    RadioGroup,
    Switch,
    Textarea,
  ],
  template: `
    <div t0Card class="w-full">
      <div t0CardContent class="flex flex-col gap-6">
        <div class="flex gap-2">
          <button t0Button>
            Button
            <svg landingIcon="arrow-right-02" data-icon="inline-end" />
          </button>
          <button t0Button variant="secondary">Secondary</button>
          <button t0Button variant="outline">Outline</button>
        </div>
        <div t0FieldGroup>
          <div t0Field>
            <div t0InputGroup>
              <input t0InputGroupInput placeholder="Name" aria-label="Name" />
              <div t0InputGroupAddon align="inline-end">
                <span t0InputGroupText>
                  <svg landingIcon="search-01" />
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
            <span t0Badge variant="outline" class="hidden 4xl:flex">Outline</span>
          </div>
          <div t0RadioGroup defaultValue="apple" aria-label="Fruit preference" class="ml-auto flex w-fit gap-3">
            <button t0Radio value="apple" aria-label="Apple"></button>
            <button t0Radio value="banana" aria-label="Banana"></button>
          </div>
          <div class="flex gap-3">
            <button t0Checkbox defaultChecked aria-label="Enable email alerts"></button>
            <button t0Checkbox class="hidden 4xl:flex" aria-label="Enable push alerts"></button>
          </div>
          <button t0Switch defaultChecked class="flex 4xl:hidden" aria-label="Enable compact notifications"></button>
        </div>
        <div class="flex items-center gap-4">
          <ng-container t0AlertDialog>
            <button t0AlertDialogTrigger variant="outline">
              <span class="hidden md:flex">Alert Dialog</span>
              <span class="flex md:hidden">Dialog</span>
            </button>
            <div t0AlertDialogBackdrop></div>
            <div t0AlertDialogContent size="sm" class="theme-neutral">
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
          <div t0ButtonGroup class="ml-auto">
            <button t0Button variant="outline">Button Group</button>
            <ng-container t0Menu>
              <button t0MenuTrigger variant="outline" size="icon" aria-label="Open quick actions">
                <svg landingIcon="arrow-up-01" />
              </button>
              <div t0MenuContent align="end" side="top" class="w-40">
                <ng-container *t0PopupLazy>
                  <div t0MenuGroup>
                    <div t0MenuGroupLabel>Quick Actions</div>
                    <div t0MenuItem value="mute">Mute Conversation</div>
                    <div t0MenuItem value="read">Mark as Read</div>
                    <div t0MenuItem value="block">Block User</div>
                  </div>
                  <div t0MenuSeparator></div>
                  <div t0MenuGroup>
                    <div t0MenuItem value="delete" variant="destructive">Delete Conversation</div>
                  </div>
                </ng-container>
              </div>
            </ng-container>
          </div>
          <button t0Switch defaultChecked class="hidden 4xl:flex" aria-label="Enable advanced setting"></button>
        </div>
      </div>
    </div>
  `,
})
export class LandingUiElements {}
