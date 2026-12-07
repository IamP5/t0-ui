import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Badge } from '@/components/ui/badge/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';

@Component({
  selector: 't0-contributors',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
    Badge,
    ButtonPrimitive,
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
  ],
  template: `
    <div t0Card class="max-w-sm">
      <div t0CardHeader>
        <div t0CardTitle>Contributors <span t0Badge variant="secondary">312</span></div>
      </div>
      <div t0CardContent>
        <div class="flex flex-wrap gap-2">
          @for (username of usernames; track username) {
            <span t0Avatar class="grayscale">
              <img t0AvatarImage [src]="'https://github.com/' + username + '.png'" [alt]="username" />
              <span t0AvatarFallback>{{ username.charAt(0) }}</span>
            </span>
          }
        </div>
      </div>
      <div t0CardFooter>
        <a uiButton href="#" class="text-sm underline underline-offset-4">+ 810 contributors</a>
      </div>
    </div>
  `,
})
export class Contributors {
  protected readonly usernames = [
    'shadcn',
    'vercel',
    'nextjs',
    'tailwindlabs',
    'typescript-lang',
    'eslint',
    'prettier',
    'babel',
    'webpack',
    'rollup',
    'parcel',
    'vite',
    'react',
    'vue',
    'angular',
    'solid',
  ];
}
