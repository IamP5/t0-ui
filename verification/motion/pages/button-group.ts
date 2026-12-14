import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { LucideChevronDown } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup, ButtonGroupIndicator, ButtonGroupSeparator } from '@/components/ui/button-group/button-group';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';

// `plain-…` is the same group without an indicator. `split` has the classes of the docs demo of the split button.
@Component({
  selector: 'app-root',
  imports: [Button, ButtonGroup, ButtonGroupIndicator, ButtonGroupSeparator, LucideChevronDown, Menu, MenuContent, MenuItem, MenuTrigger],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <button id="before">Before</button>
      @for (variant of variants; track variant) {
        @for (prefix of ['', 'plain-']; track prefix) {
          <div t0ButtonGroup [attr.aria-label]="prefix + variant">
            @if (!prefix) {
              <span [id]="variant + '-fill'" t0ButtonGroupIndicator></span>
            }
            <button t0Button [id]="prefix + variant + '-a'" [variant]="variant">Reply</button>
            <button t0Button [id]="prefix + variant + '-b'" [variant]="variant">Archive it</button>
            <button t0Button [id]="prefix + variant + '-c'" [variant]="variant">Snooze</button>
          </div>
        }
      }
      <div
        id="split"
        t0ButtonGroup
        aria-label="Merge"
        class="motion-press not-has-[>[data-slot=button]:active]:[--motion-press-scale:1] *:[--motion-press-scale:1]"
      >
        <button id="main" t0Button>Squash and merge</button>
        <div t0ButtonGroupSeparator orientation="vertical"></div>
        <ng-container t0Menu>
          <button id="more" t0MenuTrigger variant="default" size="icon" aria-label="Merge method">
            <svg id="chevron" lucideChevronDown class="motion-morph group-aria-expanded/button:rotate-180" />
          </button>
          <div t0MenuContent><div t0MenuItem value="rebase">Rebase</div></div>
        </ng-container>
      </div>
    </div>
  `,
})
export class App {
  readonly variants = ['ghost', 'outline'] as const;

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
