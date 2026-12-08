import { Component, signal } from '@angular/core';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarTrigger,
} from '@/components/ui/menubar/menubar';

@Component({
  selector: 'docs-menubar-radio-demo',
  imports: [
    Menubar,
    MenubarContent,
    MenubarItem,
    MenubarMenu,
    MenubarRadioGroup,
    MenubarRadioItem,
    MenubarSeparator,
    MenubarTrigger,
  ],
  template: `
    <div t0Menubar class="w-72" aria-label="Settings">
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>Profiles</button>
        <div t0MenubarContent>
          <div t0MenubarRadioGroup [(value)]="user">
            <div t0MenubarRadioItem value="andy">Andy</div>
            <div t0MenubarRadioItem value="benoit">Benoit</div>
            <div t0MenubarRadioItem value="luis">Luis</div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarItem value="edit" inset>Edit...</div>
          <div t0MenubarItem value="add-profile" inset>Add Profile...</div>
        </div>
      </ng-container>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>Theme</button>
        <div t0MenubarContent>
          <div t0MenubarRadioGroup [(value)]="theme">
            <div t0MenubarRadioItem value="light">Light</div>
            <div t0MenubarRadioItem value="dark">Dark</div>
            <div t0MenubarRadioItem value="system">System</div>
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class MenubarRadioDemo {
  protected readonly user = signal('benoit');
  protected readonly theme = signal('system');
}
