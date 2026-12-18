import { Component, computed, linkedSignal, signal } from '@angular/core';
import { LucideArchive, LucideTrash2 } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import { Presence, presenceList } from '@/lib/presence';
import { ActionButton } from './generated/ui/action-button/action-button';
import { AnimatedCounter } from './generated/ui/animated-counter/animated-counter';
import { Button } from './generated/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './generated/ui/card/card';
import { Menu, MenuContent, MenuHighlight, MenuRadioGroup, MenuRadioItem } from './generated/ui/dropdown-menu/dropdown-menu';
import { HoldToConfirm, HoldToConfirmProgress } from './generated/ui/hold-to-confirm/hold-to-confirm';
import { Item, ItemContent, ItemDescription, ItemTitle } from './generated/ui/item/item';
import { MorphSelectContent } from './generated/ui/morph-select/morph-select';
import {
  QuickLook,
  QuickLookBackdrop,
  QuickLookCard,
  QuickLookClose,
  QuickLookContent,
  QuickLookDescription,
  QuickLookShared,
  QuickLookTitle,
  QuickLookTrigger,
} from './generated/ui/quick-look/quick-look';
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from './generated/ui/segmented-control/segmented-control';
import { Select, SelectItem, SelectTrigger, SelectValue } from './generated/ui/select/select';
import { Slider, SliderTooltip } from './generated/ui/slider/slider';
import { Sparkline } from './generated/ui/sparkline/sparkline';
import { SplitButton, SplitButtonAction, SplitButtonTrigger } from './generated/ui/split-button/split-button';
import { SwipeAction, SwipeActions, SwipeActionsContent, SwipeActionsGroup } from './generated/ui/swipe-actions/swipe-actions';
import { Switch } from './generated/ui/switch/switch';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The components that answer a finger, on one page that fits a phone, in the chosen style and theme. */
@Component({
  selector: 'docs-touch-preview',
  imports: [
    ActionButton,
    AnimatedCounter,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    HoldToConfirm,
    HoldToConfirmProgress,
    Item,
    ItemContent,
    ItemDescription,
    ItemTitle,
    LucideArchive,
    LucideTrash2,
    Menu,
    MenuContent,
    MenuHighlight,
    MenuRadioGroup,
    MenuRadioItem,
    MorphSelectContent,
    PopupLazy,
    Presence,
    QuickLook,
    QuickLookBackdrop,
    QuickLookCard,
    QuickLookClose,
    QuickLookContent,
    QuickLookDescription,
    QuickLookShared,
    QuickLookTitle,
    QuickLookTrigger,
    SegmentedControl,
    SegmentedControlIndicator,
    SegmentedControlItem,
    Select,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Slider,
    SliderTooltip,
    Sparkline,
    SplitButton,
    SplitButtonAction,
    SplitButtonTrigger,
    SwipeAction,
    SwipeActions,
    SwipeActionsContent,
    SwipeActionsGroup,
    Switch,
  ],
  host: { class: 'block p-4 sm:p-6' },
  template: `
    <div class="mx-auto grid max-w-5xl items-start gap-4 *:min-w-0 md:grid-cols-2">
      <div t0Card>
        <div t0CardHeader>
          <h3 t0CardTitle>Actions</h3>
          <p t0CardDescription>Press them. Hold the last one, let go early, and press again.</p>
        </div>
        <div t0CardContent class="flex flex-col items-start gap-4">
          <button t0ActionButton arrow pendingLabel="Sending" successLabel="Sent" (action)="$event.waitUntil(send())">Send invite</button>
          <div t0SplitButton variant="outline" aria-label="Merge">
            <button t0SplitButtonAction [label]="method()" (action)="$event.waitUntil(send())"></button>
            <ng-container t0Menu presentation="auto">
              <button t0SplitButtonTrigger aria-label="Merge options"></button>
              <div t0MenuContent align="end" class="w-60">
                <ng-container *t0PopupLazy>
                  <span t0MenuHighlight></span>
                  <div t0MenuRadioGroup [(value)]="method">
                    @for (name of methods; track name) {
                      <div t0MenuRadioItem [value]="name" closeOnSelect>{{ name }}</div>
                    }
                  </div>
                </ng-container>
              </div>
            </ng-container>
          </div>
          <div t0HoldToConfirm confirmedLabel="Deleted" haptics [(confirmed)]="deleted">
            <span t0HoldToConfirmProgress></span>
            Hold to delete
          </div>
          @if (deleted()) {
            <button t0Button variant="ghost" size="sm" (click)="deleted.set(false)">Bring it back</button>
          }
        </div>
      </div>

      <div t0Card>
        <div t0CardHeader>
          <h3 t0CardTitle>Controls</h3>
          <p t0CardDescription>Drag the thumbs and the pill, also past their ends.</p>
        </div>
        <div t0CardContent class="flex flex-col gap-6">
          <label class="flex items-center justify-between gap-4 text-sm font-medium">
            Notifications
            <button t0Switch defaultChecked></button>
          </label>
          <div class="flex items-center justify-between gap-4 text-sm font-medium">
            Plan
            <!-- Not a sheet on a phone, so that a finger sees the trigger grow. -->
            <ng-container t0Select defaultValue="team">
              <button t0SelectTrigger aria-label="Plan" class="w-36"><span t0SelectValue></span></button>
              <div t0MorphSelectContent class="w-60">
                <div class="p-1">
                  <div t0SelectItem value="starter" label="Starter">Starter<span class="ms-auto text-muted-foreground">Free</span></div>
                  <div t0SelectItem value="team" label="Team">Team<span class="ms-auto text-muted-foreground">$12</span></div>
                  <div t0SelectItem value="scale" label="Scale">Scale<span class="ms-auto text-muted-foreground">$40</span></div>
                </div>
              </div>
            </ng-container>
          </div>
          <div t0SegmentedControl defaultValue="week" aria-label="Range" class="w-full">
            <span t0SegmentedControlIndicator></span>
            <button t0SegmentedControlItem value="day">Day</button>
            <button t0SegmentedControlItem value="week">Week</button>
            <button t0SegmentedControlItem value="month">Month</button>
            <button t0SegmentedControlItem value="year">Year</button>
          </div>
          <div t0Slider [defaultValue]="60" aria-label="Volume" thumbAlignment="edge">
            <span *t0SliderTooltip="let value">{{ value }}%</span>
          </div>
        </div>
      </div>

      <div t0Card>
        <div t0CardHeader>
          <h3 t0CardTitle>Inbox</h3>
          <p t0CardDescription>Swipe a message to the left, slowly or with a flick.</p>
        </div>
        <div t0CardContent>
          <ul class="flex flex-col">
            @for (row of rows(); track row.item.id) {
              @let mail = row.item;
              <li
                class="motion-presence motion-fade motion-morph grid grid-rows-[1fr] data-starting-style:grid-rows-[0fr] data-ending-style:grid-rows-[0fr] data-ending-style:has-data-running:delay-[calc(var(--motion-duration-moderate)*var(--motion-speed)*var(--motion-movement))]"
                [t0Presence]="row.present"
                [presenceEnter]="row.added"
                (exited)="row.done()"
              >
                <div class="-mx-1 min-h-0 overflow-clip">
                  <div class="p-1">
                    <div t0SwipeActions haptics [attr.aria-label]="'Message from ' + mail.from">
                      <div t0SwipeActionsContent>
                        <div t0Item variant="outline">
                          <div t0ItemContent>
                            <div t0ItemTitle>{{ mail.from }}</div>
                            <p t0ItemDescription>{{ mail.subject }}</p>
                          </div>
                        </div>
                      </div>
                      <div t0SwipeActionsGroup side="end">
                        <button t0SwipeAction [attr.aria-label]="'Archive ' + mail.from" (action)="remove(mail.id)"><svg lucideArchive /></button>
                        <button t0SwipeAction variant="destructive" fullSwipe [attr.aria-label]="'Delete ' + mail.from" (action)="remove(mail.id)">
                          <svg lucideTrash2 />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            }
          </ul>
          @if (gone().length) {
            <button t0Button variant="ghost" size="sm" (click)="gone.set([])">Restore {{ gone().length }}</button>
          }
        </div>
      </div>

      <div t0Card>
        <div t0CardHeader>
          <h3 t0CardTitle>Closing price</h3>
          <p t0CardDescription>Move a finger along the line.</p>
        </div>
        <div t0CardContent class="flex flex-col gap-3">
          <div class="flex items-baseline justify-between gap-4">
            <span t0AnimatedCounter [value]="spark.activeValue() ?? 0" [format]="usd" [direction]="direction()" class="text-3xl font-semibold tracking-tight"></span>
            <span class="text-sm text-muted-foreground">{{ day() }}</span>
          </div>
          <span
            t0Sparkline
            #spark="t0Sparkline"
            interactive
            variant="area"
            label="Closing price"
            [data]="prices"
            [labels]="days"
            [format]="usd"
            [(activeIndex)]="index"
            class="h-20 w-full"
          ></span>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 md:col-span-2">
        @for (trip of trips; track trip.city) {
          <ng-container t0QuickLook>
            <div t0Card t0QuickLookCard>
              <div t0QuickLookShared="media" class="h-36" [style.background]="trip.colors"></div>
              <div t0CardHeader>
                <h3 t0CardTitle><button t0QuickLookTrigger>{{ trip.title }}</button></h3>
                <p t0CardDescription t0QuickLookShared="description">{{ trip.days }} days in {{ trip.city }}</p>
              </div>
            </div>
            <div t0QuickLookBackdrop></div>
            <div t0QuickLookContent>
              <div t0QuickLookShared="media" class="h-56" [style.background]="trip.colors"></div>
              <div t0CardHeader>
                <h2 t0QuickLookTitle>{{ trip.title }}</h2>
                <p t0QuickLookDescription>{{ trip.days }} days in {{ trip.city }}</p>
              </div>
              <p t0CardContent class="leading-relaxed">{{ trip.text }}</p>
              <div t0CardFooter><button t0QuickLookClose variant="default">Done</button></div>
            </div>
          </ng-container>
        }
      </div>
    </div>
  `,
})
export class TouchPreview {
  protected readonly methods = ['Create a merge commit', 'Squash and merge', 'Rebase and merge'];
  protected readonly method = signal('Squash and merge');
  protected readonly deleted = signal(false);

