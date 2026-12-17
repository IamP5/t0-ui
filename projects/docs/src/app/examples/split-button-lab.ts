import { Component, signal } from '@angular/core';
import { LucideRocket } from '@lucide/angular';
import { Menu, MenuContent, MenuHighlight, MenuItem, MenuRadioGroup, MenuRadioItem } from '@/components/ui/dropdown-menu/dropdown-menu';
import { SplitButton, SplitButtonAction, SplitButtonTrigger } from '@/components/ui/split-button/split-button';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-split-button-lab',
  imports: [LucideRocket, Menu, MenuContent, MenuHighlight, MenuItem, MenuRadioGroup, MenuRadioItem, PopupLazy, SplitButton, SplitButtonAction, SplitButtonTrigger],
  template: `
    <div class="flex flex-col items-start gap-6 text-sm">
      <p aria-live="polite">Last: {{ last() }}</p>

      <div class="flex flex-wrap items-center gap-4">
        @for (variant of variants; track variant) {
          <div t0SplitButton [variant]="variant" [attr.aria-label]="variant">
            <button t0SplitButtonAction (action)="last.set(variant)">Publish {{ variant }}</button>
            <ng-container t0Menu (action)="last.set($event.value + ' ' + variant)">
              <button t0SplitButtonTrigger [aria-label]="variant + ' choices'"></button>
              <div t0MenuContent align="end">
                <div t0MenuItem value="schedule" *t0PopupLazy>Schedule</div>
              </div>
            </ng-container>
          </div>
        }
      </div>

      <div class="flex flex-wrap items-center gap-4">
        @for (size of sizes; track size) {
          <div t0SplitButton variant="outline" [size]="size" [attr.aria-label]="size">
            <button t0SplitButtonAction (action)="last.set(size)">Size {{ size }}</button>
            <ng-container t0Menu>
              <button t0SplitButtonTrigger [aria-label]="size + ' extras'"></button>
              <div t0MenuContent align="end">
                <div t0MenuItem value="schedule" *t0PopupLazy>Schedule</div>
              </div>
            </ng-container>
          </div>
        }
        @for (size of iconSizes; track size) {
          <div t0SplitButton variant="secondary" [size]="size" [attr.aria-label]="size">
            <button t0SplitButtonAction [attr.aria-label]="'Launch ' + names[size]" (action)="last.set(size)"><svg lucideRocket /></button>
            <ng-container t0Menu>
              <button t0SplitButtonTrigger [aria-label]="names[size] + ' rockets'"></button>
              <div t0MenuContent align="end">
                <div t0MenuItem value="schedule" *t0PopupLazy>Schedule</div>
              </div>
            </ng-container>
          </div>
        }
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <div t0SplitButton aria-label="Reply">
          <button t0SplitButtonAction [label]="reply()" (action)="last.set(reply())"></button>
          <ng-container t0Menu presentation="sheet">
            <button t0SplitButtonTrigger aria-label="Ways to answer"></button>
            <div t0MenuContent align="end" class="w-48">
              <ng-container *t0PopupLazy>
                <span t0MenuHighlight></span>
                <div t0MenuRadioGroup [(value)]="reply">
                  @for (kind of replies; track kind) {
                    <div t0MenuRadioItem [value]="kind" closeOnSelect>{{ kind }}</div>
                  }
                </div>
              </ng-container>
            </div>
          </ng-container>
        </div>
        <div t0SplitButton variant="outline" aria-label="Archive">
          <button t0SplitButtonAction disabled>Archive</button>
          <ng-container t0Menu>
            <button t0SplitButtonTrigger disabled aria-label="More filing"></button>
            <div t0MenuContent align="end">
              <div t0MenuItem value="all" *t0PopupLazy>Archive all</div>
            </div>
          </ng-container>
        </div>
        <div t0SplitButton dir="rtl" lang="ar" aria-label="نشر">
          <button t0SplitButtonAction (action)="last.set('rtl')">نشر الآن</button>
          <ng-container t0Menu>
            <button t0SplitButtonTrigger aria-label="خيارات النشر"></button>
            <div t0MenuContent align="end">
              <div t0MenuItem value="later" *t0PopupLazy>لاحقًا</div>
            </div>
          </ng-container>
        </div>
      </div>
    </div>
  `,
})
export class SplitButtonLab {
  protected readonly variants = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const;
  protected readonly sizes = ['xs', 'sm', 'default', 'lg'] as const;
  protected readonly iconSizes = ['icon-xs', 'icon-sm', 'icon', 'icon-lg'] as const;
  protected readonly names = { 'icon-xs': 'tiny', 'icon-sm': 'small', icon: 'medium', 'icon-lg': 'large' } as const;
  protected readonly replies = ['Reply', 'Reply all', 'Forward'];
  protected readonly reply = signal('Reply');
  protected readonly last = signal('nothing yet');
}
