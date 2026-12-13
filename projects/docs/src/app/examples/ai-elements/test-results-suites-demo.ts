import { Component, input } from '@angular/core';
import { LucideCheck, LucideCircleDashed, LucideFileCode, LucideFlaskConical, LucideX } from '@lucide/angular';
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block/code-block';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';

type Test = {
  name: string;
  status: 'passed' | 'failed' | 'skipped';
  error?: string;
};

const suites: { name: string; tests: Test[] }[] = [
  {
    name: 'auth.test.ts',
    tests: [
      { name: 'logs in with valid credentials', status: 'passed' },
      { name: 'rejects an invalid password', status: 'passed' },
      { name: 'refreshes an expired token', status: 'passed' },
    ],
  },
  {
    name: 'user-api.test.ts',
    tests: [
      { name: 'creates a user', status: 'passed' },
      {
        name: 'updates a user profile',
        status: 'failed',
        error: `Expected status 200, received 500

  at Object.<anonymous> (src/user-api.test.ts:45:12)`,
      },
      { name: 'deletes a user', status: 'skipped' },
    ],
  },
  {
    name: 'db.test.ts',
    tests: [
      { name: 'connects to the database', status: 'passed' },
      {
        name: 'times out a slow query',
        status: 'failed',
        error: `Exceeded timeout of 5000 ms for a test.

  at Object.<anonymous> (src/db.test.ts:22:3)`,
      },
    ],
  },
];

function countTests(tests: Test[]) {
  return {
    total: tests.length,
    failed: tests.filter((test) => test.status === 'failed').length,
    skipped: tests.filter((test) => test.status === 'skipped').length,
  };
}

function formatCounts({ total, failed, skipped }: ReturnType<typeof countTests>): string {
  return [total + ' tests', failed > 0 && failed + ' failed', skipped > 0 && skipped + ' skipped']
    .filter(Boolean)
    .join(', ');
}

@Component({
  selector: 'docs-test-row',
  imports: [
    CodeBlock,
    CodeBlockContent,
    LucideCheck,
    LucideCircleDashed,
    LucideX,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  host: { class: 'contents' },
  template: `
    @if (test().status === 'failed') {
      <div t0TraceCollapsible>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine status="error">
            <span t0TraceIcon><svg lucideX /></span>
            <span t0TraceTitle>{{ test().name }}</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel>
          <div t0CodeBlock size="sm">
            <pre t0CodeBlockContent wrap class="max-h-64" [code]="test().error"></pre>
          </div>
        </div>
      </div>
    } @else {
      <span t0TraceLine>
        <span t0TraceIcon>
          @if (test().status === 'skipped') {
            <svg lucideCircleDashed />
          } @else {
            <svg lucideCheck />
          }
        </span>
        <span t0TraceTitle>{{ test().status === 'skipped' ? 'Skipped ' + test().name : test().name }}</span>
      </span>
    }
  `,
})
class TestRow {
  readonly test = input.required<Test>();
}

@Component({
  selector: 'docs-ai-elements-test-results-suites-demo',
  imports: [
    LucideFileCode,
    LucideFlaskConical,
    TestRow,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div t0Trace class="max-w-sm">
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine [status]="summary.failed > 0 ? 'error' : undefined">
            <span t0TraceIcon><svg lucideFlaskConical /></span>
            <span t0TraceTitle>Ran {{ format(summary) }}</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel keepMounted>
          <div t0Trace>
            @for (suite of suites; track suite.name) {
              @let counts = count(suite.tests);
              <div t0TraceCollapsible [defaultOpen]="counts.failed > 0">
                <button t0TraceCollapsibleTrigger>
                  <span t0TraceLine [status]="counts.failed > 0 ? 'error' : undefined">
                    <span t0TraceIcon><svg lucideFileCode /></span>
                    <span t0TraceTitle>{{ suite.name }}, {{ format(counts) }}</span>
                  </span>
                </button>
                <div t0TraceCollapsiblePanel keepMounted>
                  <div t0Trace>
                    @for (test of suite.tests; track test.name) {
                      <docs-test-row [test]="test" />
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AiElementsTestResultsSuitesDemo {
  protected readonly suites = suites;
  protected readonly summary = countTests(suites.flatMap((suite) => suite.tests));
  protected readonly count = countTests;
  protected readonly format = formatCounts;
}
