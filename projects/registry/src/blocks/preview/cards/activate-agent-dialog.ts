import { Component } from '@angular/core';
import { LucideCircleCheck } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Alert, AlertDescription } from '@/components/ui/alert/alert';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Item, ItemContent, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item/item';

interface Phrase {
  readonly text: string;
  readonly strong?: true;
}

interface AgentFeature {
  readonly id: string;
  readonly phrases: readonly Phrase[];
  readonly badge?: string;
}

const AGENT_FEATURES: readonly AgentFeature[] = [
  {
    id: 'code-reviews',
    phrases: [
      { text: 'Code reviews', strong: true },
      { text: ' with full codebase context to catch ' },
      { text: 'hard-to-find', strong: true },
      { text: ' bugs.' },
    ],
  },
  {
    id: 'code-suggestions',
    phrases: [{ text: 'Code suggestions', strong: true }, { text: ' validated in sandboxes before you merge.' }],
  },
  {
    id: 'root-cause',
    phrases: [
      { text: 'Root-cause analysis', strong: true },
      { text: ' for production issues with deployment context. ' },
    ],
    badge: 'Requires Observability Plus',
  },
];

@Component({
  selector: 't0-activate-agent-dialog',
  imports: [
    Alert,
    AlertDescription,
    Badge,
    Button,
    ButtonPrimitive,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Item,
    ItemContent,
    ItemGroup,
    ItemMedia,
    ItemTitle,
    LucideCircleCheck,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Ship faster & safer with Vercel Agent</div>
        <div t0CardDescription>
          Your use is subject to Vercel's
          <a uiButton href="#">Public Beta Agreement</a>
          and
          <a uiButton href="#">AI Product Terms</a>.
        </div>
      </div>
      <div t0CardContent class="flex flex-col gap-4">
        <div t0ItemGroup class="gap-0">
          @for (feature of features; track feature.id) {
            <div t0Item size="xs" class="px-0">
              <div t0ItemMedia variant="icon" class="self-start">
                <svg lucideCircleCheck class="size-5 fill-primary text-primary-foreground" />
              </div>
              <div t0ItemContent>
                <div
                  t0ItemTitle
                  class="inline leading-relaxed font-normal text-muted-foreground *:[strong]:font-medium *:[strong]:text-foreground"
                >
                  @for (phrase of feature.phrases; track phrase.text) {
                    @if (phrase.strong) {
                      <strong>{{ phrase.text }}</strong>
                    } @else {
                      {{ phrase.text }}
                    }
                  }
                  @if (feature.badge) {
                    <span t0Badge variant="secondary" class="bg-chart-1 text-chart-5">{{ feature.badge }}</span>
                  }
                </div>
              </div>
            </div>
          }
        </div>
        <div t0Alert>
          <div t0AlertDescription>Pro teams get $100 in Vercel Agent trial credit for 2 weeks after activation.</div>
        </div>
      </div>
      <div t0CardFooter class="justify-end gap-2">
        <button t0Button variant="outline" aria-label="Cancel agent activation">Cancel</button>
        <button
          t0Button
          data-agent-confirm="Enables Vercel Agent for the team and accepts Vercel's Public Beta Agreement and AI Product Terms"
        >
          Enable with $100 credits
        </button>
      </div>
    </div>
  `,
})
export class ActivateAgentDialog {
  protected readonly features = AGENT_FEATURES;
}
