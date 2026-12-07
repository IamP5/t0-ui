import { Component } from '@angular/core';
import { LucideImage } from '@lucide/angular';
import { FileInput, FileInputTrigger } from '@ui-sdk/angular/file-input';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter } from '@/components/ui/card/card';
import { Item } from '@/components/ui/item/item';
import { Label } from '@/components/ui/label/label';

@Component({
  selector: 't0-cover-art',
  imports: [Button, Card, CardContent, CardDescription, CardFooter, FileInput, FileInputTrigger, Item, Label, LucideImage],
  template: `
    <div t0Card uiFileInput accept="image/jpeg,image/png" aria-label="Cover art file">
      <div t0CardContent class="flex flex-col gap-3">
        <label
          t0Label
          for="cover-art"
          class="text-center text-xs font-normal tracking-wider text-muted-foreground uppercase"
        >
          Cover Art
        </label>
        <div t0Item class="aspect-square" variant="outline">
          <button uiFileInputTrigger id="cover-art" class="flex size-full cursor-pointer items-center justify-center">
            <svg lucideImage class="size-10 text-muted-foreground/50" />
          </button>
        </div>
      </div>
      <div t0CardFooter class="flex-col gap-2">
        <button t0Button uiFileInputTrigger variant="secondary" class="w-full cursor-pointer">Upload Artwork</button>
        <div t0CardDescription class="text-center text-xs">
          Minimum 3000 × 3000px
          <br />
          JPEG or PNG only
        </div>
      </div>
    </div>
  `,
})
export class CoverArt {}
