import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';

@Component({
  selector: 'docs-card-edge-to-edge-demo',
  imports: [Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle],
  template: `
    <div t0Card class="mx-auto w-full max-w-sm">
      <div t0CardHeader>
        <div t0CardTitle>Terms of Service</div>
        <div t0CardDescription>Review the terms before accepting the agreement.</div>
      </div>
      <div t0CardContent class="-mb-(--card-spacing)">
        <div
          class="-mx-(--card-spacing) max-h-48 space-y-4 overflow-y-scroll border-t bg-muted/50 px-(--card-spacing) py-4 text-sm leading-relaxed"
        >
          <p>
            These terms govern your use of the workspace, including access to shared documents, project files, and
            collaboration tools.
          </p>
          <p>
            You are responsible for the content you upload and for ensuring that your team has the appropriate
            permissions to view or edit it.
          </p>
          <p>
            We may update features or limits as the service evolves. When those changes materially affect your
            workflow, we will notify your workspace administrators.
          </p>
          <p>
            By continuing, you agree to keep your account credentials secure and to follow your organization's
            acceptable use policies.
          </p>
        </div>
      </div>
      <div t0CardFooter class="justify-end gap-2">
        <button t0Button variant="outline">Decline</button>
        <button t0Button>Accept</button>
      </div>
    </div>
  `,
})
export class CardEdgeToEdgeDemo {}
