import { Component, DestroyRef, Injector, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { LucidePlus, LucideSparkles } from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty/empty';
import { Message, MessageContent, MessageFooter } from '@/components/ui/message/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from '@/components/ui/message-scroller/message-scroller';
import { Presence } from '@/lib/presence';
import { ChatComposer } from './chat-composer';
import { SAVED, SUGGESTIONS, answer, partsOf, type ChatMessage } from './replies';

@Component({
  selector: 't0-chat',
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
    ChatComposer,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    LucidePlus,
    LucideSparkles,
    Message,
    MessageContent,
    MessageFooter,
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    Presence,
    ScrollAreaViewport,
  ],
  host: { class: 'block min-h-0' },
  template: `
    <section t0Card aria-labelledby="chat-title" class="h-full gap-0">
      <div t0CardHeader class="border-b">
        <h2 t0CardTitle id="chat-title">Assistant</h2>
        <p t0CardDescription>Ask about your releases, and mention the people to tell.</p>
        <div t0CardAction>
          <button t0Button variant="outline" size="icon" aria-label="New chat" focusableWhenDisabled [disabled]="!messages().length" (action)="clear()">
            <svg lucidePlus />
          </button>
        </div>
      </div>
      <div t0CardContent class="min-h-0 flex-1 overflow-hidden p-0">
        @if (messages().length) {
          <!-- Your message goes to the top of the view and leaves room for the answer, which the view then follows. -->
          <div t0MessageScrollerProvider t0MessageScroller stickToEnd>
            <section t0ScrollAreaViewport>
              <div t0MessageScrollerContent aria-label="Conversation" [attr.aria-busy]="busy()" class="p-(--card-spacing)">
                @for (message of messages(); track message.id) {
                  <div
                    t0MessageScrollerItem
                    t0Presence
                    [presenceEnter]="!message.saved"
                    [messageId]="'' + message.id"
                    [scrollAnchor]="message.from === 'you'"
                    [class]="message.from === 'you' ? 'motion-presence motion-fade motion-slide motion-slide-from-bottom' : 'motion-presence motion-fade'"
                  >
                    <div t0Message [align]="message.from === 'you' ? 'end' : 'start'">
                      <div t0MessageContent>
                        <span class="sr-only">{{ message.from === 'you' ? 'You' : 'Assistant' }}</span>
                        @if (message.text || message.state === 'writing') {
                          <div t0Bubble [variant]="message.from === 'you' ? 'default' : 'ghost'">
                            <div t0BubbleContent class="whitespace-pre-wrap">
                              @for (part of partsOf(message.text); track $index) {
                                <span [class.font-medium]="part.mention">{{ part.text }}</span>
                              } @empty {
                                <span class="sr-only">Writing an answer</span>
                                <span aria-hidden="true" class="flex h-lh items-center gap-1 [--motion-stagger:var(--motion-duration-fast)]">
                                  @for (dot of [0, 1, 2]; track dot) {
                                    <span class="size-1.5 rounded-full bg-muted-foreground motion-pulse [--motion-pulse-from:0.3]" [style.--motion-index]="dot"></span>
                                  }
                                </span>
                              }
                            </div>
                          </div>
                        }
                        @if (message.state === 'stopped') {
                          <div t0MessageFooter>Stopped</div>
                        } @else if (message.state === 'failed') {
                          <div t0MessageFooter>No answer came. Send your message again.</div>
                        }
                      </div>
                    </div>
                  </div>
                }
              </div>
            </section>
            <button t0MessageScrollerButton></button>
          </div>
        } @else {
          <div t0Empty class="h-full">
            <div t0EmptyHeader>
              <div t0EmptyMedia variant="icon"><svg lucideSparkles /></div>
              <h3 t0EmptyTitle>Start a new chat</h3>
              <p t0EmptyDescription>Write a message below, or begin with one of these.</p>
            </div>
            <div t0EmptyContent class="flex-row flex-wrap justify-center gap-2">
              @for (suggestion of suggestions; track suggestion) {
                <button t0Button variant="outline" size="sm" (action)="ask(suggestion)">{{ suggestion }}</button>
              }
            </div>
          </div>
        }
      </div>
      <div t0CardFooter class="border-t">
        <t0-chat-composer class="w-full" [busy]="busy()" (send)="send($event)" (stop)="stop()" />
      </div>
    </section>
  `,
})
export class Chat {
  protected readonly suggestions = SUGGESTIONS;
  protected readonly partsOf = partsOf;
  protected readonly messages = signal<readonly ChatMessage[]>(SAVED);
  /** True from a sent message until its answer ends or is stopped. */
  protected readonly busy = signal(false);
  private readonly composer = viewChild.required(ChatComposer);

  readonly #injector = inject(Injector);
  #lastId = Math.max(0, ...SAVED.map(({ id }) => id));
  #request: AbortController | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#request?.abort());
  }

  /** Where the answer comes from, one piece of text at a time. */
  protected reply(prompt: string, turn: number, signal: AbortSignal): AsyncIterable<string> {
    return answer(prompt, turn, signal);
  }

  protected async send(text: string): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    const request = (this.#request = new AbortController());
    const turn = this.messages().filter(({ from }) => from === 'you').length;
    const mine = ++this.#lastId;
    const theirs = ++this.#lastId;
    this.messages.update((all) => [...all, { id: mine, from: 'you', text }]);
    // The scroller takes a message to the top of the view when it is the last row of a render, so the row of the
    // answer comes in the next one.
    await new Promise<void>((resolve) => afterNextRender(resolve, { injector: this.#injector }));
    if (request.signal.aborted) return;
    this.messages.update((all) => [...all, { id: theirs, from: 'assistant', text: '', state: 'writing' }]);

    let failed = false;
    try {
      for await (const words of this.reply(text, turn, request.signal)) {
        if (request.signal.aborted) return;
        this.#change(theirs, (message) => ({ ...message, text: message.text + words }));
      }
    } catch {
      failed = true;
    }
    if (request.signal.aborted) return;
    this.#change(theirs, (message) => ({ ...message, state: failed ? 'failed' : undefined }));
    this.busy.set(false);
  }

  // The request may take a while to end, so the message says at once that it stopped.
  protected stop(): void {
    if (!this.busy()) return;
    this.#request?.abort();
    this.messages.update((all) => all.map((message) => (message.state === 'writing' ? { ...message, state: 'stopped' } : message)));
    this.busy.set(false);
  }

  // The pressed button leaves with the empty state, so the focus goes to the field.
  protected ask(suggestion: string): void {
    this.composer().focus();
    void this.send(suggestion);
  }

  protected clear(): void {
    this.stop();
    this.messages.set([]);
    this.composer().focus();
  }

  #change(id: number, change: (message: ChatMessage) => ChatMessage): void {
    this.messages.update((all) => all.map((message) => (message.id === id ? change(message) : message)));
  }
}
