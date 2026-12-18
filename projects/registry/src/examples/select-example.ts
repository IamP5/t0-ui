import { Component } from '@angular/core';
import { LucideChartBar, LucideChartLine, LucideChartPie, LucideDynamicIcon, type LucideIcon } from '@lucide/angular';
import { Example, ExampleWrapper } from '@/components/example';
import { Button } from '@/components/ui/button/button';
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectHighlight,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { PopupLazy } from '@/lib/popup';

interface Item {
  label: string;
  value: string | null;
  disabled?: boolean;
}

const FRUITS: Item[] = [
  { label: 'Apple', value: 'apple' },
  { label: 'Banana', value: 'banana' },
  { label: 'Blueberry', value: 'blueberry' },
];

// shadcn names no trigger. An agent finds a control by a name that holds a word no other name
// has, so each trigger carries an `aria-label` made from the title of its frame.
// ui-sdk selects nothing for null, so the label of shadcn's null item is also the placeholder.
@Component({
  selector: 't0-select-example',
  imports: [
    Example,
    ExampleWrapper,
    Button,
    Dialog,
    DialogBackdrop,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    LucideDynamicIcon,
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectGroupLabel,
    SelectItem,
    SelectSeparator,
    SelectTrigger,
    SelectValue,
    SelectHighlight,
  ],
  template: `
    <div t0ExampleWrapper>
      <div t0Example title="Basic">
        <ng-container t0Select presentation="auto" [items]="fruits" placeholder="Select a fruit">
          <button t0SelectTrigger aria-label="Basic"><span t0SelectValue></span></button>
          <div t0SelectContent>
            <ng-container *t0PopupLazy>
              <span t0SelectHighlight></span>
              <div t0SelectGroup>
                @for (item of fruits; track item.value) {
                  <div t0SelectItem [value]="item.value">{{ item.label }}</div>
                }
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>
      <div t0Example title="Sides" class="col-span-2">
        <div class="flex flex-wrap justify-center gap-2">
          @for (side of sides; track side) {
            <ng-container t0Select presentation="auto" [items]="sideItems">
              <button t0SelectTrigger class="w-28 capitalize" [attr.aria-label]="'Side ' + side">
                <span t0SelectValue [placeholder]="side"></span>
              </button>
              <div t0SelectContent [side]="side" [alignItemWithTrigger]="false">
                <ng-container *t0PopupLazy>
                  <span t0SelectHighlight></span>
                  <div t0SelectGroup>
                    @for (item of sideItems; track item.value) {
                      <div t0SelectItem [value]="item.value">{{ item.label }}</div>
                    }
                  </div>
                </ng-container>
              </div>
            </ng-container>
          }
        </div>
      </div>
      <div t0Example title="With Icons">
        <div class="flex flex-col gap-4">
          @for (size of sizes; track size) {
            <ng-container t0Select presentation="auto" [items]="charts" placeholder="Chart Type">
              <button t0SelectTrigger [size]="size" [attr.aria-label]="'Chart type, ' + size">
                <span t0SelectValue #chart="uiSelectValue">
                  @if (chart.state().placeholder) {
                    {{ chart.state().label || 'Chart Type' }}
                  } @else {
                    <svg [lucideIcon]="icons[$any(chart.state().value)]" />
                    {{ chart.state().label }}
                  }
                </span>
              </button>
              <div t0SelectContent>
                <ng-container *t0PopupLazy>
                  <span t0SelectHighlight></span>
                  <div t0SelectGroup>
                    @for (item of charts; track item.value) {
                      <div t0SelectItem [value]="item.value">
                        <svg [lucideIcon]="icons[item.value]" />
                        {{ item.label }}
                      </div>
                    }
                  </div>
                </ng-container>
              </div>
            </ng-container>
          }
        </div>
      </div>
      <div t0Example title="With Groups &amp; Labels">
        <ng-container t0Select presentation="auto" [items]="produce" placeholder="Select a fruit">
          <button t0SelectTrigger aria-label="Groups and labels"><span t0SelectValue></span></button>
          <div t0SelectContent>
            <ng-container *t0PopupLazy>
              <span t0SelectHighlight></span>
              <div t0SelectGroup>
                <div t0SelectGroupLabel>Fruits</div>
                @for (item of groupFruits; track item.value) {
                  <div t0SelectItem [value]="item.value">{{ item.label }}</div>
                }
              </div>
              <div t0SelectSeparator></div>
              <div t0SelectGroup>
                <div t0SelectGroupLabel>Vegetables</div>
                @for (item of vegetables; track item.value) {
                  <div t0SelectItem [value]="item.value">{{ item.label }}</div>
                }
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>
      <div t0Example title="Large List">
        <ng-container t0Select presentation="auto" [items]="large" placeholder="Select an item">
          <button t0SelectTrigger aria-label="Large list"><span t0SelectValue></span></button>
          <div t0SelectContent>
            <ng-container *t0PopupLazy>
              <span t0SelectHighlight></span>
              <div t0SelectGroup>
                @for (item of large; track item.value) {
                  <div t0SelectItem [value]="item.value">{{ item.label }}</div>
                }
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>
      <div t0Example title="Multiple Selection">
        <ng-container t0Select presentation="auto" [items]="manyFruits" multiple [defaultValue]="[]">
          <button t0SelectTrigger class="w-72" aria-label="Multiple selection">
            <span t0SelectValue #many="uiSelectValue">
              @switch (many.state().labels.length) {
                @case (0) {
                  Select fruits
                }
                @case (1) {
                  {{ many.state().labels[0] }}
                }
                @default {
                  {{ many.state().labels.length }} fruits selected
                }
              }
            </span>
          </button>
          <div t0SelectContent>
            <ng-container *t0PopupLazy>
              <span t0SelectHighlight></span>
              <div t0SelectGroup>
                @for (item of manyFruits; track item.value) {
                  <div t0SelectItem [value]="item.value">{{ item.label }}</div>
                }
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>
      <div t0Example title="Sizes">
        <div class="flex flex-col gap-4">
          @for (size of sizes; track size) {
            <ng-container t0Select presentation="auto" [items]="someFruits" placeholder="Select a fruit">
              <button t0SelectTrigger [size]="size" [attr.aria-label]="'Size ' + size"><span t0SelectValue></span></button>
              <div t0SelectContent>
                <ng-container *t0PopupLazy>
                  <span t0SelectHighlight></span>
                  <div t0SelectGroup>
                    @for (item of someFruits; track item.value) {
                      <div t0SelectItem [value]="item.value">{{ item.label }}</div>
                    }
                  </div>
                </ng-container>
              </div>
            </ng-container>
          }
        </div>
      </div>
      <div t0Example title="With Button">
        <div class="flex flex-col gap-4">
          @for (size of sizes; track size) {
            <div class="flex items-center gap-2">
              <ng-container t0Select presentation="auto" [items]="someFruits" placeholder="Select a fruit">
                <button t0SelectTrigger [size]="size" [attr.aria-label]="'With button, ' + size">
                  <span t0SelectValue></span>
                </button>
                <div t0SelectContent>
                  <ng-container *t0PopupLazy>
                    <span t0SelectHighlight></span>
                    <div t0SelectGroup>
                      @for (item of someFruits; track item.value) {
                        <div t0SelectItem [value]="item.value">{{ item.label }}</div>
                      }
                    </div>
                  </ng-container>
                </div>
              </ng-container>
              <button t0Button variant="outline" [size]="size" [attr.aria-label]="'Submit, ' + size">Submit</button>
            </div>
          }
        </div>
      </div>
      <div t0Example title="Item Aligned">
        <ng-container t0Select presentation="auto" [items]="fruitsWithGrapesDisabled" placeholder="Select a fruit">
          <button t0SelectTrigger aria-label="Item aligned"><span t0SelectValue></span></button>
          <div t0SelectContent [alignItemWithTrigger]="true">
            <ng-container *t0PopupLazy>
              <span t0SelectHighlight></span>
              <div t0SelectGroup>
                @for (item of fruitsWithGrapesDisabled; track item.value) {
                  <div t0SelectItem [value]="item.value" [disabled]="item.disabled">{{ item.label }}</div>
                }
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>
      <div t0Example title="Disabled">
        <ng-container t0Select presentation="auto" [items]="fruitsWithGrapesDisabled" placeholder="Select a fruit" disabled>
          <button t0SelectTrigger aria-label="Disabled"><span t0SelectValue></span></button>
          <div t0SelectContent>
            <ng-container *t0PopupLazy>
              <span t0SelectHighlight></span>
              <div t0SelectGroup>
                @for (item of fruitsWithGrapesDisabled; track item.value) {
                  <div t0SelectItem [value]="item.value" [disabled]="item.disabled">{{ item.label }}</div>
                }
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>
      <div t0Example title="In Dialog">
        <ng-container t0Dialog>
          <button t0DialogTrigger variant="outline">Open Dialog</button>
          <div t0DialogBackdrop></div>
          <div t0DialogContent>
            <ng-container *t0PopupLazy>
              <div t0DialogHeader>
                <h2 t0DialogTitle>Select Example</h2>
                <p t0DialogDescription>Use the select below to choose a fruit.</p>
              </div>
              <ng-container t0Select presentation="auto" [items]="fruits" placeholder="Select a fruit">
                <button t0SelectTrigger aria-label="Fruit in the dialog"><span t0SelectValue></span></button>
                <div t0SelectContent>
                  <ng-container *t0PopupLazy>
                    <span t0SelectHighlight></span>
                    <div t0SelectGroup>
                      @for (item of fruits; track item.value) {
                        <div t0SelectItem [value]="item.value">{{ item.label }}</div>
                      }
                    </div>
                  </ng-container>
                </div>
              </ng-container>
            </ng-container>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class SelectExample {
  protected readonly fruits = [
    { label: 'Select a fruit', value: null },
    ...FRUITS,
    { label: 'Grapes', value: 'grapes' },
    { label: 'Pineapple', value: 'pineapple' },
  ];

  protected readonly fruitsWithGrapesDisabled: Item[] = [
    { label: 'Select a fruit', value: null },
    ...FRUITS,
    { label: 'Grapes', value: 'grapes', disabled: true },
    { label: 'Pineapple', value: 'pineapple' },
  ];

  protected readonly someFruits = [{ label: 'Select a fruit', value: null }, ...FRUITS];

  protected readonly sides = ['start', 'left', 'top', 'bottom', 'right', 'end'] as const;
  protected readonly sideItems = [{ label: 'Select', value: null }, ...FRUITS];

  protected readonly sizes = ['sm', 'default'] as const;
  protected readonly charts = [
    { label: 'Line', value: 'line' },
    { label: 'Bar', value: 'bar' },
    { label: 'Pie', value: 'pie' },
  ];
  protected readonly icons: Record<string, LucideIcon> = {
    line: LucideChartLine,
    bar: LucideChartBar,
    pie: LucideChartPie,
  };

  protected readonly groupFruits = FRUITS;
  protected readonly vegetables = [
    { label: 'Carrot', value: 'carrot' },
    { label: 'Broccoli', value: 'broccoli' },
    { label: 'Spinach', value: 'spinach' },
  ];
  protected readonly produce = [{ label: 'Select a fruit', value: null }, ...this.groupFruits, ...this.vegetables];

  protected readonly large = [
    { label: 'Select an item', value: null },
    ...Array.from({ length: 100 }, (_, i) => ({ label: `Item ${i}`, value: `item-${i}` })),
  ];

  protected readonly manyFruits = [
    ...FRUITS,
    { label: 'Grapes', value: 'grapes' },
    { label: 'Pineapple', value: 'pineapple' },
    { label: 'Strawberry', value: 'strawberry' },
    { label: 'Watermelon', value: 'watermelon' },
  ];
}
