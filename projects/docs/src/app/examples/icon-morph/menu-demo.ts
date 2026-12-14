import { Component, signal } from '@angular/core';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { IconMorph } from '@/components/ui/icon-morph/icon-morph';

@Component({
  selector: 'docs-icon-morph-menu-demo',
  imports: [IconMorph, Menu, MenuContent, MenuItem, MenuTrigger],
  template: `
    <ng-container t0Menu (openChange)="open.set($event)">
      <button t0MenuTrigger variant="outline" size="icon" aria-label="Menu">
        <svg t0IconMorph pair="menu-close" [state]="open()" />
      </button>
      <div t0MenuContent align="start">
        <div t0MenuItem value="projects">Projects</div>
        <div t0MenuItem value="team">Team</div>
        <div t0MenuItem value="settings">Settings</div>
      </div>
    </ng-container>
  `,
})
export class IconMorphMenuDemo {
  protected readonly open = signal(false);
}
