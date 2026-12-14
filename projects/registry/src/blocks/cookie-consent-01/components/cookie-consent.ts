import { Component, ElementRef, Injector, afterNextRender, inject, input, linkedSignal, output, viewChild } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from '@/components/ui/field/field';
import { Switch } from '@/components/ui/switch/switch';
import { Presence } from '@/lib/presence';
import { pressOnce } from '@/lib/press';

/** The cookies a visitor can refuse. Every one is off until the visitor allows it. */
export interface CookieChoice {
  readonly preferences: boolean;
  readonly analytics: boolean;
  readonly marketing: boolean;
}

const NONE: CookieChoice = { preferences: false, analytics: false, marketing: false };
const ALL: CookieChoice = { preferences: true, analytics: true, marketing: true };

@Component({
  selector: 't0-cookie-consent',
  imports: [
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    Field,
    FieldContent,
    FieldDescription,
    FieldLabel,
    FieldTitle,
    LucideChevronDown,
    Presence,
    Switch,
  ],
  host: { class: 'contents' },
  template: `
    @if (shown()) {
      <section
        aria-labelledby="cookie-consent-title"
        class="fixed inset-x-4 bottom-4 z-50 motion-presence motion-fade motion-slide motion-slide-from-bottom sm:start-auto sm:w-full sm:max-w-sm"
        [t0Presence]="open()"
        (exited)="shown.set(false)"
      >
        <div t0Card class="max-h-[calc(100svh-2rem)] overflow-y-auto shadow-lg">
          <div t0CardHeader>
            <h2 #title t0CardTitle id="cookie-consent-title" tabindex="-1" class="outline-none">Cookies on this site</h2>
            <p t0CardDescription>We need some cookies to run the site. You choose whether we use the others.</p>
          </div>
          <!-- A visitor who comes back to change a choice sees the switches at once. -->
          <div t0CardContent>
            <!-- The switches open above their button. The card stands on the bottom of the window, so the button stays under the mouse and a second press closes them, where another button would take it for an answer. -->
            <div t0Collapsible [defaultOpen]="choice() !== null" class="flex flex-col-reverse items-start">
              <button t0CollapsibleTrigger variant="link" size="sm" class="px-0">
                Choose cookies
                <svg lucideChevronDown class="motion-morph group-aria-expanded/button:rotate-180" />
              </button>
              <div t0CollapsiblePanel class="w-full motion-collapse">
                <div class="flex flex-col gap-4 pb-2">
                  <!-- On a short screen the kinds scroll, and every button stays in view. -->
                  <div class="-mx-1 scrollbar-none flex max-h-[max(6rem,calc(100svh-25rem))] flex-col gap-4 overflow-y-auto scroll-fade-y px-1">
                    <div t0Field orientation="horizontal">
                      <div t0FieldContent>
                        <div t0FieldTitle>Necessary</div>
                        <p t0FieldDescription>Sign-in, security and your cart.</p>
                      </div>
                      <span t0FieldDescription>Always on</span>
                    </div>
                    @for (kind of kinds; track kind.key) {
                      <div t0Field orientation="horizontal">
                        <div t0FieldContent>
                          <label t0FieldLabel>{{ kind.label }}</label>
                          <p t0FieldDescription>{{ kind.description }}</p>
                        </div>
                        <button t0Switch [checked]="draft()[kind.key]" (checkedChange)="change(kind.key, $event)"></button>
                      </div>
                    }
                  </div>
                  <button t0Button variant="secondary" (keydown)="pressOnce($event)" (action)="decide.emit(draft())">
                    Save these choices
                  </button>
                </div>
              </div>
            </div>
          </div>
          <!-- Both answers look the same, so neither one is the easy way out. -->
          <div t0CardFooter class="grid grid-cols-2 gap-2">
            <button t0Button (keydown)="pressOnce($event)" (action)="decide.emit(none)">Decline all</button>
            <button t0Button (keydown)="pressOnce($event)" (action)="decide.emit(all)">Accept all</button>
          </div>
        </div>
      </section>
    }
  `,
})
export class CookieConsent {
  readonly open = input.required<boolean>();
  /** The choice so far, or null before there is one. */
  readonly choice = input.required<CookieChoice | null>();
  readonly decide = output<CookieChoice>();

  /** Open, or still on its way out. */
  protected readonly shown = linkedSignal<boolean, boolean>({
    source: this.open,
    computation: (open, previous) => open || (previous?.value ?? false),
  });
  /** The switches, which count for nothing until a button is pressed. Each time the card opens they show the choice so far. */
  protected readonly draft = linkedSignal<{ open: boolean; choice: CookieChoice | null }, CookieChoice>({
    source: () => ({ open: this.open(), choice: this.choice() }),
    computation: ({ choice }) => choice ?? NONE,
  });

  /** Focus goes back to the page, and a key that stays down would press what it finds there. */
  protected readonly pressOnce = pressOnce;
  protected readonly none = NONE;
  protected readonly all = ALL;
  protected readonly kinds = [
    { key: 'preferences', label: 'Preferences', description: 'Remember your language and region.' },
    { key: 'analytics', label: 'Analytics', description: 'Count visits and see which pages help.' },
    { key: 'marketing', label: 'Marketing', description: 'Show ads that fit you on other sites.' },
  ] as const;

  readonly #injector = inject(Injector);
  private readonly title = viewChild<ElementRef<HTMLElement>>('title');

  /** Moves focus to the card, once it is on the page. */
  focus(): void {
    afterNextRender(() => this.title()?.nativeElement.focus(), { injector: this.#injector });
  }

  protected change(key: keyof CookieChoice, allowed: boolean): void {
    this.draft.update((draft) => ({ ...draft, [key]: allowed }));
  }
}
