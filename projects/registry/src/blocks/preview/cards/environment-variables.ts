import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';

@Component({
  selector: 't0-environment-variables',
  imports: [Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Environment Variables</div>
        <div t0CardDescription>Production · 8 variables</div>
      </div>
      <div t0CardContent class="flex flex-col gap-2">
        @for (env of variables; track env.key) {
          <div class="flex items-center gap-2 rounded-md px-2.5 py-2 font-mono text-xs ring ring-border">
            <span class="font-medium">{{ env.key }}</span>
            <span class="ml-auto text-muted-foreground">{{ env.masked ? '••••••••' : 'https://api.example.com' }}</span>
          </div>
        }
      </div>
      <div t0CardFooter>
        <button t0Button variant="outline">Edit</button>
        <button t0Button class="ml-auto" data-agent-confirm="Deploys the 8 environment variables to Production">
          Deploy
        </button>
      </div>
    </div>
  `,
})
export class EnvironmentVariables {
  protected readonly variables = [
    { key: 'DATABASE_URL', masked: true },
    { key: 'NEXT_PUBLIC_API', masked: false },
    { key: 'STRIPE_SECRET', masked: true },
  ];
}
