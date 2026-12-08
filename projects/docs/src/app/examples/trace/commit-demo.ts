import { Component } from '@angular/core';
import { LucideChevronRight, LucideFilePen, LucideFilePlus, LucideGitCommitHorizontal } from '@lucide/angular';
import { CodeBlock, CodeBlockContent, CodeBlockLine, type CodeBlockLineVariant } from '@/components/ui/code-block/code-block';
import {
  Sheet,
  SheetBackdrop,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet/sheet';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';
import { PopupLazy } from '@/lib/popup';

interface DiffLine {
  readonly text: string;
  readonly variant: CodeBlockLineVariant;
  readonly hunk: boolean;
}

// A hunk header keeps its text and is muted; any other line drops its +, - or space and takes the matching variant.
function diffLines(diff: string): DiffLine[] {
  return diff.split('\n').map((line) => {
    if (line.startsWith('@@')) return { text: line, variant: 'default', hunk: true };
    const variant = line.startsWith('+') ? 'added' : line.startsWith('-') ? 'removed' : 'default';
    return { text: line.slice(1), variant, hunk: false };
  });
}

const files = [
  {
    path: 'app/login/page.tsx',
    added: false,
    additions: 2,
    deletions: 2,
    diff: `@@ -14,7 +14,7 @@ export default async function LoginPage({
   searchParams,
 }) {
   const { next } = await searchParams
-  const redirectTo =
-    next && next.startsWith("/") ? next : "/"
+  const redirectTo = safeRedirect(next)
+
   return <LoginForm redirectTo={redirectTo} />
 }`,
  },
  {
    path: 'lib/auth/redirect.ts',
    added: true,
    additions: 7,
    deletions: 0,
    diff: `@@ -0,0 +1,7 @@
+export function safeRedirect(next: string | undefined) {
+  if (!next || !next.startsWith("/") || next.startsWith("//")) {
+    return "/"
+  }
+
+  return next
+}`,
  },
];

@Component({
  selector: 'docs-trace-commit-demo',
  imports: [
    CodeBlock,
    CodeBlockContent,
    CodeBlockLine,
    LucideChevronRight,
    LucideFilePen,
    LucideFilePlus,
    LucideGitCommitHorizontal,
    PopupLazy,
    Sheet,
    SheetBackdrop,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceDescription,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div t0Trace class="max-w-sm">
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideGitCommitHorizontal /></span>
            <span t0TraceTitle>Committed a1b2c3: Fix the login redirect</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel>
          <div t0Trace>
            @for (file of files; track file.path) {
              <ng-container t0Sheet>
                <button t0SheetTrigger>
                  <span t0TraceLine>
                    <span t0TraceIcon>
                      @if (file.added) {
                        <svg lucideFilePlus />
                      } @else {
                        <svg lucideFilePen />
                      }
                    </span>
                    <span t0TraceTitle>{{ file.added ? 'Added' : 'Edited' }} {{ file.path }}</span>
                    <span t0TraceDescription class="font-mono">+{{ file.additions }} −{{ file.deletions }}</span>
                    <span t0TraceIcon><svg lucideChevronRight /></span>
                  </span>
                </button>
                <div t0SheetBackdrop></div>
                <div t0SheetContent>
                  <ng-container *t0PopupLazy>
                    <div t0SheetHeader>
                      <h2 t0SheetTitle class="font-mono">{{ file.path }}</h2>
                      <p t0SheetDescription>{{ file.additions }} additions, {{ file.deletions }} deletions</p>
                    </div>
                    <div t0CodeBlock class="mx-4 mb-4 w-auto">
                      <pre t0CodeBlockContent>@for (line of file.lines; track $index) {<span t0CodeBlockLine [variant]="line.variant" [class]="line.hunk ? 'text-muted-foreground' : ''">{{ line.text }}</span>}</pre>
                    </div>
                  </ng-container>
                </div>
              </ng-container>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class TraceCommitDemo {
  protected readonly files = files.map((file) => ({ ...file, lines: diffLines(file.diff) }));
}
