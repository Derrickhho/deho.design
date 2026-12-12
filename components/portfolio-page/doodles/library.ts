import { bounds, compose, scale, transformPath, translate } from "./geometry"
import { arrow, type Doodle, shape, shapeNames, underline } from "./kit"

/** Every doodle in the kit, in its own coordinates: the named shapes, then one of each generated mark. */
const entries: { name: string; doodle: Doodle }[] = [
  ...shapeNames.map((name) => ({ name, doodle: shape(name, { x: 0, y: 0 }) })),
  { name: "arrow", doodle: arrow({ from: [0, 110], to: [170, 0] }) },
  { name: "underline", doodle: underline({ x: 0, y: 0, w: 170 }) },
]

/** Scales a doodle to fit a `size` square, up to `max` times its size, centered in it. */
function fit(doodle: Doodle, size: number, max: number): Doodle {
  const b = bounds(doodle.lines)
  const s = Math.min(size / Math.max(b.w, 1), size / Math.max(b.h, 1), max)
  const matrix = compose(
    compose(translate(-(b.x + b.w / 2), -(b.y + b.h / 2)), scale(s)),
    translate(size / 2, size / 2),
  )
  return { ...doodle, lines: doodle.lines.map((d) => transformPath(d, matrix)) }
}

/** The whole kit, each doodle fitted to a `size` square of slide pixels and drawing in after the one before it. */
export function doodleLibrary({ size = 130, stagger = 0.14 } = {}) {
  return entries.map(({ name, doodle }, i) => ({
    name,
    doodle: { ...fit(doodle, size, 1.6), delay: 0.2 + i * stagger },
  }))
}
