import { Component, computed, input, signal } from '@angular/core';
import { LucideCheck, LucideChevronsUpDown, LucideCopy, LucideEllipsis } from '@lucide/angular';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog/alert-dialog';
import { Button } from '@/components/ui/button/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command/command';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card/hover-card';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { Slider } from '@/components/ui/slider/slider';
import { Switch } from '@/components/ui/switch/switch';
import { Textarea } from '@/components/ui/textarea/textarea';
import { toast } from '@/components/ui/toast/toast';
import { PopupLazy } from '@/lib/popup';
import { type Model, type ModelType, type Preset } from './data';

// Upstream's temperature-selector.tsx, maxlength-selector.tsx and top-p-selector.tsx, which differ only in these.
@Component({
  selector: 'docs-playground-slider',
  imports: [HoverCard, HoverCardContent, HoverCardTrigger, Label, PopupLazy, Slider],
  host: { class: 'grid gap-2 pt-2' },
  template: `
    <ng-container t0HoverCard [delay]="200">
      <div t0HoverCardTrigger class="grid gap-4">
        <div class="flex items-center justify-between">
          <label t0Label [for]="id()">{{ label() }}</label>
          <span
            class="w-12 rounded-md border border-transparent px-2 py-0.5 text-right text-sm text-muted-foreground hover:border-border"
            >{{ value() }}</span
          >
        </div>
        <div
          t0Slider
          [id]="id()"
          [max]="max()"
          [defaultValue]="[defaultValue()]"
          [step]="step()"
          [aria-label]="label()"
          (valueChange)="onValueChange($event)"
        ></div>
      </div>
      <div t0HoverCardContent align="start" side="left" class="w-[260px] text-sm">
        <ng-container *t0PopupLazy>{{ hint() }}</ng-container>
      </div>
    </ng-container>
  `,
})
export class PlaygroundSlider {
  readonly id = input.required<string>();
  readonly label = input.required<string>();
  readonly hint = input.required<string>();
  readonly max = input.required<number>();
  readonly step = input.required<number>();
  readonly defaultValue = input.required<number>();

  protected readonly value = signal<number>(0);

  ngOnInit(): void {
    this.value.set(this.defaultValue());
  }

  protected onValueChange(value: number | number[]): void {
    this.value.set(Array.isArray(value) ? value[0] : value);
  }
}

