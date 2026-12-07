import { Component } from '@angular/core';
import { LucideCloudUpload } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty/empty';

@Component({
  selector: 't0-file-upload',
  imports: [
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    LucideCloudUpload,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>File Upload</div>
        <div t0CardDescription>Drag and drop or browse</div>
      </div>
      <div t0CardContent>
        <div t0Empty class="border">
          <div t0EmptyHeader>
            <div t0EmptyMedia variant="icon">
              <svg lucideCloudUpload />
            </div>
            <div t0EmptyTitle>Upload files</div>
            <div t0EmptyDescription>PNG, JPG, PDF up to 10MB</div>
          </div>
          <div t0EmptyContent>
            <button t0Button>Browse Files</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class FileUpload {}
