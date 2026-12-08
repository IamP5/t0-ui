import { Component } from '@angular/core';
import { ItemContent, ItemDescription, ItemGroup, ItemLink, ItemMedia, ItemTitle } from '@/components/ui/item/item';

const music = [
  { title: 'Midnight City Lights', artist: 'Neon Dreams', album: 'Electric Nights', duration: '3:45' },
  { title: 'Coffee Shop Conversations', artist: 'The Morning Brew', album: 'Urban Stories', duration: '4:05' },
  { title: 'Digital Rain', artist: 'Cyber Symphony', album: 'Binary Beats', duration: '3:30' },
];

// Each linked item sits in a list item: `t0ItemGroup` is a list, and a role written on the link
// would hide that it is a link.
@Component({
  selector: 'docs-item-image-demo',
  imports: [ItemContent, ItemDescription, ItemGroup, ItemLink, ItemMedia, ItemTitle],
  template: `
    <div class="flex w-full max-w-md flex-col gap-6">
      <div t0ItemGroup class="gap-4">
        @for (song of music; track song.title) {
          <div role="listitem">
            <a t0ItemLink variant="outline" href="#">
              <div t0ItemMedia variant="image">
                <img [src]="cover(song.title)" [alt]="song.title" width="32" height="32" class="object-cover grayscale" />
              </div>
              <div t0ItemContent>
                <div t0ItemTitle class="line-clamp-1">
                  {{ song.title }} - <span class="text-muted-foreground">{{ song.album }}</span>
                </div>
                <p t0ItemDescription>{{ song.artist }}</p>
              </div>
              <div t0ItemContent class="flex-none text-center">
                <p t0ItemDescription>{{ song.duration }}</p>
              </div>
            </a>
          </div>
        }
      </div>
    </div>
  `,
})
export class ItemImageDemo {
  protected readonly music = music;

  protected cover(title: string): string {
    return `https://avatar.vercel.sh/${encodeURIComponent(title)}`;
  }
}
