import { useId } from "react"
import { BRUSH_WIDTH, BrushFilter } from "../doodles/doodle-layer"
import { type Point, smooth } from "../doodles/geometry"

/**
 * Watershed's globe as doodle strokes, in units where the brush is its usual width: the rim (ending in the hook on
 * the right), the middle, left and right meridians, then the wave that runs into the hook.
 */
const strokes: Point[][] = [
  [[89.9, 43.1], [81, 20.7], [72.6, 12.6], [59.5, 5.5], [31, 5.6], [15.8, 15], [7.6, 24.6], [3.3, 40.6], [5.3, 61.3], [13, 73.1], [26.1, 81.4], [44, 85.5], [66.4, 81.4], [80.1, 67.5], [85.1, 53.3]],
  [[42.8, 5.4], [43.6, 26], [44.8, 45], [44.3, 66], [43.9, 85.1]],
  [[38.2, 5.6], [29.4, 19.5], [25.8, 31], [24.9, 45], [26.4, 63], [34.1, 82.7]],
  [[52.4, 5.6], [54.1, 11.2], [61.3, 22.7], [64.6, 35.1], [65.3, 44.8], [65.1, 53.7], [62.5, 66.1], [56.2, 77.3], [54.4, 83.6]],
  [[6.7, 31.3], [22.5, 28.8], [33, 29.8], [41.5, 34.5], [47, 42], [57.8, 50], [66, 53], [76, 53], [85, 52.4]],
]

export function WatershedLogo() {
  const id = useId().replace(/:/g, "")
  return (
    <svg viewBox="-4 -4 100 100" role="img" aria-label="Watershed">
      <BrushFilter id={`${id}-brush`} region={{ x: -10, y: -10, width: 112, height: 112 }} />
      <g
        filter={`url(#${id}-brush)`}
        fill="none"
        stroke="#005EFF"
        strokeWidth={BRUSH_WIDTH}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {strokes.map((points, i) => (
          <path key={i} d={smooth(points)} />
        ))}
      </g>
    </svg>
  )
}
