import { Component, computed, signal } from '@angular/core';
import { LucideArrowUp, LucideMessageCircleDashed, LucideRotateCw } from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty/empty';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from '@/components/ui/message-scroller/message-scroller';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { PopupLazy } from '@/lib/popup';
import { scriptedChat, type ChatTurn } from './chat';

const SCRIPT: readonly ChatTurn[] = [
  [
    'Can user messages pop in like iMessage without breaking anchoring?',
    'Yes. Animate the user row with transform and opacity, and let the assistant response stream normally below it.\n\nThat keeps the row measurement predictable while still giving the newly sent bubble a more tactile entrance.',
  ],
  [
    'What makes the animation feel more like iMessage?',
    'Use a quick spring from the trailing edge: a little scale, a small upward move, and no layout animation.\n\nThe bubble feels tactile, but the measured row stays predictable, so anchoring and stickToEnd do not have to fight a changing layout.',
  ],
  [
    'Can I switch between presets while testing the same thread?',
    'Yes. Keep the conversation in place while you change the preset, then send the next message to compare the new entrance against the same context.\n\nThat makes it easier to judge the difference between a subtle fade, a snappy pop, and a more dramatic blur without rebuilding the scenario each time.',
  ],
];

// Each preset is a set of the theme's motion utilities. They animate transform, opacity and filter
// only, and they hold still when the reader prefers reduced motion.
const PRESET_CLASSES = {
  fade: 'motion-enter motion-fade',
  'slide-up': 'motion-enter motion-fade motion-slide motion-slide-from-bottom',
  'slide-side': 'motion-enter motion-fade motion-slide motion-slide-from-end',
  pop: 'motion-enter motion-fade motion-zoom motion-slide motion-slide-from-bottom',
  'blur-fade': 'motion-enter motion-fade motion-blur',
  'scale-fade': 'motion-enter motion-fade motion-zoom',
};

const PRESETS = [
  { value: 'fade', label: 'Fade' },
  { value: 'slide-up', label: 'Slide Up' },
  { value: 'slide-side', label: 'Slide Side' },
  { value: 'pop', label: 'Pop' },
  { value: 'blur-fade', label: 'Blur Fade' },
  { value: 'scale-fade', label: 'Scale Fade' },
] satisfies { value: keyof typeof PRESET_CLASSES; label: string }[];

type PresetId = keyof typeof PRESET_CLASSES;

@Component({
  selector: 'docs-message-scroller-animation-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    LucideArrowUp,
    LucideMessageCircleDashed,
    LucideRotateCw,
    Message,
    MessageContent,
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    PopupLazy,
    ScrollAreaViewport,
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
  ],
  template: `
    <div class="relative flex flex-col gap-4">
      <div t0Card class="mx-auto h-140 w-full max-w-sm gap-0">
        <div t0CardHeader class="border-b">
          <div t0CardTitle>Animation</div>
          <div t0CardDescription>Choose how user messages are animated when they are added to the conversation.</div>
          <div t0CardAction class="flex items-center gap-2">
            <button
              t0Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Reset animated messages"
              [disabled]="chat.messages().length === 0 || chat.busy()"
              (click)="chat.reset()"
            >
              <svg lucideRotateCw />
            </button>
          </div>
        </div>
        <div t0CardContent class="min-h-0 flex-1 overflow-hidden p-0">
          @if (chat.messages().length === 0) {
            <div t0Empty class="h-full">
              <div t0EmptyHeader>
                <div t0EmptyMedia variant="icon"><svg lucideMessageCircleDashed /></div>
                <div t0EmptyTitle>No Messages Yet</div>
                <div t0EmptyDescription>Click the button below to send the first message.</div>
              </div>
            </div>
          } @else {
            <div t0MessageScrollerProvider t0MessageScroller>
              <section t0ScrollAreaViewport>
                <div t0MessageScrollerContent aria-label="Animated transcript" [attr.aria-busy]="chat.busy()" class="p-(--card-spacing)">
                  @for (message of chat.messages(); track message.id) {
                    <div
                      t0MessageScrollerItem
                      [messageId]="message.id"
                      [scrollAnchor]="message.role === 'user'"
                      [class]="message.role === 'user' ? userRowClass() : ''"
                    >
                      <div t0Message [align]="message.role === 'user' ? 'end' : 'start'">
                        <div t0MessageContent>
                          <div t0Bubble [variant]="message.role === 'user' ? 'muted' : 'ghost'">
                            <div t0BubbleContent class="whitespace-pre-wrap">{{ message.text }}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              </section>
              <button t0MessageScrollerButton></button>
            </div>
          }
        </div>
        <div t0CardFooter class="border-t">
          <ng-container t0Select [items]="presets" [value]="presetId()" (valueChange)="setPreset($event)">
            <button t0SelectTrigger aria-label="Animation preset">
              <span t0SelectValue></span>
            </button>
            <div t0SelectContent align="start" side="top">
              <ng-container *t0PopupLazy>
                <div t0SelectGroup>
                  @for (preset of presets; track preset.value) {
                    <div t0SelectItem [value]="preset.value">{{ preset.label }}</div>
                  }
                </div>
              </ng-container>
            </div>
          </ng-container>
          <button t0Button type="button" size="icon" class="ml-auto" [disabled]="!chat.next() || chat.busy()" (click)="chat.send()">
            <svg lucideArrowUp />
            <span class="sr-only">Send Message</span>
          </button>
        </div>
      </div>
      <div class="mx-auto max-w-sm px-0.5 text-center text-xs text-balance text-muted-foreground">
        Select an animation then click send to see it in action.
      </div>
    </div>
  `,
})
export class MessageScrollerAnimationDemo {
  protected readonly chat = scriptedChat(SCRIPT, { wordMs: 15 });
  protected readonly presets = PRESETS;
  protected readonly presetId = signal<PresetId>('fade');
  protected readonly userRowClass = computed(() => PRESET_CLASSES[this.presetId()]);

  protected setPreset(value: unknown) {
    if (typeof value === 'string' && value in PRESET_CLASSES) this.presetId.set(value as PresetId);
  }
}
