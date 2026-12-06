import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';

@Component({
  selector: 'docs-card-demo',
  imports: [Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle],
  template: `
    <div t0Card class="w-full max-w-sm">
      <div t0CardHeader>
        <div t0CardTitle>Team plan</div>
        <div t0CardDescription>For small teams that ship together.</div>
        <div t0CardAction>
          <button t0Button variant="link" type="button">Compare</button>
        </div>
      </div>
      <div t0CardContent>
        <p class="text-sm">Up to 10 seats, shared projects and priority support.</p>
      </div>
      <div t0CardFooter class="gap-2">
        <button t0Button type="button">Upgrade</button>
        <button t0Button variant="outline" type="button">Not now</button>
      </div>
    </div>
  `,
})
export class CardDemo {}
