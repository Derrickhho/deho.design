import { bounds, compose, scale, transformPath, translate } from "./geometry"
import { arrow, type Doodle, shape, shapeNames, underline } from "./kit"

type Rect = { x: number; y: number; w: number; h: number }

/** Every doodle in the kit, in its own coordinates: the named shapes, then one of each generated mark. */
const entries: { name: string; doodle: Doodle }[] = [
  ...shapeNames.map((name) => ({ name, doodle: shape(name, { x: 0, y: 0 }) })),
  { name: "arrow", doodle: arrow({ from: [0, 110], to: [170, 0] }) },
  { name: "underline", doodle: underline({ x: 0, y: 0, w: 170 }) },
]

/** Scales a doodle to fit `box`, up to `max` times its size, against the box's left edge and centered down it. */
function fit(doodle: Doodle, box: Rect, max: number): Doodle {
  const b = bounds(doodle.lines)
  const s = Math.min(box.w / Math.max(b.w, 1), box.h / Math.max(b.h, 1), max)
  const matrix = compose(
    compose(translate(-(b.x + b.w / 2), -(b.y + b.h / 2)), scale(s)),
    translate(box.x + (b.w * s) / 2, box.y + box.h / 2),
  )
  return { ...doodle, lines: doodle.lines.map((d) => transformPath(d, matrix)) }
}

/**
 * The whole kit laid out in a grid over `area`, in slide pixels, each doodle drawing in after the one before it,
 * with a caption under each. Doodles and captions sit against their column's left edge.
 */
export function doodleLibrary(area: Rect, { columns = 5, size = 130, stagger = 0.14 } = {}) {
  const rows = Math.ceil(entries.length / columns)
  const [w, h] = [area.w / columns, area.h / rows]
  const captionGap = 28
  return entries.map(({ name, doodle }, i) => {
    const [left, cy] = [area.x + (i % columns) * w, area.y + Math.floor(i / columns) * h + h / 2 - captionGap / 2]
    const box = { x: left, y: cy - size / 2, w: size, h: size }
    return {
      doodle: { ...fit(doodle, box, 1.6), delay: 0.2 + i * stagger },
      caption: { text: name, x: left, y: box.y + size + captionGap },
    }
  })
}
