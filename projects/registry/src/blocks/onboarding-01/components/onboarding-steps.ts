import { Component, ElementRef, computed, linkedSignal, signal, viewChild } from '@angular/core';
import {
  LucideBug,
  LucideCalendar,
  LucideChartBar,
  LucideCheck,
  LucideDynamicIcon,
  LucideFileText,
  LucideMap,
  LucideTarget,
  LucideX,
} from '@lucide/angular';
import type { Token, TokenInputValue } from '@ui-sdk/angular/token-input';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card/card';
import { Chip, ChipGroup } from '@/components/ui/chip-group/chip-group';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import {
  Stepper,
  StepperContent,
  StepperContents,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@/components/ui/stepper/stepper';
import {
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  TokenInputTokenDef,
  TokenInputTokenRemove,
} from '@/components/ui/tag-input/tag-input';
import { isSecondClick } from '@/lib/press';

// Each step is a form of its own, so the browser checks its fields before `submit` shows the next one.
// The answers are signals of this component. `finish()` is the place to save them.
//
// The buttons of the last step take no focus from the mouse. The field makes a tag of its text when it
// loses focus, and a tag that wraps to a new line would move the button away before the click.
@Component({
  selector: 't0-onboarding-steps',
  imports: [
    Button,
    Card,
    CardContent,
    CardDescription,
    CardTitle,
    Chip,
    ChipGroup,
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
    Input,
    LucideCheck,
    LucideDynamicIcon,
    LucideX,
    Stepper,
    StepperContent,
    StepperContents,
    StepperIndicator,
    StepperItem,
    StepperList,
    StepperSeparator,
    StepperTitle,
    StepperTrigger,
    TokenInput,
    TokenInputEditor,
    TokenInputToken,
    TokenInputTokenDef,
    TokenInputTokenRemove,
  ],
  host: { class: 'block' },
  template: `
    <div t0Card>
      <div t0CardContent>
        <div t0Stepper linear [(value)]="step" aria-label="Set up your workspace" class="gap-(--card-spacing)">
          <ol t0StepperList>
            @for (item of steps; track item.value) {
              <li t0StepperItem [value]="item.value">
                <button t0StepperTrigger>
                  <span t0StepperIndicator></span>
                  <span t0StepperTitle>{{ item.title }}</span>
                </button>
                <span t0StepperSeparator></span>
              </li>
            }
          </ol>

          <div t0StepperContents>
            <form t0StepperContent value="profile" class="flex flex-col gap-(--card-spacing)" (submit)="show('goals', $event)">
              <div class="flex flex-col gap-1.5">
                <h1 t0CardTitle>Tell us who you are</h1>
                <p t0CardDescription>Your teammates see this next to your work.</p>
              </div>
              <div t0FieldGroup>
                <div t0Field>
                  <label t0FieldLabel>Full name</label>
                  <input t0Input required pattern=".*\\S.*" autocomplete="name" placeholder="Ada Lovelace" [(value)]="name" />
                  <!-- The error takes the place of this line, so the button below stays under the pointer. -->
                  <p t0FieldDescription class="mt-0! has-[+[data-slot=field-error]:not([hidden])]:hidden">This is the only required answer.</p>
                  <p t0FieldError>Enter your name.</p>
                </div>
                <div t0Field>
                  <label t0FieldLabel>Job title</label>
                  <input t0Input autocomplete="organization-title" placeholder="Engineering lead" [(value)]="job" />
                  <p t0FieldDescription>You can leave this empty.</p>
                </div>
              </div>
              <div class="flex justify-end">
                <button t0Button type="submit" (click)="skipSecondClick($event)">Continue <span class="sr-only">to step 2</span></button>
              </div>
            </form>

            <form t0StepperContent value="goals" class="flex flex-col gap-(--card-spacing)" (submit)="show('team', $event)">
              <div class="flex flex-col gap-1.5">
                <h1 t0CardTitle>What do you want to do first?</h1>
                <p t0CardDescription>Pick as many as you like. Each one adds a template to your workspace.</p>
              </div>
              <div t0ChipGroup multiple [(value)]="goals" aria-label="What to do first">
                @for (goal of allGoals; track goal.value) {
                  <button t0Chip [value]="goal.value">
                    <svg [lucideIcon]="goal.icon" data-show="idle" />
                    <svg lucideCheck data-show="selected" />
                    {{ goal.label }}
                  </button>
                }
              </div>
              <div class="flex justify-between">
                <button t0Button type="button" variant="outline" (click)="back('profile', $event)">Back <span class="sr-only">to step 1</span></button>
                <button t0Button type="submit" (click)="skipSecondClick($event)">Continue <span class="sr-only">to step 3</span></button>
              </div>
            </form>

            <form t0StepperContent value="team" class="flex flex-col gap-(--card-spacing)" (submit)="finish($event)">
              <div class="flex flex-col gap-1.5">
                <h1 t0CardTitle>Invite your team</h1>
                <p t0CardDescription>They get an email with a link to this workspace. You can also do this later.</p>
              </div>
              <div t0Field [invalid]="wrong()" [shake]="refusals()">
                <label t0FieldLabel>Email addresses</label>
                <div t0TokenInput [createToken]="invite" [separator]="separator" [(value)]="people">
                  <div t0TokenInputEditor placeholder="name@example.com"></div>
                  <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
                    <span class="truncate">{{ token.label }}</span>
                    <span t0TokenInputTokenRemove><svg lucideX /></span>
                  </span>
                </div>
                @if (wrong()) {
                  <p t0FieldError>Enter a full email address.</p>
                } @else {
                  <p t0FieldDescription>You can paste a list.</p>
                }
              </div>
              <div class="flex justify-between" (mousedown)="$event.preventDefault()">
                <button t0Button type="button" variant="outline" (click)="back('goals', $event)">Back <span class="sr-only">to step 2</span></button>
                <button t0Button type="submit" (click)="skipSecondClick($event)">Finish setup</button>
              </div>
            </form>

            <div t0StepperContent value="done" aria-label="Your workspace is ready" class="flex flex-col gap-(--card-spacing)">
              <div class="flex flex-col gap-1.5">
                <h1 t0CardTitle class="wrap-anywhere">Your workspace is ready, {{ name().trim() }}</h1>
                <p t0CardDescription>Press a step above to change what you chose.</p>
              </div>
              <dl class="flex flex-col gap-2">
                @for (row of summary(); track row.term) {
                  <div class="sm:flex sm:gap-4">
                    <dt class="shrink-0 text-muted-foreground sm:w-20">{{ row.term }}</dt>
                    <dd class="min-w-0 wrap-anywhere">{{ row.text }}</dd>
                  </div>
                }
              </dl>
              <a t0Button href="#" (click)="skipSecondClick($event)">Open workspace</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class OnboardingSteps {
  protected readonly steps = [
    { value: 'profile', title: 'Profile' },
    { value: 'goals', title: 'Goals' },
    { value: 'team', title: 'Team' },
  ];
  protected readonly allGoals = [
    { value: 'roadmap', label: 'Plan a roadmap', icon: LucideMap },
    { value: 'bugs', label: 'Track bugs', icon: LucideBug },
    { value: 'docs', label: 'Write docs', icon: LucideFileText },
    { value: 'meetings', label: 'Run meetings', icon: LucideCalendar },
    { value: 'targets', label: 'Set targets', icon: LucideTarget },
    { value: 'reports', label: 'Build reports', icon: LucideChartBar },
  ];
  /** An address ends at a comma, a semicolon, a space or a new line. */
  protected readonly separator = /[,;\s]/;

  protected readonly step = signal('profile');
  protected readonly name = signal('');
  protected readonly job = signal('');
  protected readonly goals = signal<string[]>([]);
  protected readonly people = signal<TokenInputValue>([]);
  /** The text that `invite` refused last, for as long as the field holds it. */
  private readonly refused = linkedSignal<TokenInputValue, string | null>({
    source: this.people,
    computation: (people, previous) => (previous?.value && this.texts(people).includes(previous.value) ? previous.value : null),
  });
  protected readonly wrong = computed(() => this.refused() !== null);
  protected readonly refusals = signal(0);

  protected readonly summary = computed(() => [
    ...(this.job().trim() ? [{ term: 'Job title', text: this.job().trim() }] : []),
    { term: 'Templates', text: this.allGoals.filter(({ value }) => this.goals().includes(value)).map(({ label }) => label).join(', ') || 'None yet' },
    { term: 'Invited', text: this.people().map((person) => (typeof person === 'string' ? person : person.label)).join(', ') || 'Nobody yet' },
  ]);

  private readonly emails = viewChild.required(TokenInputEditor, { read: ElementRef<HTMLElement> });
  #movedAt = -Infinity;

  /** Holds back the second click of a double click, which lands on a button of the step that just came in. */
  protected skipSecondClick(event: Event): void {
    if (isSecondClick(event, this.#movedAt)) event.preventDefault();
  }

  protected back(step: string, event: Event): void {
    if (!isSecondClick(event, this.#movedAt)) this.show(step, event);
  }

  protected show(step: string, event: Event): void {
    event.preventDefault();
    this.#movedAt = performance.now();
    this.step.set(step);
  }

  /** Makes a tag of an address. Other text stays in the field, so it can be corrected. */
  protected readonly invite = (text: string): Token | null => {
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
    if (!valid) this.refused.set(text);
    return valid ? { type: 'email', value: text.toLowerCase(), label: text } : null;
  };

  /** The pieces of text that are no tag yet. */
  private texts(people: TokenInputValue): string[] {
    return people.flatMap((part) => (typeof part === 'string' ? part.split(this.separator).filter(Boolean) : []));
  }

  protected finish(event: Event): void {
    event.preventDefault();
    // Text that is no tag yet is an address to check, so nothing that was typed gets lost.
    const found = this.people().flatMap((part) =>
      typeof part === 'string' ? part.split(this.separator).filter(Boolean).map(this.invite) : part,
    );
    const tokens = found.filter((token) => token !== null);
    if (tokens.length < found.length) {
      this.refusals.update((count) => count + 1);
      this.emails().nativeElement.focus();
      return;
    }
    this.people.set(tokens.filter(({ value }, at) => tokens.findIndex((token) => token.value === value) === at));
    // Save `name()`, `job()`, `goals()` and the `value` of each token here.
    this.show('done', event);
  }
}
