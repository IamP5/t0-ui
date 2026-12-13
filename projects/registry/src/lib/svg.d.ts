// The text of an SVG file, as `import icon from '….svg' with { loader: 'text' }` gives it to
// lib/icon.ts. Angular's builder reads the file as text for that import, and this types it.
declare module '*.svg' {
  const text: string;
  export default text;
}
