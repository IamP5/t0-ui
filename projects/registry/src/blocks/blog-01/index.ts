import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar/avatar';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { InView } from '@/lib/in-view';
import { POSTS } from './data';

@Component({
  selector: 't0-blog-01',
  imports: [
    Avatar,
    AvatarFallback,
    Badge,
    Button,
    ButtonPrimitive,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    DatePipe,
    InView,
  ],
  host: { class: 'block w-full px-6 py-16 md:py-24' },
  template: `
    <section aria-labelledby="blog-title" class="mx-auto flex w-full max-w-5xl flex-col gap-10">
      <div class="flex flex-wrap items-end justify-between gap-6">
        <div class="flex max-w-xl flex-col gap-3">
          <h2 id="blog-title" class="font-heading text-3xl font-semibold tracking-tight text-balance md:text-4xl">From the blog</h2>
          <p class="text-base text-pretty text-muted-foreground">Notes on what we build, how we build it, and what we got wrong.</p>
        </div>
        <a t0Button variant="outline" href="#">All posts</a>
      </div>

      <!-- Each row counts from 0, so a card far down the page does not wait for the ones above it. -->
      <ul class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        @for (post of posts; track post.id) {
          <li
            t0InView
            class="motion-reveal md:first:col-span-2 md:not-first:[--motion-index:mod(var(--post),2)] lg:first:col-span-3 lg:not-first:[--motion-index:mod(var(--post),3)]"
            [style.--post]="$index - 1"
          >
            <!-- The link holds the hover and stays in its place. On the card, its edge would leave the pointer. -->
            <a uiButton [href]="'#' + post.id" [attr.aria-labelledby]="post.id + '-title'" class="group/post block h-full outline-none">
              <article
                t0Card
                class="motion-morph h-full group-hover/post:-translate-y-[calc(--spacing(1)*var(--motion-intensity))] group-hover/post:shadow-lg group-focus-visible/post:outline-2 group-focus-visible/post:outline-ring md:data-wide:flex-row md:data-wide:gap-0 md:data-wide:py-0 md:data-wide:*:[img:first-child]:rounded-none"
                [attr.data-wide]="$first && post.image ? '' : null"
              >
                @if (post.image) {
                  <img
                    [src]="post.image"
                    alt=""
                    class="aspect-video w-full object-cover md:group-data-wide/card:w-1/2 dark:brightness-[0.2] dark:grayscale"
                  />
                }
                <div class="flex flex-1 flex-col gap-(--card-spacing) md:group-data-wide/card:py-(--card-spacing)">
                  <div t0CardHeader>
                    <span t0Badge variant="secondary" class="mb-2">{{ post.topic }}</span>
                    <h3 t0CardTitle class="text-balance md:group-data-wide/card:text-2xl" [id]="post.id + '-title'">{{ post.title }}</h3>
                    <p t0CardDescription class="text-pretty">{{ post.excerpt }}</p>
                  </div>
                  <div t0CardContent class="mt-auto">
                    <div class="flex items-center gap-3">
                      <span t0Avatar aria-hidden="true"><span t0AvatarFallback>{{ post.author.initials }}</span></span>
                      <div class="min-w-0">
                        <p class="font-medium">{{ post.author.name }}</p>
                        <p class="text-muted-foreground">
                          <time [attr.datetime]="post.date">{{ post.date | date: 'mediumDate' }}</time>
                          <span aria-hidden="true"> · </span>{{ post.minutes }} min read
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </a>
          </li>
        }
      </ul>
    </section>
  `,
})
export class Blog01 {
  protected readonly posts = POSTS;
}
