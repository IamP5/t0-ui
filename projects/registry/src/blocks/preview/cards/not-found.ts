import { Component } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent } from '@/components/ui/card/card';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';
import { Kbd } from '@/components/ui/kbd/kbd';

@Component({
  selector: 't0-not-found',
  imports: [
    Button,
    Card,
    CardContent,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyTitle,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    Kbd,
    LucideSearch,
  ],
  template: `
    <div t0Card>
      <div t0CardContent>
        <div t0Empty class="h-72">
          <div t0EmptyHeader>
            <div t0EmptyTitle>404 - Not Found</div>
            <div t0EmptyDescription>
              The page you're looking for doesn't exist. Try searching for what you need below.
            </div>
          </div>
          <div t0EmptyContent>
            <div t0InputGroup class="w-3/4">
              <input t0InputGroupInput aria-label="Search pages" placeholder="Try searching for pages..." />
              <div t0InputGroupAddon>
                <svg lucideSearch />
              </div>
              <div t0InputGroupAddon align="inline-end">
                <kbd t0Kbd>/</kbd>
              </div>
            </div>
            <button t0Button variant="link">Go to homepage</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class NotFound {}