  private readonly mails = signal([
    { id: 1, from: 'Olivia Martin', subject: 'The invoice for March is ready' },
    { id: 2, from: 'Jackson Lee', subject: 'Notes from the design review' },
    { id: 3, from: 'Sofia Davis', subject: 'Are you free on Thursday?' },
  ]);
  protected readonly gone = signal<readonly number[]>([]);
  protected readonly rows = presenceList(
    computed(() => this.mails().filter(({ id }) => !this.gone().includes(id))),
    (mail) => mail.id,
  );

  protected readonly usd: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD' };
  protected readonly prices = [182.4, 185.1, 183.7, 188.2, 190.5, 187.9, 191.3, 194.8, 193.1, 196.4, 195.2, 199.7];
  protected readonly days = ['Jun 2', 'Jun 3', 'Jun 4', 'Jun 5', 'Jun 6', 'Jun 9', 'Jun 10', 'Jun 11', 'Jun 12', 'Jun 13', 'Jun 16', 'Jun 17'];
  protected readonly index = signal<number | null | undefined>(null);
  // The digits roll the way the cursor went, so a move to the left reads as going back.
  protected readonly direction = linkedSignal<number, 'up' | 'down'>({
    source: () => this.index() ?? this.prices.length - 1,
    computation: (now, before) => (before && now < before.source ? 'down' : 'up'),
  });
  protected readonly day = computed(() => (this.index() == null ? 'Today' : this.days[this.index()!]));

  protected readonly trips = [
    {
      city: 'Kyoto',
      title: 'Temples in autumn',
      days: 5,
      colors: 'linear-gradient(135deg, oklch(0.87 0.15 85), oklch(0.6 0.2 28))',
      text: 'Start at Nanzen-ji before the first buses, and walk north along the canal. The maples turn in the third week of November. Two of the five days stay free, for rain or for a second look.',
    },
    {
      city: 'Lofoten',
      title: 'Cabins by the sea',
      days: 7,
      colors: 'linear-gradient(135deg, oklch(0.83 0.1 230), oklch(0.5 0.2 275))',
      text: 'One red cabin for each three nights, and a ferry between them. In June the sun does not set, so the long walk to Kvalvika can start after dinner.',
    },
  ];

  protected send(): Promise<void> {
    return wait(1200);
  }

  protected remove(id: number): void {
    this.gone.update((all) => [...all, id]);
  }
}
