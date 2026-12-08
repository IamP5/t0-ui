import type { HighlightLine } from '@/lib/highlighter';
import type { HighlightedCode } from '../../docs/content/types';

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * A file's text in the shape the docs' code lines draw, as scripts/gen-docs.ts writes it at build time:
 * one string of HTML per line, each token a span that carries the color of both themes. With no
 * tokens the lines are the escaped text.
 */
export function highlightedCode(text: string, lines: readonly HighlightLine[] | null): HighlightedCode {
  const code = text.replace(/\r\n/g, '\n').replace(/\n+$/, '');
  const html = lines
    ? lines.slice(0, code.split('\n').length).map((line) =>
        line
          .map(({ content, style }) => {
            const css = Object.entries(style ?? {})
              .map(([property, value]) => `${property}:${value}`)
              .join(';');
            return css && content.trim() ? `<span style="${escapeHtml(css)}">${escapeHtml(content)}</span>` : escapeHtml(content);
          })
          .join(''),
      )
    : code.split('\n').map(escapeHtml);
  return { lang: 'ts', text: code, lines: html };
}