// Upstream's model-selector.tsx. The peek card is a hover card held open beside the list while the popover is open.
@Component({
  selector: 'docs-model-selector',
  imports: [
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    HoverCard,
    HoverCardContent,
    HoverCardTrigger,
    Label,
    LucideCheck,
    LucideChevronsUpDown,
    Popover,
    PopoverContent,
    PopoverTrigger,
    PopupLazy,
  ],
  host: { class: 'grid gap-3' },
  template: `
    <ng-container t0HoverCard [delay]="200">
      <label t0HoverCardTrigger t0Label for="model" class="w-fit">Model</label>
      <div t0HoverCardContent align="start" side="left" class="w-[260px] text-sm">
        <ng-container *t0PopupLazy>
          The model which will generate the completion. Some models are suitable for natural language tasks, others
          specialize in code. Learn more.
        </ng-container>
      </div>
    </ng-container>
    <ng-container t0Popover [open]="open()" (openChange)="open.set($event)">
      <button
        t0PopoverTrigger
        id="model"
        variant="outline"
        role="combobox"
        aria-label="Select a model"
        class="w-full justify-between"
      >
        {{ selectedModel().name }}
        <svg lucideChevronsUpDown class="text-muted-foreground"></svg>
      </button>
      <div t0PopoverContent #list align="end" class="w-[250px] p-0">
        <ng-container *t0PopupLazy>
          <ng-container t0HoverCard [open]="open()">
            <span t0HoverCardTrigger class="sr-only"></span>
            <div t0HoverCardContent side="left" align="start" [anchor]="list" class="min-h-[280px]">
              <ng-container *t0PopupLazy>
                <div class="grid gap-2">
                  <h4 class="leading-none font-medium">{{ peekedModel().name }}</h4>
                  <div class="text-sm text-muted-foreground">{{ peekedModel().description }}</div>
                  @if (peekedModel().strengths) {
                    <div class="mt-4 grid gap-2">
                      <h5 class="text-sm leading-none font-medium">Strengths</h5>
                      <ul class="text-sm text-muted-foreground">
                        {{ peekedModel().strengths }}
                      </ul>
                    </div>
                  }
                </div>
              </ng-container>
            </div>
          </ng-container>
          <div t0Command loop (valueChange)="peek($event)" (action)="select($event.value)">
            <div t0CommandInput placeholder="Search Models..."></div>
            <div t0CommandEmpty>No Models found.</div>
            <div t0CommandList class="max-h-[400px]">
              @for (type of types(); track type) {
                <div t0CommandGroup [heading]="type">
                  @for (model of modelsOf(type); track model.id) {
                    <div
                      t0CommandItem
                      [value]="model.id"
                      [label]="model.name"
                      class="data-highlighted:bg-primary data-highlighted:text-primary-foreground [&>svg:last-child]:hidden"
                    >
                      {{ model.name }}
                      <svg
                        lucideCheck
                        class="ml-auto data-[shown=false]:opacity-0"
                        [attr.data-shown]="selectedModel().id === model.id"
                      ></svg>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ModelSelector {
  readonly types = input.required<readonly ModelType[]>();
  readonly models = input.required<readonly Model[]>();

  protected readonly open = signal(false);
  private readonly selectedId = signal<string | undefined>(undefined);
  private readonly peekedId = signal<string | undefined>(undefined);
  protected readonly selectedModel = computed(() => this.find(this.selectedId()));
  protected readonly peekedModel = computed(() => this.find(this.peekedId()));

  protected modelsOf(type: string): readonly Model[] {
    return this.models().filter((model) => model.type === type);
  }

  protected peek(id: string | null): void {
    if (id) this.peekedId.set(id);
  }

  protected select(id: string | null | undefined): void {
    if (!id) return;
    this.selectedId.set(id);
    this.open.set(false);
  }

  private find(id: string | undefined): Model {
    const models = this.models();
    return models.find((model) => model.id === id) ?? models[0];
  }
}

// Upstream's preset-selector.tsx.
@Component({
  selector: 'docs-preset-selector',
  imports: [
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    LucideCheck,
    LucideChevronsUpDown,
    Popover,
    PopoverContent,
    PopoverTrigger,
    PopupLazy,
  ],
  host: { class: 'contents' },
  template: `
    <ng-container t0Popover [open]="open()" (openChange)="open.set($event)">
      <button
        t0PopoverTrigger
        variant="outline"
        role="combobox"
        aria-label="Load a preset..."
        class="flex-1 justify-between md:max-w-[200px] lg:max-w-[300px]"
      >
        {{ selected()?.name ?? 'Load a preset...' }}
        <svg lucideChevronsUpDown class="opacity-50"></svg>
      </button>
      <div t0PopoverContent class="w-[300px] p-0">
        <ng-container *t0PopupLazy>
          <div t0Command (action)="select($event.value)">
            <div t0CommandInput placeholder="Search presets..."></div>
            <div t0CommandEmpty>No presets found.</div>
            <div t0CommandList>
              <div t0CommandGroup heading="Examples">
                @for (preset of presets(); track preset.id) {
                  <div t0CommandItem [value]="preset.id" [label]="preset.name" class="[&>svg:last-child]:hidden">
                    {{ preset.name }}
                    <svg
                      lucideCheck
                      class="ml-auto data-[shown=false]:opacity-0"
                      [attr.data-shown]="selected()?.id === preset.id"
                    ></svg>
                  </div>
                }
              </div>
              <div t0CommandSeparator></div>
              <div t0CommandGroup>
                <div t0CommandItem value="more-examples">More examples</div>
              </div>
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class PresetSelector {
  readonly presets = input.required<readonly Preset[]>();

  protected readonly open = signal(false);
  protected readonly selected = signal<Preset | undefined>(undefined);

  protected select(id: string | null | undefined): void {
    const preset = this.presets().find((item) => item.id === id);
    if (!preset) return;
    this.selected.set(preset);
    this.open.set(false);
  }
}

// Upstream's preset-save.tsx.
@Component({
  selector: 'docs-preset-save',
  imports: [
    Button,
    Dialog,
    DialogBackdrop,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    Input,
    Label,
    PopupLazy,
    Textarea,
  ],
  host: { class: 'contents' },
  template: `
    <ng-container t0Dialog>
      <button t0DialogTrigger variant="secondary">Save</button>
      <div t0DialogBackdrop></div>
      <div t0DialogContent>
        <ng-container *t0PopupLazy>
          <div t0DialogHeader>
            <h2 t0DialogTitle>Save preset</h2>
            <p t0DialogDescription>
              This will save the current playground state as a preset which you can access later or share with others.
            </p>
          </div>
          <div class="grid gap-6 py-4">
            <div class="grid gap-3">
              <label t0Label for="name">Name</label>
              <input t0Input id="name" autofocus />
            </div>
            <div class="grid gap-3">
              <label t0Label for="description">Description</label>
              <textarea t0Textarea id="description"></textarea>
            </div>
          </div>
          <div t0DialogFooter>
            <button t0Button type="submit">Save</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class PresetSave {}

// Upstream's code-viewer.tsx.
@Component({
  selector: 'docs-code-viewer',
  imports: [
    Dialog,
    DialogBackdrop,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    PopupLazy,
  ],
  host: { class: 'contents' },
  template: `
    <ng-container t0Dialog>
      <button t0DialogTrigger variant="secondary">View code</button>
      <div t0DialogBackdrop></div>
      <div t0DialogContent>
        <ng-container *t0PopupLazy>
          <div t0DialogHeader>
            <h2 t0DialogTitle>View code</h2>
            <p t0DialogDescription>
              You can use the following code to start integrating your current prompt and settings into your
              application.
            </p>
          </div>
          <div class="grid gap-4">
            <div class="rounded-md bg-black p-6">
              <pre><code class="grid gap-1 text-sm text-white [&_span]:h-4"><span><span class="text-sky-300">import</span> os</span><span><span class="text-sky-300">import</span> openai</span><span></span><span>openai.api_key = os.getenv(<span class="text-green-300">&quot;OPENAI_API_KEY&quot;</span>)</span><span></span><span>response = openai.Completion.create(</span><span> model=<span class="text-green-300">&quot;davinci&quot;</span>,</span><span> prompt=<span class="text-amber-300">&quot;&quot;</span>,</span><span> temperature=<span class="text-amber-300">0.9</span>,</span><span> max_tokens=<span class="text-amber-300">5</span>,</span><span> top_p=<span class="text-amber-300">1</span>,</span><span> frequency_penalty=<span class="text-amber-300">0</span>,</span><span> presence_penalty=<span class="text-green-300">0</span>,</span><span>)</span></code></pre>
            </div>
            <div>
              <p class="text-sm text-muted-foreground">
                Your API Key can be found here. You should use environment variables or a secret management tool to
                expose your key to your applications.
              </p>
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class CodeViewer {}

// Upstream's preset-share.tsx.
@Component({
  selector: 'docs-preset-share',
  imports: [Button, Input, Label, LucideCopy, Popover, PopoverContent, PopoverTrigger, PopupLazy],
  host: { class: 'contents' },
  template: `
    <ng-container t0Popover>
      <button t0PopoverTrigger variant="secondary">Share</button>
      <div t0PopoverContent align="end" class="flex w-[520px] flex-col gap-4">
        <ng-container *t0PopupLazy>
          <div class="flex flex-col gap-1 text-center sm:text-left">
            <h3 class="text-lg font-semibold">Share preset</h3>
            <p class="text-sm text-muted-foreground">
              Anyone who has this link and an OpenAI account will be able to view this.
            </p>
          </div>
          <div class="relative flex-1">
            <label t0Label for="link" class="sr-only">Link</label>
            <input
              t0Input
              id="link"
              value="https://platform.openai.com/playground/p/7bbKYQvsVkNmVb8NGcdUOLae?model=text-davinci-003"
              readonly
              class="h-9 pr-10"
            />
            <button t0Button type="submit" size="icon" variant="ghost" class="absolute top-1 right-1 size-7">
              <span class="sr-only">Copy</span>
              <svg lucideCopy class="size-3.5"></svg>
            </button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class PresetShare {}

// Upstream's preset-actions.tsx.
@Component({
  selector: 'docs-preset-actions',
  imports: [
    AlertDialog,
    AlertDialogBackdrop,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    Button,
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    Label,
    LucideEllipsis,
    Menu,
    MenuContent,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    Switch,
  ],
  host: { class: 'contents' },
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="secondary" size="icon">
        <span class="sr-only">Actions</span>
        <svg lucideEllipsis></svg>
      </button>
      <div t0MenuContent align="end">
        <ng-container *t0PopupLazy>
          <div t0MenuItem value="filter" (select)="open.set(true)">Content filter preferences</div>
          <div t0MenuSeparator></div>
          <div t0MenuItem value="delete" (select)="showDeleteDialog.set(true)" class="text-red-600">Delete preset</div>
        </ng-container>
      </div>
    </ng-container>
    <ng-container t0Dialog [open]="open()" (openChange)="open.set($event)">
      <div t0DialogBackdrop></div>
      <div t0DialogContent>
        <ng-container *t0PopupLazy>
          <div t0DialogHeader>
            <h2 t0DialogTitle>Content filter preferences</h2>
            <p t0DialogDescription>
              The content filter flags text that may violate our content policy. It&apos;s powered by our moderation
              endpoint which is free to use to moderate your OpenAI API traffic. Learn more.
            </p>
          </div>
          <div class="py-6">
            <h4 class="text-sm text-muted-foreground">Playground Warnings</h4>
            <div class="flex items-start justify-between gap-4 pt-3">
              <button t0Switch name="show" id="show" [defaultChecked]="true"></button>
              <label t0Label class="grid gap-1 font-normal" for="show">
                <span class="font-semibold">Show a warning when content is flagged</span>
                <span class="text-sm text-muted-foreground">
                  A warning will be shown when sexual, hateful, violent or self-harm content is detected.
                </span>
              </label>
            </div>
          </div>
          <div t0DialogFooter>
            <button t0DialogClose variant="secondary">Close</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
    <ng-container t0AlertDialog [open]="showDeleteDialog()" (openChange)="showDeleteDialog.set($event)">
      <div t0AlertDialogBackdrop></div>
      <div t0AlertDialogContent>
        <ng-container *t0PopupLazy>
          <div t0AlertDialogHeader>
            <h2 t0AlertDialogTitle>Are you absolutely sure?</h2>
            <p t0AlertDialogDescription>
              This action cannot be undone. This preset will no longer be accessible by you or others you&apos;ve shared
              it with.
            </p>
          </div>
          <div t0AlertDialogFooter>
            <button t0AlertDialogClose>Cancel</button>
            <button t0Button variant="destructive" (action)="deletePreset()">Delete</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class PresetActions {
  protected readonly open = signal(false);
  protected readonly showDeleteDialog = signal(false);

  protected deletePreset(): void {
    this.showDeleteDialog.set(false);
    toast.success('This preset has been deleted.');
  }
}
