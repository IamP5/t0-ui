import { Component, computed, effect, signal } from '@angular/core';
import { LucideRotateCcw } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
  type CodeBlockLineVariant,
} from '@/components/ui/code-block/code-block';
import { HIGHLIGHT_TOKEN_CLASS } from '@/lib/highlighter';
import { highlightedCode } from '@/lib/use-highlighted-code';

const blocks: {
  title?: string;
  language: string;
  code: string;
  lineNumbers?: boolean;
  highlight?: number[];
  diff?: boolean;
}[] = [
  {
    title: 'hooks/use-debounce.ts',
    language: 'ts',
    lineNumbers: true,
    code: `export function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = React.useState(value)

  React.useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timeout)
  }, [value, delay])

  return debounced
}`,
  },
  {
    language: 'bash',
    code: 'pnpm dlx shadcn@latest add code-block',
  },
  {
    title: 'components/search.tsx',
    language: 'tsx',
    lineNumbers: true,
    diff: true,
    code: ` export function Search() {
   const [query, setQuery] = React.useState("")
-  const results = useSearch(query)
+  const debounced = useDebounce(query, 300)
+  const results = useSearch(debounced)

   return <SearchResults results={results} />
 }`,
  },
  {
    title: 'app/api/chat/route.ts',
    language: 'ts',
    lineNumbers: true,
    highlight: [5, 6, 7, 8],
    code: `import { streamText } from "ai"

export async function POST(request: Request) {
  const { messages } = await request.json()

  const result = streamText({
    model: "anthropic/claude-sonnet-4.5",
    messages,
  })

  return result.toUIMessageStreamResponse()
}`,
  },
  {
    title: '.env.local',
    language: 'bash',
    code: 'AI_GATEWAY_API_KEY=your-api-key',
  },
];

// Where each block starts in the stream.
const offsets = blocks.map((_, index) => blocks.slice(0, index).reduce((total, block) => total + block.code.length, 0));
const total = blocks.reduce((sum, block) => sum + block.code.length, 0);

@Component({
  selector: 'docs-code-block-streaming-demo',
  imports: [
    Button,
    CodeBlock,
    CodeBlockActions,
    CodeBlockContent,
    CodeBlockCopyButton,
    CodeBlockHeader,
    CodeBlockLine,
    CodeBlockTitle,
    LucideRotateCcw,
  ],
  template: `
    <div class="flex w-full max-w-md flex-col gap-4">
      @for (block of streams; track block.code) {
        @if (length() > block.offset) {
          <div t0CodeBlock>
            @if (block.title) {
              <div t0CodeBlockHeader>
                <div t0CodeBlockTitle>{{ block.title }}</div>
                <div t0CodeBlockActions>
                  <button
                    t0CodeBlockCopyButton
                    [aria-label]="'Copy ' + block.title"
                    [value]="block.source()"
                    [disabled]="block.partial()"
                  ></button>
                </div>
              </div>
            }
            <pre t0CodeBlockContent [lineNumbers]="block.lineNumbers ?? false">@for (line of block.lines(); track $index) {<span t0CodeBlockLine [variant]="block.variant($index)">@for (token of line; track $index) {<span [class]="tokenClass" [style]="token.style">{{ token.content }}</span>}</span>}</pre>
          </div>
        }
      }
      <button t0Button variant="outline" size="sm" class="self-start" [disabled]="length() < total" (action)="length.set(0)">
        <svg lucideRotateCcw />
        Replay
      </button>
    </div>
  `,
})
export class CodeBlockStreamingDemo {
  protected readonly tokenClass = HIGHLIGHT_TOKEN_CLASS;
  protected readonly total = total;
  protected readonly length = signal(total);

  protected readonly streams = blocks.map((block, index) => {
    const code = computed(() => block.code.slice(0, Math.max(0, this.length() - offsets[index])));
    const rows = computed(() => code().split('\n'));
    // A diff row starts with +, - or a space. The marker is not part of the code.
    const source = computed(() => (block.diff ? rows().map((row) => row.slice(1)).join('\n') : code()));
    const variant = (line: number): CodeBlockLineVariant => {
      if (block.diff) {
        const row = rows()[line];
        return row?.startsWith('+') ? 'added' : row?.startsWith('-') ? 'removed' : 'default';
      }
      return block.highlight?.includes(line) ? 'highlighted' : 'default';
    };
    return {
      ...block,
      offset: offsets[index],
      source,
      partial: computed(() => code().length < block.code.length),
      lines: highlightedCode(source, () => block.language),
      variant,
    };
  });

  constructor() {
    effect((onCleanup) => {
      const length = this.length();
      if (length >= total) {
        return;
      }
      const timeout = setTimeout(() => this.length.set(length + 3), 16);
      onCleanup(() => clearTimeout(timeout));
    });
  }
}
