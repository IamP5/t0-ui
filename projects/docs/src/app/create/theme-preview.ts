import { Component, input, signal } from '@angular/core';
import { Input } from '@ui-sdk/angular/input';
import { Field, FieldLabel } from '@ui-sdk/angular/field';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion/accordion';
import { Button, buttonVariants } from '@/components/ui/button/button';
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
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { DocsSlider } from '../ui/slider';
import { DocsSwitch } from '../ui/switch';

/** Real components on a surface restyled by inline theme variables. */
@Component({
  selector: 'docs-theme-preview',
  imports: [
    Accordion,
    AccordionHeader,
    AccordionItem,
    AccordionPanel,
    AccordionTrigger,
    Button,
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DocsSlider,
    DocsSwitch,
    Field,
    FieldLabel,
    Input,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
  ],
  host: {
    'data-slot': 'theme-preview',
    class:
      'block rounded-xl border bg-background p-4 text-foreground [font-family:var(--font-sans)] tracking-[var(--tracking-normal)] sm:p-6',
    '[style]': 'vars()',
  },
  template: `
    <div class="grid gap-4 lg:grid-cols-2">
      <section
        class="grid content-start gap-4 self-start rounded-xl border bg-card p-4 text-card-foreground [box-shadow:var(--shadow-sm)]"
        aria-labelledby="preview-account"
      >
        <div class="grid gap-1">
          <h3 id="preview-account" class="text-lg font-semibold [font-family:var(--font-heading)]">
            Create an account
          </h3>
          <p class="text-sm text-muted-foreground">Enter your email to get started.</p>
        </div>
        <div uiField class="grid gap-2">
          <label uiFieldLabel class="text-sm font-medium">Email</label>
          <input
            uiInput
            type="email"
            placeholder="name@example.com"
            class="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          />
        </div>
        <docs-switch
          label="Email me product news"
          [checked]="news()"
          (checkedChange)="news.set($event)"
        />
        <docs-slider
          label="Seats"
          [value]="seats()"
          (valueChange)="seats.set($event)"
          [min]="1"
          [max]="20"
          [step]="1"
        />
        <div class="flex flex-wrap gap-2">
          <button t0Button type="button">Create account</button>
          <button t0Button variant="outline" type="button">Sign in</button>
        </div>
      </section>

      <div class="grid content-start gap-4">
        <section
          class="grid gap-3 rounded-xl border bg-card p-4 text-card-foreground [box-shadow:var(--shadow-sm)]"
          aria-labelledby="preview-buttons"
        >
          <h3 id="preview-buttons" class="text-sm font-semibold [font-family:var(--font-heading)]">
            Buttons
          </h3>
          <div class="flex flex-wrap gap-2">
            <button t0Button size="sm" type="button">Default</button>
            <button t0Button size="sm" variant="secondary" type="button">Secondary</button>
            <button t0Button size="sm" variant="outline" type="button">Outline</button>
            <button t0Button size="sm" variant="ghost" type="button">Ghost</button>
            <button t0Button size="sm" variant="destructive" type="button">Delete</button>
            <button t0Button size="sm" variant="link" type="button">Link</button>
          </div>
          <ng-container t0Dialog>
            <button t0DialogTrigger type="button" [class]="outline">Open a dialog</button>
            <div t0DialogBackdrop></div>
            <div t0DialogContent>
              <div t0DialogHeader>
                <h2 t0DialogTitle class="font-semibold [font-family:var(--font-heading)]">
                  Archive project
                </h2>
                <p t0DialogDescription class="text-sm text-muted-foreground">
                  The project moves to the archive. You can restore it at any time.
                </p>
              </div>
              <div t0DialogFooter>
                <button t0DialogClose type="button" [class]="outline">Cancel</button>
                <button t0DialogClose type="button" [class]="primary">Archive</button>
              </div>
            </div>
          </ng-container>
        </section>

        <section
          class="rounded-xl border bg-card p-4 text-card-foreground [box-shadow:var(--shadow-sm)]"
          aria-label="Tabs"
        >
          <div t0Tabs defaultValue="overview">
            <div t0TabsList aria-label="Project">
              <button t0TabsTab value="overview">Overview</button>
              <button t0TabsTab value="activity">Activity</button>
              <button t0TabsTab value="settings">Settings</button>
            </div>
            <div t0TabsPanel value="overview" class="pt-2 text-muted-foreground">
              Three open tasks, one due today.
            </div>
            <div t0TabsPanel value="activity" class="pt-2 text-muted-foreground">
              Last change two hours ago.
            </div>
            <div t0TabsPanel value="settings" class="pt-2 text-muted-foreground">
              Visible to your team.
            </div>
          </div>
        </section>

        <section
          class="rounded-xl border bg-card px-4 py-1 text-card-foreground [box-shadow:var(--shadow-sm)]"
          aria-label="Questions"
        >
          <div t0Accordion aria-label="Questions" [defaultValue]="['plans']">
            <div t0AccordionItem value="plans">
              <h3 t0AccordionHeader>
                <button t0AccordionTrigger>Can I change plans later?</button>
              </h3>
              <div t0AccordionPanel class="text-muted-foreground">
                Yes. Changes apply from the next billing period.
              </div>
            </div>
            <div t0AccordionItem value="export">
              <h3 t0AccordionHeader><button t0AccordionTrigger>Can I export my data?</button></h3>
              <div t0AccordionPanel class="text-muted-foreground">Any time, as CSV or JSON.</div>
            </div>
          </div>
        </section>

        <section
          class="grid gap-2 rounded-xl border bg-card p-4 text-card-foreground [box-shadow:var(--shadow-sm)]"
          aria-labelledby="preview-chart"
        >
          <h3 id="preview-chart" class="text-sm font-semibold [font-family:var(--font-heading)]">
            Chart colors
          </h3>
          <div
            class="flex h-16 items-end gap-2"
            role="img"
            aria-label="Bars in the five chart colors"
          >
            @for (bar of bars; track bar.token) {
              <div
                class="flex-1 rounded-t-[calc(var(--radius)*0.6)]"
                [style.height.%]="bar.height"
                [style.background]="'var(--' + bar.token + ')'"
              ></div>
            }
          </div>
        </section>
      </div>
    </div>
  `,
})
export class ThemePreview {
  readonly vars = input.required<Record<string, string>>();
  protected readonly news = signal(true);
  protected readonly seats = signal(5);
  protected readonly outline = buttonVariants({ variant: 'outline', class: 'w-fit' });
  protected readonly primary = buttonVariants();
  protected readonly bars = [
    { token: 'chart-1', height: 70 },
    { token: 'chart-2', height: 45 },
    { token: 'chart-3', height: 90 },
    { token: 'chart-4', height: 60 },
    { token: 'chart-5', height: 35 },
  ];
}
