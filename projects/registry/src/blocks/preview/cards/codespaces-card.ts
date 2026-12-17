import { Component, DestroyRef, inject, signal } from '@angular/core';
import {
  LucideContainer,
  LucideCopy,
  LucideDownload,
  LucideEllipsis,
  LucideInfo,
  LucideMonitor,
  LucidePlus,
  LucideServer,
  LucideShare,
  LucideTerminal,
  LucideZap,
} from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent } from '@/components/ui/card/card';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuHighlight,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty/empty';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group/input-group';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item/item';
import { Separator } from '@/components/ui/separator/separator';
import { Spinner } from '@/components/ui/spinner/spinner';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import { PopupLazy } from '@/lib/popup';

const CREATING_MS = 2000;

@Component({
  selector: 't0-codespaces-card',
  imports: [
    Button,
    ButtonPrimitive,
    Card,
    CardContent,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    Field,
    FieldDescription,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemTitle,
    LucideContainer,
    LucideCopy,
    LucideDownload,
    LucideEllipsis,
    LucideInfo,
    LucideMonitor,
    LucidePlus,
    LucideServer,
    LucideShare,
    LucideTerminal,
    LucideZap,
    Menu,
    MenuContent,
    MenuGroup,
    MenuHighlight,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    Separator,
    Spinner,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    <div t0Card>
      <div t0CardContent>
        <div t0Tabs defaultValue="codespaces">
          <div t0TabsList aria-label="Code location" class="w-full">
            <button t0TabsTab value="codespaces">Codespaces</button>
            <button t0TabsTab value="local">Local</button>
          </div>
          <div t0TabsPanel value="codespaces">
            <div t0Item size="sm" class="px-1 pt-2">
              <div t0ItemContent>
                <div t0ItemTitle>Codespaces</div>
                <p t0ItemDescription>Your workspaces in the cloud</p>
              </div>
              <div t0ItemActions>
                <ng-container t0Tooltip>
                  <button t0Button t0TooltipTrigger variant="ghost" size="icon-sm"><svg lucidePlus /></button>
                  <div t0TooltipContent side="bottom">Create a codespace on main</div>
                </ng-container>
                <ng-container t0Menu presentation="auto">
                  <button t0MenuTrigger variant="ghost" size="icon-sm" aria-label="Codespace options">
                    <svg lucideEllipsis />
                  </button>
                  <div t0MenuContent align="end" class="w-56">
                    <ng-container *t0PopupLazy>
                      <span t0MenuHighlight></span>
                      <div t0MenuGroup>
                        <div t0MenuItem value="new-with-options"><svg lucidePlus />New with options...</div>
                        <div t0MenuItem value="configure-container"><svg lucideContainer />Configure container</div>
                        <div t0MenuItem value="set-up-prebuilds"><svg lucideZap />Set up prebuilds</div>
                      </div>
                      <div t0MenuSeparator></div>
                      <div t0MenuGroup>
                        <div t0MenuItem value="manage-codespaces"><svg lucideServer />Manage codespaces</div>
                        <div t0MenuItem value="share-deep-link"><svg lucideShare />Share deep link</div>
                        <div t0MenuItem value="what-are-codespaces"><svg lucideInfo />What are codespaces?</div>
                      </div>
                    </ng-container>
                  </div>
                </ng-container>
              </div>
            </div>
            <div t0Separator class="-mx-2 my-2 w-auto!"></div>
            <div t0Empty class="p-4">
              <div t0EmptyHeader>
                <div t0EmptyMedia variant="icon"><svg lucideServer /></div>
                <div t0EmptyTitle>No codespaces</div>
                <div t0EmptyDescription>You don't have any codespaces with this repository checked out</div>
              </div>
              <div t0EmptyContent>
                <button t0Button size="sm" [disabled]="creating()" (action)="create()">
                  @if (creating()) {
                    <svg t0Spinner data-icon="inline-start" aria-hidden="true"></svg>
                  }
                  Create Codespace
                </button>
                <a uiButton href="#learn-more" class="text-xs text-muted-foreground underline underline-offset-4">
                  Learn more about codespaces
                </a>
              </div>
            </div>
            <div t0Separator class="-mx-2 my-2 w-auto!"></div>
            <div class="p-1.5 text-xs text-muted-foreground">
              Codespace usage for this repository is paid for by
              <span class="font-medium">shadcn</span>.
            </div>
          </div>
          <div t0TabsPanel value="local">
            <div t0Item size="sm" class="hidden p-0">
              <div t0ItemContent>
                <div t0ItemTitle class="gap-2"><svg lucideTerminal class="size-4" />Clone</div>
              </div>
              <div t0ItemActions>
                <ng-container t0Tooltip>
                  <button t0Button t0TooltipTrigger variant="ghost" size="icon"><svg lucideInfo /></button>
                  <div t0TooltipContent side="left">Which remote URL should I use?</div>
                </ng-container>
              </div>
            </div>
            <div t0Tabs defaultValue="https">
              <div t0TabsList variant="line" aria-label="Clone method" class="w-full justify-start border-b *:[button]:flex-0">
                <button t0TabsTab value="https">HTTPS</button>
                <button t0TabsTab value="ssh">SSH</button>
                <button t0TabsTab value="cli">GitHub CLI</button>
              </div>
              <div class="rounded-md border bg-muted/30 p-2">
                @for (remote of remotes; track remote.tab) {
                  <div t0TabsPanel [value]="remote.tab">
                    <div t0Field class="gap-2">
                      <label t0FieldLabel [for]="remote.id" class="sr-only">{{ remote.label }}</label>
                      <div t0InputGroup>
                        <div t0InputGroupAddon align="inline-end">
                          <button t0InputGroupButton variant="ghost" size="icon-xs" [attr.aria-label]="remote.copy">
                            <svg lucideCopy />
                          </button>
                        </div>
                        <input t0InputGroupInput [id]="remote.id" [defaultValue]="remote.value" readOnly />
                      </div>
                      <p t0FieldDescription>
                        {{ remote.description }}
                        @if (remote.more; as more) {
                          <a uiButton href="#learn-more" [attr.aria-label]="more">Learn more</a>
                        }
                      </p>
                    </div>
                  </div>
                }
              </div>
            </div>
            <div t0Separator class="-mx-2 my-2 w-auto!"></div>
            <div class="flex flex-col">
              <button t0Button variant="ghost" size="sm" class="justify-start gap-1.5">
                <svg lucideMonitor data-icon="inline-start" />
                Open with GitHub Desktop
              </button>
              <button t0Button variant="ghost" size="sm" class="justify-start gap-1.5">
                <svg lucideDownload data-icon="inline-start" />
                Download ZIP
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CodespacesCard {
  protected readonly creating = signal(false);

  protected readonly remotes = [
    {
      tab: 'https',
      id: 'https-url',
      label: 'HTTPS URL',
      copy: 'Copy the web address',
      value: 'https://github.com/shadcn-ui/ui.git',
      description: 'Clone using the web URL.',
    },
    {
      tab: 'ssh',
      id: 'ssh-url',
      label: 'SSH URL',
      copy: 'Copy the key address',
      value: 'git@github.com:shadcn-ui/ui.git',
      description: 'Use a password-protected SSH key.',
    },
    {
      tab: 'cli',
      id: 'cli-command',
      label: 'CLI Command',
      copy: 'Copy the clone line',
      value: 'gh repo clone shadcn-ui/ui',
      description: 'Work fast with our official CLI. ',
      more: 'Learn more about the official CLI',
    },
  ];

  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));
  }

  protected create(): void {
    this.creating.set(true);
    this.#timer = setTimeout(() => this.creating.set(false), CREATING_MS);
  }
}
