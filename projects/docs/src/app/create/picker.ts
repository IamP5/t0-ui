import { Component, computed, input, output } from '@angular/core';
import { MenuItemIndicator } from '@ui-sdk/angular';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';
import { Icon, type IconData } from '@/lib/icon';
import type { PickerGroup } from './builder';
import { lockIcon, unlockIcon } from './icons';

// Upstream's components/picker.tsx: PickerTrigger, PickerContent, PickerRadioItem, PickerLabel and
// PickerSeparator, as the classes the registry's menu parts take.

export const PICKER_TRIGGER =
  'relative w-36 shrink-0 touch-manipulation rounded-xl p-3 ring-1 ring-foreground/10 select-none hover:bg-muted focus-visible:ring-foreground/50 focus-visible:outline-none disabled:opacity-50 data-open:bg-muted md:w-full md:rounded-lg md:px-2.5 md:py-2';

/** The list is dark in both schemes, so it names its grays and reads no token. */
export const PICKER_CONTENT =
  'z-50 scrollbar-none max-h-[min(var(--available-height),--spacing(96))] w-[calc(var(--available-width)-(--spacing(6)))] min-w-32 translate-y-2 rounded-xl border-0 bg-neutral-950/80 p-1.5 text-neutral-100 shadow-none ring-1 ring-neutral-950/80 backdrop-blur-xl md:w-52 dark:bg-neutral-800/90 dark:ring-neutral-700/50';

export const PICKER_ITEM =
  'gap-2 rounded-lg px-2 py-1.5 text-sm font-medium **:text-neutral-100 focus:bg-neutral-600 focus:text-neutral-100 focus:**:text-neutral-100 dark:focus:bg-neutral-700/80 pointer-coarse:gap-3 pointer-coarse:py-2.5 pointer-coarse:pl-3 pointer-coarse:text-base';

const RADIO_ITEM =
  'gap-2 rounded-lg py-1.5 pr-8 pl-2 text-sm font-medium **:text-neutral-100 focus:bg-neutral-600 focus:text-neutral-100 focus:**:text-neutral-100 dark:focus:bg-neutral-700/80 pointer-coarse:gap-3 pointer-coarse:py-2.5 pointer-coarse:pl-3 pointer-coarse:text-base';

/**
 * picker.tsx draws the check of an item through IconPlaceholder, so in the icon library of the
 * preset. The item of the menu draws Lucide's, in its first element: with another library that one
 * is hidden and the check below is drawn where it was.
 */
const LIBRARY_ITEM = `${RADIO_ITEM} [&>span:first-child]:hidden`;
const LIBRARY_CHECK = 'pointer-events-none absolute end-2 flex items-center justify-center';

export const PICKER_LABEL = 'px-2 py-1.5 text-xs font-medium text-neutral-400';
export const PICKER_SEPARATOR = '-mx-1.5 my-1.5 h-px bg-neutral-600 dark:bg-neutral-700';

/**
 * lock-button.tsx, placed as each picker places it. It shows while its row is hovered or holds focus,
 * and always while locked. A touch screen has no hover, so it is not drawn there.
 */
export const LOCK_BUTTON =
  'absolute top-1/2 right-8 flex size-4 -translate-y-1/2 cursor-pointer items-center justify-center rounded opacity-0 ring-foreground/60 transition-opacity outline-none group-focus-within/picker:opacity-100 group-hover/picker:opacity-100 focus:opacity-100 focus-visible:ring-1 data-[locked=true]:opacity-100 pointer-coarse:hidden';

/** Where a picker's list opens: beside its row from `md`, above the card below it. */
export interface PickerPlacement {
  readonly mobile: boolean;
  readonly anchor: HTMLElement | undefined;
}

