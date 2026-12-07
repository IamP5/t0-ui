import { Component } from '@angular/core';
import { LucideLock } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';

@Component({
  selector: 't0-front-door',
  imports: [Badge, Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, LucideLock],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Front Door</div>
        <div t0CardDescription>Smart Lock Pro</div>
        <div t0CardAction>
          <div class="flex items-center gap-1.5 text-sm text-muted-foreground">
            Locked
            <svg lucideLock class="size-4" />
          </div>
        </div>
      </div>
      <div t0CardContent>
        <div
          class="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-muted bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,var(--border)_10px,var(--border)_11px)]"
        >
          <span t0Badge variant="destructive" class="absolute top-2 right-2">Live</span>
        </div>
      </div>
    </div>
  `,
})
export class FrontDoor {}
