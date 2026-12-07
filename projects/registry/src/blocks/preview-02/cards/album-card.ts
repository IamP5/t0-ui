import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { Card, CardContent, CardDescription, CardFooter, CardTitle } from '@/components/ui/card/card';
import { Separator } from '@/components/ui/separator/separator';

@Component({
  selector: 't0-album-card',
  imports: [Badge, Card, CardContent, CardDescription, CardFooter, CardTitle, Separator],
  template: `
    <div t0Card>
      <div t0CardContent class="flex flex-col gap-4">
        <div class="relative overflow-hidden rounded-lg">
          <img
            src="https://images.unsplash.com/photo-1534088568595-a066f410bcda?w=800&h=800&fit=crop"
            alt="Synthetic Horizons EP cover art"
            class="aspect-square w-full object-cover"
          />
          <span t0Badge class="absolute top-3 right-3">$26,033.79</span>
        </div>
        <div class="flex flex-col gap-1">
          <div t0CardTitle>Synthetic Horizons EP</div>
          <div t0CardDescription class="text-xs tracking-wider uppercase">Released Aug 14, 2023</div>
        </div>
      </div>
      <div t0CardFooter class="flex-col gap-4">
        <div t0Separator></div>
        <div class="grid w-full grid-cols-2 gap-4">
          <div class="flex flex-col gap-0.5">
            <span class="text-xs tracking-wider text-muted-foreground uppercase">Tracks</span>
            <span class="text-lg font-medium tabular-nums">6 Tracks</span>
          </div>
          <div class="flex flex-col gap-0.5">
            <span class="line-clamp-1 text-xs tracking-wider text-muted-foreground uppercase">Cumulative Streams</span>
            <span class="text-lg font-medium tabular-nums">6,198,524</span>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AlbumCard {}
