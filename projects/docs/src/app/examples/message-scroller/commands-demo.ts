import { Component } from '@angular/core';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from '@/components/ui/message-scroller/message-scroller';
import { PopupLazy } from '@/lib/popup';

const MESSAGES = [
  {
    id: 'command-activation',
    role: 'user',
    text: "We're seeing activation dip after workspace creation. Can you help me find the likely step?",
  },
  {
    id: 'command-activation-reply',
    role: 'assistant',
    text: 'The sharpest drop is between creating the workspace and inviting the first teammate.\n\nWorkspace creation is still healthy, but the invite step is where users pause. That suggests the product is asking for collaboration before the user has enough confidence in the workspace.',
  },
  {
    id: 'command-compare',
    role: 'user',
    text: 'What should I compare before we change the onboarding flow?',
  },
  {
    id: 'command-compare-reply',
    role: 'assistant',
    text: 'Compare three cohorts:\n\n1. Users who choose a template before inviting teammates.\n2. Users who start from a blank workspace.\n3. Users who skip invites and return within 24 hours.\n\nIf template users invite faster, the fix is probably better first-run guidance rather than a louder invite prompt.',
  },
  {
    id: 'command-experiment',
    role: 'user',
    text: 'Can you turn that into an experiment?',
  },
  {
    id: 'command-experiment-reply',
    role: 'assistant',
    text: 'Yes. Create a variant that shows a short checklist after workspace creation:\n\n- Pick a template.\n- Add one project detail.\n- Invite a teammate when the workspace has context.\n\nMeasure first invite completion, 24-hour return rate, and whether teams create a second project.',
  },
  {
    id: 'command-risk',
    role: 'user',
    text: "What's the risk if we delay the invite prompt?",
  },
  {
    id: 'command-risk-reply',
    role: 'assistant',
    text: 'The main risk is reducing team creation for accounts that already know who they want to invite.\n\nTo protect that path, keep the invite action visible in the header and only change the primary empty-state guidance. That gives confident teams a direct route without forcing uncertain users through the invite step too early.',
  },
] as const;

const trimmed = (text: string) => (text.length > 42 ? text.slice(0, 39) + '...' : text);

@Component({
  selector: 'docs-message-scroller-commands-demo',
  imports: [
    Bubble,
    BubbleContent,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Menu,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuItem,
    MenuTrigger,
    Message,
    MessageContent,
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    PopupLazy,
    ScrollAreaViewport,
  ],
  template: `
    <div t0MessageScrollerProvider #chat="t0MessageScrollerProvider" defaultScrollPosition="end" class="relative flex flex-col gap-4">
      <div t0Card class="mx-auto h-140 w-full max-w-sm gap-0">
        <div t0CardHeader class="gap-1 border-b">
          <div t0CardTitle>Commands</div>
          <div t0CardDescription>Drive the transcript from outside.</div>
          <div t0CardAction>
            <ng-container t0Menu>
              <button t0MenuTrigger type="button" variant="secondary">Jump to...</button>
              <div t0MenuContent align="end" side="bottom" class="w-64">
                <ng-container *t0PopupLazy>
                  <div t0MenuGroup>
                    <div t0MenuGroupLabel>Conversations</div>
                    @for (message of userMessages; track message.id) {
                      <div
                        t0MenuItem
                        [value]="message.id"
                        (select)="chat.scrollToMessage(message.id, { align: 'start', behavior: 'smooth' })"
                      >
                        <span class="line-clamp-1 min-w-0">{{ message.label }}</span>
                      </div>
                    }
                  </div>
                </ng-container>
              </div>
            </ng-container>
          </div>
        </div>
        <div t0CardContent class="flex-1 overflow-hidden p-0">
          <div t0MessageScroller>
            <section t0ScrollAreaViewport>
              <div t0MessageScrollerContent aria-label="Onboarding transcript" class="p-(--card-spacing)">
                @for (message of messages; track message.id) {
                  <div t0MessageScrollerItem [messageId]="message.id" [scrollAnchor]="message.role === 'user'">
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
        </div>
      </div>
      <div class="mx-auto max-w-sm px-0.5 text-center text-xs text-balance text-muted-foreground">
        Use the controls to jump to any message in the conversation.
      </div>
    </div>
  `,
})
export class MessageScrollerCommandsDemo {
  protected readonly messages = MESSAGES;
  protected readonly userMessages = MESSAGES.filter((message) => message.role === 'user').map((message) => ({
    id: message.id,
    label: trimmed(message.text),
  }));
}
