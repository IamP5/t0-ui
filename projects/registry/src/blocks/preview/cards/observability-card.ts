import { Component } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';

@Component({
  selector: 't0-observability-card',
  imports: [Badge, Button, Card, CardDescription, CardFooter, CardHeader, CardTitle, LucidePlus],
  template: `
    <div t0Card class="relative w-full max-w-md overflow-hidden pt-0">
      <div class="absolute inset-0 z-30 aspect-video bg-primary opacity-50 mix-blend-color"></div>
      <img
        src="https://images.unsplash.com/photo-1604076850742-4c7221f3101b?q=80&w=1887&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
        alt="Photo by mymind on Unsplash"
        title="Photo by mymind on Unsplash"
        class="relative z-20 aspect-video w-full object-cover brightness-60 grayscale"
      />
      <div t0CardHeader>
        <div t0CardTitle>Observability Plus is replacing Monitoring</div>
        <div t0CardDescription>
          Switch to the improved way to explore your data, with natural language. Monitoring will no longer be
          available on the Pro plan in November, 2025
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button>Create Query <svg lucidePlus data-icon="inline-end" /></button>
        <span t0Badge variant="secondary" class="ml-auto">Warning</span>
      </div>
    </div>
  `,
})
export class ObservabilityCard {}
