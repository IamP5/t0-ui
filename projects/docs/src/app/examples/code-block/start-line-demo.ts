import { Component } from '@angular/core';
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from '@/components/ui/code-block/code-block';
import { HIGHLIGHT_TOKEN_CLASS } from '@/lib/highlighter';
import { highlightedCode } from '@/lib/use-highlighted-code';

const code = `  if (!session) {
    redirect("/login")
  }

  const projects = await db.project.findMany({
    where: { ownerId: session.user.id },
    orderBy: { updatedAt: "desc" },
  })

  return <ProjectList projects={projects} />
}`;

@Component({
  selector: 'docs-code-block-start-line-demo',
  imports: [CodeBlock, CodeBlockContent, CodeBlockHeader, CodeBlockLine, CodeBlockTitle],
  template: `
    <div class="w-full max-w-md">
      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle>app/dashboard/page.tsx</div>
        </div>
        <pre t0CodeBlockContent lineNumbers [startLine]="995">@for (line of lines(); track $index) {<span t0CodeBlockLine>@for (token of line; track $index) {<span [class]="tokenClass" [style]="token.style">{{ token.content }}</span>}</span>}</pre>
      </div>
    </div>
  `,
})
export class CodeBlockStartLineDemo {
  protected readonly tokenClass = HIGHLIGHT_TOKEN_CLASS;
  protected readonly lines = highlightedCode(
    () => code,
    () => 'tsx',
  );
}
