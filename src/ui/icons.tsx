// Toolbar icons drawn as inline SVG in the text colour, so they follow the light and dark palettes. Unicode has no
// dependable glyph for these: the bin is only an emoji, drawn differently on every system.

const iconProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

/** Mirror: a shape and its mirror image either side of a dashed axis. */
export function MirrorIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 3v18" strokeDasharray="2 3" />
      <path d="M9 7 3 17h6z" />
      <path d="M15 7l6 10h-6z" fill="currentColor" />
    </svg>
  );
}

/** Delete: a bin with a lid. */
export function BinIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 7h16" />
      <path d="M9 7V4h6v3" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}
