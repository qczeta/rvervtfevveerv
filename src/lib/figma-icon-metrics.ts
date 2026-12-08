const LUCIDE_VIEWBOX_SIZE = 24

/**
 * Convert a Figma stroke measured in rendered pixels to Lucide/Tabler SVG
 * user units. Their icons use a 24×24 viewBox, so copying the Figma value
 * directly makes the visible stroke too light when the icon renders smaller.
 */
export function figmaIconStrokeWidth(
  figmaStrokeWidth: number,
  renderedSize: number,
  viewBoxSize = LUCIDE_VIEWBOX_SIZE,
) {
  if (renderedSize <= 0) {
    throw new RangeError("renderedSize must be greater than zero")
  }

  return (figmaStrokeWidth * viewBoxSize) / renderedSize
}