// One row of the customizer: a small label over the value, a glyph at the end, and the values as
// a menu of radio items. The glyph is the content.
//
// picker.tsx's PickerRadioItem previews the item under a settled pointer or the keyboard's focus:
// `preview` (or `choicePreview` for a row of choices) names it, and `previewEnd` says the list was
// left or closed. As upstream, a list that opens over the card, below md, previews nothing.
@Component({
  selector: 'docs-create-picker',
  imports: [Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger, PopupLazy, Icon, MenuItemIndicator],
  host: { class: 'group/picker relative block' },
  template: `
    <ng-container t0Menu (openChange)="$event || previewEnd.emit()">
      <button t0MenuTrigger type="button" [disabled]="disabled()" [class]="trigger">
        <div class="flex flex-col justify-start text-left">
          <div class="text-xs text-muted-foreground">{{ label() }}</div>
          <div class="line-clamp-1 max-w-[80%] truncate text-sm font-medium text-foreground">{{ valueLabel() }}</div>
        </div>
        <ng-content />
      </button>
      <div
        t0MenuContent
        [side]="placement().mobile ? 'top' : 'right'"
        [align]="placement().mobile ? 'center' : 'start'"
        [sideOffset]="20"
        [anchor]="placement().mobile ? placement().anchor : undefined"
        [class]="content"
        (mouseleave)="previewEnd.emit()"
      >
        <ng-container *t0PopupLazy>
          @if (choices()) {
            <!-- menu-picker.tsx: each group is a choice of its own, a radio group under the group's label. -->
            @for (group of groups(); track $index) {
              @if ($index > 0) {
                <div t0MenuSeparator [class]="separator"></div>
              }
              <div t0MenuGroup>
                <div t0MenuGroupLabel [class]="groupLabel">{{ group.label }}</div>
                <div t0MenuRadioGroup [value]="group.choice?.value" (valueChange)="choiceChange.emit({ name: group.choice?.name ?? '', value: $event })">
                  @for (option of group.options; track option.value) {
                    <div t0MenuRadioItem [value]="option.value" [disabled]="option.disabled ?? false" [closeOnSelect]="placement().mobile" [class]="checkIcon() ? libraryItem : item"
                      (mousemove)="previewChoice(group, option.value)" (focus)="previewChoice(group, option.value)">
                      {{ option.label }}
                      @if (checkIcon(); as check) {
                        <span [class]="libraryCheck" data-slot="dropdown-menu-radio-item-indicator"><svg *uiMenuItemIndicator [t0Icon]="check" /></span>
                      }
                    </div>
                  }
                </div>
              </div>
            }
          } @else {
            <div t0MenuRadioGroup [value]="value()" (valueChange)="valueChange.emit($event)">
              @for (group of groups(); track $index) {
                @if ($index > 0) {
                  <div t0MenuSeparator [class]="separator"></div>
                }
                <div t0MenuGroup>
                  @if (group.label) {
                    <div t0MenuGroupLabel [class]="groupLabel">{{ group.label }}</div>
                  }
                  @for (option of group.options; track option.value) {
                    <div t0MenuRadioItem [value]="option.value" [disabled]="option.disabled ?? false" [closeOnSelect]="placement().mobile" [class]="checkIcon() ? libraryItem : item"
                      (mousemove)="previewValue(option.value)" (focus)="previewValue(option.value)">
                      {{ option.label }}
                      @if (checkIcon(); as check) {
                        <span [class]="libraryCheck" data-slot="dropdown-menu-radio-item-indicator"><svg *uiMenuItemIndicator [t0Icon]="check" /></span>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          }
        </ng-container>
      </div>
    </ng-container>
    @if (lockable()) {
      <button
        type="button"
        [attr.title]="locked() ? 'Unlock' : 'Lock'"
        [attr.aria-label]="locked() ? 'Unlock' : 'Lock'"
        [attr.data-locked]="locked()"
        [class]="lockButton"
        (click)="lockToggle.emit()"
      >
        <svg [t0Icon]="locked() ? lockIcon : unlockIcon" class="size-5 text-foreground" />
      </button>
    }
  `,
})
export class CreatePicker {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly valueLabel = input.required<string>();
  readonly groups = input.required<readonly PickerGroup[]>();
  readonly placement = input.required<PickerPlacement>();
  /** picker.tsx's `disabled` on PickerTrigger: the row shows its value and opens no list. */
  readonly disabled = input(false);
  readonly valueChange = output<string>();
  /** For a row whose groups are choices of their own: the name of the group, and the option picked in it. */
  readonly choiceChange = output<{ name: string; value: string }>();
  /** lock-button.tsx: the row draws a lock, which Shuffle reads. */
  readonly lockable = input(false);
  readonly locked = input(false);
  readonly lockToggle = output<void>();
  /** The check of the preset's icon library, where that is not Lucide: see LIBRARY_ITEM. */
  readonly checkIcon = input<IconData | null>(null);
  /** The value of the item a settled pointer or the keyboard is on. */
  readonly preview = output<string>();
  /** As `preview`, for a row of choices: the group's name and the option. */
  readonly choicePreview = output<{ name: string; value: string }>();
  /** The list was left or closed: the preview goes back to the committed value. */
  readonly previewEnd = output<void>();
  protected readonly choices = computed(() => this.groups().some((group) => group.choice !== undefined));

  protected previewValue(value: string): void {
    if (!this.placement().mobile) this.preview.emit(value);
  }

  protected previewChoice(group: PickerGroup, value: string): void {
    if (!this.placement().mobile && group.choice) this.choicePreview.emit({ name: group.choice.name, value });
  }

  protected readonly lockButton = LOCK_BUTTON;
  protected readonly lockIcon = lockIcon;
  protected readonly unlockIcon = unlockIcon;
  protected readonly trigger = PICKER_TRIGGER;
  protected readonly content = PICKER_CONTENT;
  protected readonly item = RADIO_ITEM;
  protected readonly libraryItem = LIBRARY_ITEM;
  protected readonly libraryCheck = LIBRARY_CHECK;
  protected readonly groupLabel = PICKER_LABEL;
  protected readonly separator = PICKER_SEPARATOR;
}
