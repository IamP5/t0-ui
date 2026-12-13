import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { LucideRotateCcw } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card/hover-card';
import { Label } from '@/components/ui/label/label';
import { Separator } from '@/components/ui/separator/separator';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { Textarea } from '@/components/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';
import { models, presets, types } from './data';
import {
  CodeViewer,
  ModelSelector,
  PlaygroundSlider,
  PresetActions,
  PresetSave,
  PresetSelector,
  PresetShare,
} from './parts';

// Upstream's app/(app)/examples/playground/page.tsx.
@Component({
  selector: 'docs-playground-example',
  imports: [
    Button,
    CodeViewer,
    HoverCard,
    HoverCardContent,
    HoverCardTrigger,
    Label,
    LucideRotateCcw,
    ModelSelector,
    NgTemplateOutlet,
    PlaygroundSlider,
    PopupLazy,
    PresetActions,
    PresetSave,
    PresetSelector,
    PresetShare,
    Separator,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
    Textarea,
  ],
  host: { class: 'contents' },
  template: `
    <div class="md:hidden">
      <img src="/images/examples/playground-light.png" width="1280" height="916" alt="Playground" class="block h-auto w-full dark:hidden" />
      <img src="/images/examples/playground-dark.png" width="1280" height="916" alt="Playground" class="hidden h-auto w-full dark:block" />
    </div>
    <div class="hidden flex-1 flex-col md:flex">
      <div class="container flex flex-col items-start justify-between gap-2 py-4 sm:flex-row sm:items-center sm:gap-0 md:h-16">
        <h2 class="pl-0.5 text-lg font-semibold">Playground</h2>
        <div class="ml-auto flex w-full gap-2 sm:justify-end">
          <docs-preset-selector [presets]="presets" />
          <docs-preset-save />
          <div class="hidden gap-2 md:flex">
            <docs-code-viewer />
            <docs-preset-share />
          </div>
          <docs-preset-actions />
        </div>
      </div>
      <div t0Separator></div>
      <div t0Tabs defaultValue="complete" class="flex flex-1 flex-col">
        <div class="container flex flex-1 flex-col py-6">
          <div class="grid flex-1 items-stretch gap-6 md:grid-cols-[1fr_200px]">
            <div class="hidden flex-col gap-6 sm:flex md:order-2">
              <div class="grid gap-3">
                <ng-container t0HoverCard [delay]="200">
                  <span
                    t0HoverCardTrigger
                    class="w-fit text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >Mode</span
                  >
                  <div t0HoverCardContent side="left" class="w-[320px] text-sm">
                    <ng-container *t0PopupLazy>
                      Choose the interface that best suits your task. You can provide: a simple prompt to complete,
                      starting and ending text to insert a completion within, or some text with instructions to edit it.
                    </ng-container>
                  </div>
                </ng-container>
                <div t0TabsList aria-label="Mode" class="grid w-full grid-cols-3">
                  <button t0TabsTab value="complete">
                    <span class="sr-only">Complete</span>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <rect x="4" y="3" width="12" height="2" rx="1" fill="currentColor"></rect>
                      <rect x="4" y="7" width="12" height="2" rx="1" fill="currentColor"></rect>
                      <rect x="4" y="11" width="3" height="2" rx="1" fill="currentColor"></rect>
                      <rect x="4" y="15" width="3" height="2" rx="1" fill="currentColor"></rect>
                      <rect x="8.5" y="11" width="3" height="2" rx="1" fill="currentColor"></rect>
                      <rect x="8.5" y="15" width="3" height="2" rx="1" fill="currentColor"></rect>
                      <rect x="13" y="11" width="3" height="2" rx="1" fill="currentColor"></rect>
                    </svg>
                  </button>
                  <button t0TabsTab value="insert">
                    <span class="sr-only">Insert</span>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none" class="h-5 w-5" aria-hidden="true">
                      <path
                        fill-rule="evenodd"
                        clip-rule="evenodd"
                        d="M14.491 7.769a.888.888 0 0 1 .287.648.888.888 0 0 1-.287.648l-3.916 3.667a1.013 1.013 0 0 1-.692.268c-.26 0-.509-.097-.692-.268L5.275 9.065A.886.886 0 0 1 5 8.42a.889.889 0 0 1 .287-.64c.181-.17.427-.267.683-.269.257-.002.504.09.69.258L8.903 9.87V3.917c0-.243.103-.477.287-.649.183-.171.432-.268.692-.268.26 0 .509.097.692.268a.888.888 0 0 1 .287.649V9.87l2.245-2.102c.183-.172.432-.269.692-.269.26 0 .508.097.692.269Z"
                        fill="currentColor"
                      ></path>
                      <rect x="4" y="15" width="3" height="2" rx="1" fill="currentColor"></rect>
                      <rect x="8.5" y="15" width="3" height="2" rx="1" fill="currentColor"></rect>
                      <rect x="13" y="15" width="3" height="2" rx="1" fill="currentColor"></rect>
                    </svg>
                  </button>
                  <button t0TabsTab value="edit">
                    <span class="sr-only">Edit</span>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none" class="h-5 w-5" aria-hidden="true">
                      <rect x="4" y="3" width="12" height="2" rx="1" fill="currentColor"></rect>
                      <rect x="4" y="7" width="12" height="2" rx="1" fill="currentColor"></rect>
                      <rect x="4" y="11" width="3" height="2" rx="1" fill="currentColor"></rect>
                      <rect x="4" y="15" width="4" height="2" rx="1" fill="currentColor"></rect>
                      <rect x="8.5" y="11" width="3" height="2" rx="1" fill="currentColor"></rect>
                      <path
                        d="M17.154 11.346a1.182 1.182 0 0 0-1.671 0L11 15.829V17.5h1.671l4.483-4.483a1.182 1.182 0 0 0 0-1.671Z"
                        fill="currentColor"
                      ></path>
                    </svg>
                  </button>
                </div>
              </div>
              <docs-model-selector [types]="types" [models]="models" />
              <docs-playground-slider
                id="temperature"
                label="Temperature"
                [max]="1"
                [step]="0.1"
                [defaultValue]="0.56"
                hint="Controls randomness: lowering results in less random completions. As the temperature approaches zero, the model will become deterministic and repetitive."
              />
              <docs-playground-slider
                id="maxlength"
                label="Maximum Length"
                [max]="4000"
                [step]="10"
                [defaultValue]="256"
                hint="The maximum number of tokens to generate. Requests can use up to 2,048 or 4,000 tokens, shared between prompt and completion. The exact limit varies by model."
              />
              <docs-playground-slider
                id="top-p"
                label="Top P"
                [max]="1"
                [step]="0.1"
                [defaultValue]="0.9"
                hint="Control diversity via nucleus sampling: 0.5 means half of all likelihood-weighted options are considered."
              />
            </div>
            <div class="flex flex-1 flex-col *:data-[slot=tab-content]:flex-1 md:order-1">
              <div t0TabsPanel value="complete" class="mt-0 border-0 p-0">
                <div class="flex h-full flex-col gap-4">
                  <textarea
                    t0Textarea
                    aria-label="Prompt"
                    placeholder="Write a tagline for an ice cream shop"
                    class="min-h-[400px] flex-1 p-4 md:min-h-[700px] lg:min-h-[700px]"
                  ></textarea>
                  <ng-container *ngTemplateOutlet="actions" />
                </div>
              </div>
              <div t0TabsPanel value="insert" class="mt-0 flex flex-col gap-4 border-0 p-0">
                <div class="grid h-full grid-rows-2 gap-6 lg:grid-cols-2 lg:grid-rows-1">
                  <textarea
                    t0Textarea
                    aria-label="Text to insert into"
                    placeholder="We're writing to [inset]. Congrats from OpenAI!"
                    class="h-full min-h-[300px] p-4 lg:min-h-[700px] xl:min-h-[700px]"
                  ></textarea>
                  <div class="rounded-md border bg-muted"></div>
                </div>
                <ng-container *ngTemplateOutlet="actions" />
              </div>
              <div t0TabsPanel value="edit" class="mt-0 flex flex-col gap-4 border-0 p-0">
                <div class="grid h-full gap-6 lg:grid-cols-2">
                  <div class="flex flex-col gap-4">
                    <div class="flex flex-1 flex-col gap-2">
                      <label t0Label for="input" class="sr-only">Input</label>
                      <textarea
                        t0Textarea
                        id="input"
                        placeholder="We is going to the market."
                        class="flex-1 p-4 lg:min-h-[580px]"
                      ></textarea>
                    </div>
                    <div class="flex flex-col gap-2">
                      <label t0Label for="instructions">Instructions</label>
                      <textarea t0Textarea id="instructions" placeholder="Fix the grammar."></textarea>
                    </div>
                  </div>
                  <div class="min-h-[400px] rounded-md border bg-muted lg:min-h-[700px]"></div>
                </div>
                <ng-container *ngTemplateOutlet="actions" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <ng-template #actions>
      <div class="flex items-center gap-2">
        <button t0Button>Submit</button>
        <button t0Button variant="secondary">
          <span class="sr-only">Show history</span>
          <svg lucideRotateCcw></svg>
        </button>
      </div>
    </ng-template>
  `,
})
export class PlaygroundExample {
  protected readonly types = types;
  protected readonly models = models;
  protected readonly presets = presets;
}
