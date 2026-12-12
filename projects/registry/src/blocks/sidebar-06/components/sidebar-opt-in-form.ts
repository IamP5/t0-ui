import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import { SidebarInput } from '@/components/ui/sidebar/sidebar';

@Component({
  selector: 't0-sidebar-opt-in-form',
  imports: [Button, Card, CardContent, CardDescription, CardHeader, CardTitle, SidebarInput],
  host: { class: 'contents' },
  template: `
    <div t0Card class="gap-2 py-4 shadow-none">
      <div t0CardHeader class="px-4">
        <div t0CardTitle class="text-sm">Subscribe to our newsletter</div>
        <div t0CardDescription>Opt-in to receive updates and news about the sidebar.</div>
      </div>
      <div t0CardContent class="px-4">
        <form (submit)="$event.preventDefault()">
          <div class="grid gap-2.5">
            <input t0SidebarInput type="email" placeholder="Email" aria-label="Email" />
            <button
              t0Button
              type="submit"
              class="w-full bg-sidebar-primary text-sidebar-primary-foreground shadow-none"
              size="sm"
            >
              Subscribe
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class SidebarOptInForm {}
