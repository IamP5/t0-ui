import { Component, computed, signal } from '@angular/core';
import { LucideArrowUp, LucideChevronDown, LucideFileText, LucidePlus, LucideX } from '@lucide/angular';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentMedia,
  AttachmentTitle,
} from '@/components/ui/attachment/attachment';
import { buttonVariants } from '@/components/ui/button/button';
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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
  inputGroupButtonVariants,
} from '@/components/ui/input-group/input-group';
import { PopupLazy } from '@/lib/popup';
import { cn } from '@/lib/utils';

type AttachmentFile = {
  id: string;
  name: string;
};

const providers = [
  {
    name: 'OpenAI',
    models: [
      { id: 'gpt-5', name: 'GPT-5' },
      { id: 'gpt-5-mini', name: 'GPT-5 mini' },
    ],
  },
  {
    name: 'Anthropic',
    models: [
      { id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5' },
      { id: 'claude-haiku-4-5', name: 'Claude Haiku 4.5' },
    ],
  },
];

const models = providers.flatMap((provider) => provider.models);

const efforts = [
  { id: 'low', name: 'Low' },
  { id: 'medium', name: 'Medium' },
  { id: 'high', name: 'High' },
];

// A menu trigger is a ui-sdk part, so it takes the input group button's classes instead of being a
// t0InputGroupButton: one element holds one ui-sdk part.
const triggerClasses = cn(buttonVariants({ variant: 'outline' }), inputGroupButtonVariants({ size: 'sm' }));

@Component({
  selector: 'docs-ai-elements-prompt-input-demo',
  imports: [
    Attachment,
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentMedia,
    AttachmentTitle,
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupTextarea,
    LucideArrowUp,
    LucideChevronDown,
    LucideFileText,
    LucidePlus,
    LucideX,
    Menu,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <div class="mx-auto w-full max-w-lg py-6">
      <form (submit)="onSubmit($event)">
        <!-- The attach button opens this input, so it is out of the tab order and hidden from assistive technology. -->
        <input #fileInput type="file" multiple hidden tabindex="-1" aria-hidden="true" (change)="onAttach($event)" />
        <div t0InputGroup>
          @if (files().length > 0) {
            <div t0InputGroupAddon align="block-start" class="flex-wrap">
              @for (file of files(); track file.id) {
                <div t0Attachment size="sm">
                  <div t0AttachmentMedia>
                    <svg lucideFileText />
                  </div>
                  <div t0AttachmentContent>
                    <span t0AttachmentTitle>{{ file.name }}</span>
                  </div>
                  <div t0AttachmentActions>
                    <button t0AttachmentAction [attr.aria-label]="'Remove ' + file.name" (action)="remove(file.id)">
                      <svg lucideX />
                    </button>
                  </div>
                </div>
              }
            </div>
          }
          <textarea
            t0InputGroupTextarea
            [(value)]="text"
            submitShortcut="enter"
            placeholder="Ask the agent to change your code..."
            aria-label="Message"
            class="p-3"
          ></textarea>
          <div t0InputGroupAddon align="block-end">
            <button
              t0InputGroupButton
              size="icon-sm"
              variant="outline"
              class="rounded-full"
              aria-label="Attach files"
              (action)="fileInput.click()"
            >
              <svg lucidePlus />
            </button>
            <ng-container t0Menu>
              <button t0MenuTrigger type="button" [class]="modelTrigger" [attr.aria-label]="'Model: ' + currentModel().name">
                {{ currentModel().name }}
                <svg lucideChevronDown />
              </button>
              <div t0MenuContent align="start" class="w-48">
                <ng-container *t0PopupLazy>
                  <div t0MenuRadioGroup [(value)]="model">
                    @for (provider of providers; track provider.name; let index = $index) {
                      @if (index > 0) {
                        <div t0MenuSeparator></div>
                      }
                      <div t0MenuGroup>
                        <div t0MenuGroupLabel>{{ provider.name }}</div>
                        @for (item of provider.models; track item.id) {
                          <div t0MenuRadioItem [value]="item.id" [closeOnSelect]="true">{{ item.name }}</div>
                        }
                      </div>
                    }
                  </div>
                </ng-container>
              </div>
            </ng-container>
            <ng-container t0Menu>
              <button t0MenuTrigger type="button" [class]="effortTrigger" [attr.aria-label]="'Effort: ' + currentEffort().name">
                <span class="text-muted-foreground">Effort</span>
                {{ currentEffort().name }}
                <svg lucideChevronDown />
              </button>
              <div t0MenuContent align="start" class="w-36">
                <ng-container *t0PopupLazy>
                  <div t0MenuGroup>
                    <div t0MenuGroupLabel>Effort</div>
                    <div t0MenuRadioGroup [(value)]="effort">
                      @for (item of efforts; track item.id) {
                        <div t0MenuRadioItem [value]="item.id" [closeOnSelect]="true">{{ item.name }}</div>
                      }
                    </div>
                  </div>
                </ng-container>
              </div>
            </ng-container>
            <button
              t0InputGroupButton
              type="submit"
              size="icon-sm"
              variant="default"
              class="rounded-full"
              [disabled]="!canSend()"
              aria-label="Send"
            >
              <svg lucideArrowUp />
            </button>
          </div>
        </div>
      </form>
    </div>
  `,
})
export class AiElementsPromptInputDemo {
  protected readonly providers = providers;
  protected readonly efforts = efforts;
  protected readonly modelTrigger = cn(triggerClasses, 'ml-auto');
  protected readonly effortTrigger = triggerClasses;

  protected readonly text = signal('');
  protected readonly files = signal<AttachmentFile[]>([]);
  protected readonly model = signal(models[0].id);
  protected readonly effort = signal(efforts[1].id);
  protected readonly currentModel = computed(() => models.find((item) => item.id === this.model()) ?? models[0]);
  protected readonly currentEffort = computed(() => efforts.find((item) => item.id === this.effort()) ?? efforts[1]);
  protected readonly canSend = computed(() => this.text().trim().length > 0);

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (!this.canSend()) {
      return;
    }

    this.text.set('');
    this.files.set([]);
  }

  protected onAttach(event: Event): void {
    const input = event.target as HTMLInputElement;
    const selected = input.files;
    if (!selected) {
      return;
    }

    this.files.update((current) => [
      ...current,
      ...Array.from(selected, (file) => ({
        id: crypto.randomUUID(),
        name: file.name,
      })),
    ]);
    input.value = '';
  }

  protected remove(id: string): void {
    this.files.update((current) => current.filter((item) => item.id !== id));
  }
}
