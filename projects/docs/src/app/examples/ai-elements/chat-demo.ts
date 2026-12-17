import { Component, signal } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import type { UIDataTypes, UIMessage } from 'ai';
import {
  LucideArrowUp,
  LucideCircleCheck,
  LucideGlobe,
  LucideLoaderCircle,
  LucideMessageCircleDashed,
  LucidePaperclip,
  LucidePlus,
  LucideRotateCw,
  LucideTelescope,
  LucideTerminal,
} from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block/code-block';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty/empty';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from '@/components/ui/input-group/input-group';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from '@/components/ui/message-scroller/message-scroller';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';
import { PopupLazy } from '@/lib/popup';
import { Markdown } from './markdown';

type ChatMessage = UIMessage<
  unknown,
  UIDataTypes,
  {
    runCommand: {
      input: { command: string };
      output: { stdout: string };
    };
  }
>;

const script = createChat<ChatMessage>()
  .user('Add a dark mode toggle to the settings page.')
  .sleep(600)
  .assistant(({ writer }) => {
    writer.reasoning(
      'I need to know how themes are set up before I add a toggle. If a ThemeService already sets the class on the document, the toggle only has to call it.',
    );
    writer.sleep(400);
    writer
      .tool('runCommand', { input: { command: 'rg -l ThemeService src/app' } })
      .sleep(800)
      .output({ stdout: 'src/app/theme.service.ts' });
    writer.sleep(500);
    writer.text(
      [
        'A `ThemeService` already exists in `src/app/theme.service.ts`, so the toggle only has to call `setTheme`.',
        '',
        '**Changes**',
        '',
        '- Added `src/app/mode-toggle.ts` with a Light and Dark option.',
        '- Put `<app-mode-toggle />` next to the Appearance heading in `src/app/settings/settings-page.ts`.',
        '',
        '```ts',
        'protected readonly theme = inject(ThemeService);',
        '```',
        '',
      ].join('\n'),
    );
  })
  .user('Make it follow the system setting by default.')
  .sleep(600)
  .assistant(({ writer }) => {
    writer.reasoning('The default theme lives in the ThemeService. I should check what it is set to now.');
    writer.sleep(400);
    writer
      .tool('runCommand', { input: { command: 'rg -n "signal<Theme>" src/app/theme.service.ts' } })
      .sleep(800)
      .output({ stdout: "12:  readonly theme = signal<Theme>('light');" });
    writer.sleep(500);
    writer.text(
      [
        'It was set to `light`. I updated the signal in `src/app/theme.service.ts`:',
        '',
        '```ts',
        "readonly theme = signal<Theme>('system');",
        '```',
        '',
        'New visitors now get the theme from their OS. The toggle also has a **System** option, so anyone who picked Light or Dark can switch back.',
        '',
      ].join('\n'),
    );
  })
  .user('Run the build before I ship it.')
  .sleep(600)
  .assistant(({ writer }) => {
    writer
      .tool('runCommand', { input: { command: 'pnpm build' } })
      .sleep(1600)
      .output({
        stdout: '❯ Building...\n✔ Building...\nInitial chunk files | Names | Raw size\nmain-4XK2Q7JD.js | main | 212.41 kB\n\nApplication bundle generation complete. [4.2 seconds]',
      });
    writer.sleep(500);
    writer.text(['The build passes, so it is ready to ship.', '', '- Compiled in **4.2s**.', '- No lint or type errors.', '- The initial bundle is **212 kB**.', ''].join('\n'));
  });

const initialMessages = script.get(0);
const transport = script.transport({
  delayMs: 16,
  fallback: 'This demo only knows the scripted turns. Press reset to start over.',
});

