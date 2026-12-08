import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';

@Component({
  selector: 'docs-card-image-demo',
  imports: [Badge, Button, Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle],
  template: `
    <div t0Card class="relative mx-auto w-full max-w-sm pt-0">
      <div class="absolute inset-0 z-30 aspect-video bg-black/35"></div>
      <img
        src="https://avatar.vercel.sh/shadcn1"
        alt="Event cover"
        class="relative z-20 aspect-video w-full object-cover brightness-60 grayscale dark:brightness-40"
      />
      <div t0CardHeader>
        <div t0CardAction>
          <span t0Badge variant="secondary">Featured</span>
        </div>
        <div t0CardTitle>Design systems meetup</div>
        <div t0CardDescription>A practical talk on component APIs, accessibility, and shipping faster.</div>
      </div>
      <div t0CardFooter>
        <button t0Button class="w-full">View Event</button>
      </div>
    </div>
  `,
})
export class CardImageDemo {}
