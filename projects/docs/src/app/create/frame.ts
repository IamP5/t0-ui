// Upstream draws the preview in an iframe, so a block there measures its breakpoints against the
// frame. This page draws the block inline, where they are measured against the window, which is
// wider than the preview by the settings panel and three gaps: 264px from `md`. So from 768px to
// 1031px the window is `md` and the preview is not, and upstream draws the block's narrow layout.
// These rules undo the `md:` classes of the default block and of the fields in it for those
// widths. They are not layered, so they win over a utility whatever its selector.
//
// Upstream's stylesheet also puts the block's `md:` gap after its `3xl:` gap, so the gap stays
// 40px in a frame of 1600px or more. The block here is 48px from a 1600px window.
export const FRAME_STYLES = `
@media (width < 1032px) {
  [data-slot='theme-preview'] {
    [data-slot='capture-target'] {
      --gap: calc(var(--spacing) * 4);
      width: 2400px;
    }
    :is([data-slot='input'], [data-slot='textarea']).md\\:text-sm {
      font-size: var(--text-base);
      line-height: var(--tw-leading, var(--text-base--line-height));
    }
    .md\\:grid-cols-2 {
      grid-template-columns: repeat(1, minmax(0, 1fr));
    }
    .hidden.md\\:block {
      display: none;
    }
    .md\\:\\[--cell-size\\:--spacing\\(10\\)\\] {
      --cell-size: calc(var(--spacing) * 8);
    }
  }
}
@media (width >= 100rem) {
  [data-slot='theme-preview'] [data-slot='capture-target'] {
    --gap: calc(var(--spacing) * 10);
  }
}
`;