@Component({
  selector: 'docs-ai-elements-chat-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    CodeBlock,
    CodeBlockContent,
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupTextarea,
    LucideArrowUp,
    LucideCircleCheck,
    LucideGlobe,
    LucideLoaderCircle,
    LucideMessageCircleDashed,
    LucidePaperclip,
    LucidePlus,
    LucideRotateCw,
    LucideTelescope,
    LucideTerminal,
    Markdown,
    Menu,
    MenuContent,
    MenuItem,
    MenuSeparator,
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
    Tooltip,
    TooltipContent,
    TooltipTrigger,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div
      t0MessageScrollerProvider
      class="relative flex w-full flex-col gap-4"
    >
      <div class="flex h-200 w-full flex-col gap-4">
        <div class="flex items-start justify-between gap-4 p-8 pb-4">
          <div class="flex flex-col gap-1">
            <div class="font-medium">New Thread</div>
            <div class="text-sm text-muted-foreground">Ask the agent to change your code.</div>
          </div>
          <ng-container t0Tooltip>
            <button t0Button t0TooltipTrigger variant="outline" size="icon" type="button" aria-label="Reset conversation" [disabled]="busy()" (action)="reset()">
              <svg lucideRotateCw />
            </button>
            <div t0TooltipContent><p>Reset</p></div>
          </ng-container>
        </div>
        <div class="min-h-0 flex-1">
          @if (chat.messages.length === 0) {
            <div t0Empty class="h-full">
              <div t0EmptyHeader>
                <div t0EmptyMedia variant="icon"><svg lucideMessageCircleDashed /></div>
                <div t0EmptyTitle>What should we build?</div>
                <div t0EmptyDescription>The agent can read your code, run commands and make changes. Press send to start.</div>
              </div>
            </div>
          } @else {
            <div t0MessageScroller stickToEnd>
              <section t0ScrollAreaViewport>
                <div t0MessageScrollerContent [attr.aria-busy]="busy()" class="gap-6 px-8 py-0">
                  @for (message of chat.messages; track message.id) {
                    @if (message.role === 'user') {
                      <!-- The person's turn is the scroll anchor: it settles near the top and the reply streams in under it. -->
                      <div t0MessageScrollerItem [messageId]="message.id" scrollAnchor class="motion-enter motion-fade motion-slide motion-slide-from-bottom">
                        <div t0Message align="end">
                          <div t0MessageContent>
                            <div t0Bubble align="end" variant="muted">
                              <div t0BubbleContent>{{ textOf(message) }}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    } @else {
                      @let streaming = busy() && $last;
                      @let steps = stepsOf(message);
                      @let reply = textOf(message);
                      <div t0MessageScrollerItem [messageId]="message.id">
                        <div t0Message>
                          <div t0MessageContent class="gap-3">
                            @if (steps.length > 0) {
                              <div t0Trace>
                                @for (part of steps; track $index) {
                                  @if (part.type === 'reasoning') {
                                    @let key = message.id + ':' + $index;
                                    @let running = part.state === 'streaming';
                                    <div t0TraceCollapsible [open]="opened()[key] ?? running" (openChange)="setOpen(key, $event)">
                                      <button t0TraceCollapsibleTrigger>
                                        <span t0TraceLine [status]="running ? 'running' : undefined">
                                          <span t0TraceIcon>
                                            @if (running) {
                                              <svg lucideLoaderCircle class="animate-spin" />
                                            } @else {
                                              <svg lucideCircleCheck />
                                            }
                                          </span>
                                          <span t0TraceTitle>{{ running ? 'Thinking' : 'Thought' }}</span>
                                        </span>
                                      </button>
                                      <div t0TraceCollapsiblePanel class="whitespace-pre-wrap">{{ part.text }}</div>
                                    </div>
                                  } @else if (part.type === 'tool-runCommand') {
                                    @if (part.state === 'output-available' || part.state === 'output-error') {
                                      @let failed = part.state === 'output-error';
                                      <div t0TraceCollapsible>
                                        <button t0TraceCollapsibleTrigger>
                                          <span t0TraceLine [status]="failed ? 'error' : undefined">
                                            <span t0TraceIcon><svg lucideTerminal /></span>
                                            <span t0TraceTitle>{{ failed ? 'Failed to run' : 'Ran' }} {{ part.input?.command }}</span>
                                          </span>
                                        </button>
                                        <div t0TraceCollapsiblePanel>
                                          <div t0CodeBlock size="sm">
                                            <pre
                                              t0CodeBlockContent
                                              wrap
                                              class="max-h-64"
                                              [code]="part.state === 'output-error' ? part.errorText : part.output.stdout"
                                            ></pre>
                                          </div>
                                        </div>
                                      </div>
                                    } @else {
                                      <span t0TraceLine [status]="streaming ? 'running' : 'error'">
                                        <span t0TraceIcon><svg lucideTerminal /></span>
                                        <span t0TraceTitle>{{ streaming ? 'Running' : 'Failed to run' }} {{ part.input?.command }}</span>
                                      </span>
                                    }
                                  }
                                }
                              </div>
                            }
                            @if (reply) {
                              <docs-markdown [text]="reply" />
                            }
                          </div>
                        </div>
                      </div>
                    }
                  }
                </div>
              </section>
              <button t0MessageScrollerButton></button>
            </div>
          }
        </div>
        <div class="p-8 pt-0">
          <form class="w-full" (submit)="$event.preventDefault(); send()">
            <div t0InputGroup>
              <textarea
                t0InputGroupTextarea
                submitShortcut="enter"
                placeholder="Ask the agent..."
                aria-label="Message"
                class="min-h-14"
                [value]="text()"
                (valueChange)="draft.set($event)"
              ></textarea>
              <div t0InputGroupAddon align="block-end" class="pt-1">
                <ng-container t0Menu>
                  <button t0MenuTrigger type="button" variant="outline" size="icon-sm" aria-label="Add context">
                    <svg lucidePlus />
                  </button>
                  <div t0MenuContent align="start" side="top" class="w-44">
                    <ng-container *t0PopupLazy>
                      <div t0MenuItem value="files"><svg lucidePaperclip /> Add Photos & Files</div>
                      <div t0MenuSeparator></div>
                      <div t0MenuItem value="research"><svg lucideTelescope /> Deep Research</div>
                      <div t0MenuItem value="search"><svg lucideGlobe /> Web Search</div>
                    </ng-container>
                  </div>
                </ng-container>
                <button t0InputGroupButton type="submit" variant="default" size="icon-sm" class="ml-auto" [disabled]="!canSend()">
                  <svg lucideArrowUp />
                  <span class="sr-only">Send</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class AiElementsChatDemo {
  protected readonly chat = new Chat<ChatMessage>({ messages: initialMessages, transport });
  /** What the person typed. Unset until they type, so the field shows the next scripted message. */
  protected readonly draft = signal<string | null>(null);
  /** The reasoning lines the person opened or closed, by message id and part index. */
  protected readonly opened = signal<Record<string, boolean>>({});

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected text(): string {
    const next = script.next(this.chat.messages);
    return this.draft() ?? (next ? this.textOf(next) : '');
  }

  protected canSend(): boolean {
    return this.text().trim().length > 0 && !this.busy();
  }

  protected textOf(message: Pick<ChatMessage, 'parts'>): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected stepsOf(message: ChatMessage) {
    return message.parts.filter((part) => part.type === 'reasoning' || part.type === 'tool-runCommand');
  }

  protected setOpen(key: string, open: boolean): void {
    this.opened.update((opened) => ({ ...opened, [key]: open }));
  }

  protected send(): void {
    if (!this.canSend()) return;
    const next = script.next(this.chat.messages);
    if (this.draft() === null && next) void this.chat.sendMessage(next);
    else void this.chat.sendMessage({ text: this.text().trim() });
    this.draft.set(null);
  }

  protected reset(): void {
    this.chat.messages = initialMessages;
    this.opened.set({});
    this.draft.set(null);
  }
}
