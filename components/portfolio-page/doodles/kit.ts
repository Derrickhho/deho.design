import {
  apply,
  bounds,
  compose,
  type Matrix,
  type Point,
  rotate as rotation,
  scale as scaling,
  curve,
  smooth,
  transformPath,
  translate,
} from "./geometry"

/*
 * Annotation doodles for slides, drawn in code as brush strokes along centerlines, in slide pixels. Place a
 * named shape from the set, or generate an arrow, circle, underline or burst that fits what it points at.
 */

/**
 * How a doodle enters. A line draws along its centerline at an even pace, so longer lines take longer; a
 * circle draws in one gesture of fixed length; an arrow draws its shaft, then its head; a pop springs out
 * from its origin, stroke by stroke; a burst's strokes shoot out from its origin almost together and snap
 * into place.
 */
export type DoodleType = "line" | "circle" | "arrow" | "pop" | "burst"

export type Doodle = {
  type: DoodleType
  /** Centerlines in slide pixels, in drawing order (an arrow's shaft first) */
  strokes: string[]
  /** Where a pop springs and a burst shoots from */
  origin?: Point
  /** When the entrance starts, in seconds after the slide loads */
  delay?: number
}

type Rect = { x: number; y: number; w: number; h: number }

/**
 * The set, from the hand-drawn Figma doodles, each in its own coordinates (its vector's top-left at 0, 0).
 * Bursts note the point their strokes radiate from.
 */
const shapes = {
  squiggle: {
    type: "line",
    strokes: [
      "M0 25C0 25 14.18 0 17.85 0C21.52 0 34.41 22.96 37.58 22.96C40.76 22.96 59.7 0 64.56 0C69.42 0 75.07 17.47 78.44 17.59C81.81 17.72 106.21 0 110.67 0C115.13 0 131 19.26 131 19.26",
    ],
  },
  glasses: {
    type: "line",
    strokes: [
      "M0 30.77C0 30.77 10.61 14.52 28.32 11.48C46.33 8.38 71.44 18.44 69.41 36.65C68.32 46.45 63.1 53.04 53.27 52.99C43.48 52.94 37.17 46.28 35.22 36.65C31.06 16.03 57.4 0.18 78.37 0.14C99.38 0.1 126.33 16 122.1 36.65C120.12 46.31 114.02 53.28 104.2 52.99C94.57 52.71 87.9 46.15 86.14 36.65C82.39 16.38 107.36 -1.78 127.82 0.14C141.18 1.39 150.22 7.72 156 19.87",
    ],
  },
  heart: {
    type: "line",
    strokes: [
      "M41.73 32.68C37.11 30.17 20.49 -2.81 3.37 11.26C-13.75 25.33 39.59 73.66 46.68 73.66C52.35 73.66 98.87 10.16 74 1.23C49.13 -7.71 46.35 35.19 41.73 32.68",
    ],
  },
  swirl: {
    type: "line",
    strokes: [
      "M9.8 7.92C27.88 -4.21 75.52 -1.66 93.6 10.47C112.76 23.32 110.12 50.06 93.6 64.64C73.08 82.75 31.91 82.16 9.8 64.64C-3.67 53.96 -2.85 39.09 9.8 27.92C25.52 14.03 59.61 12.3 77.07 25.1C88.78 33.69 86.78 46.94 74.05 53.43C52.03 64.64 28.22 48.6 28.22 48.6",
    ],
  },
  loop: {
    type: "line",
    strokes: [
      "M0 20.45C5.77 23.94 18.83 31.69 22.97 32.84C30.48 34.93 41.72 33.28 46.05 31.47C50.31 29.7 52.82 25.38 55.16 20.06C57.38 15.01 54.3 8.16 51.37 4.26C48.68 0.69 42.7 0.04 35.44 0C32.83 -0.01 31.09 1.71 29.31 3.46C25.43 7.28 25.29 16.64 26.89 24.22C27.48 27.03 30.98 31.32 35.01 36.17C39.04 41.03 44.34 46.09 51.55 51.62C58.77 57.14 67.75 62.98 77 69",
    ],
  },
  circle: {
    type: "circle",
    strokes: [
      "M190.2 37.98C168.24 -3.06 122.48 -13.13 62.25 19.09C18.05 42.74 -14.98 94.97 6.97 136.01C31.65 182.14 92.87 175.94 137.76 140.2C178.79 107.54 188.37 77.69 173.82 33.56",
    ],
  },
  curl: {
    type: "arrow",
    strokes: [
      // From the tail, around the loop the way the pen moves, to the tip
      "M275.05 85.27C244.35 107.08 204.35 124.6 166.05 114.88C156.35 112.42 147.2 107.21 139.58 100.25C127.98 89.64 119.94 74.95 118.94 59.7C117.37 35.83 125.82 11.02 149.65 2.34C162.07 -2.18 174.89 -0.67 182.21 11.41C193.38 29.86 181.65 58.08 169.32 72.84C160.8 83.04 150.73 92.24 139.58 100.25C100.41 128.37 47.9 141.68 2.06 131.63",
      "M36.94 160.13C28.11 154.39 8.36 140.66 0 131.68C9.22 126.59 29.92 114.32 38.9 105.96",
    ],
  },
  rays: {
    type: "pop",
    origin: [105.9, 103.2],
    strokes: [
      "M68.61 0C73.53 11.11 83.8 26.78 85.45 47.94",
      "M0 9.55C15.67 18.55 50.53 42.23 64.63 65.03",
      "M51.98 84.05C41.92 81.51 20.12 75 13.41 69.24",
    ],
  },
  dashes: {
    type: "pop",
    origin: [8.8, 52.1],
    strokes: [
      "M27.6 47.49C28.15 47.42 28.69 47.35 32.06 46.32C35.43 45.29 41.61 43.31 45.82 42.08C50.04 40.85 52.1 40.45 54.24 40.03",
      "M16.66 38.72C16.63 38.72 16.61 38.72 20.84 32.33C25.08 25.94 33.57 13.17 42.32 0",
      "M4.98 29.62C4.98 29.39 4.98 25.82 4.83 19.68C4.38 15.13 3.38 11.39 2.02 8.01C1.33 6.45 0.68 5.21 0 3.94",
    ],
  },
  cross: {
    type: "pop",
    strokes: ["M53.07 69.66C35.09 50.62 -0.63 11.64 0.33 8.05", "M47.93 0C45.67 8.46 24.12 32.94 13.63 44.13L0 52"],
  },
  sparkle: {
    type: "pop",
    strokes: [
      "M28.6 0C28.6 0.05 28.55 4.8 28.26 13.07C27.94 22.38 25.1 26.63 22.86 30.31C20.75 33.78 17.08 35.49 10.8 37.85C4.33 40.28 -0.56 40.66 0.05 40.7C8.05 41.16 13.21 43.1 19.5 47.77C22.44 49.95 24.36 54.04 26.35 58.04C29.95 65.25 29.44 73.48 29.69 74.11C31.56 78.68 30.88 64.33 32.16 61.17C36.61 50.2 40.27 46.91 43.75 43.58C49.15 38.4 58.9 36.55 59.61 36.08C65.7 32.06 50.3 35.36 42.72 29.93C36.56 25.52 33.18 20.04 31.46 17.26C30.48 15.5 29.3 11.95 27.97 7.2C27.5 5.35 27.48 4.65 27.45 3.94",
    ],
  },
} satisfies Record<string, { type: DoodleType; strokes: string[]; origin?: Point }>

export type ShapeName = keyof typeof shapes

function center(paths: string[]): Point {
  const box = bounds(paths)
  return [box.x + box.w / 2, box.y + box.h / 2]
}

/**
 * A shape from the set. `x` and `y` place its top-left corner, and it turns clockwise around that corner, as
 * Figma does (Figma shows the same turn as a negative rotation). `scale` sizes the shape, not the brush.
 */
export function shape(
  name: ShapeName,
  {
    x,
    y,
    rotate = 0,
    scale = 1,
    flip = false,
    delay,
  }: { x: number; y: number; rotate?: number; scale?: number; flip?: boolean; delay?: number },
): Doodle {
  const art: { type: DoodleType; strokes: string[]; origin?: Point } = shapes[name]
  const box = bounds(art.strokes)
  let matrix: Matrix = flip ? compose(scaling(-1, 1), translate(2 * box.x + box.w, 0)) : [1, 0, 0, 1, 0, 0]
  matrix = compose(compose(compose(matrix, scaling(scale)), rotation(rotate)), translate(x, y))
  return {
    type: art.type,
    strokes: art.strokes.map((d) => transformPath(d, matrix)),
    origin: art.type === "pop" ? apply(matrix, art.origin ?? center(art.strokes)) : undefined,
    delay,
  }
}

/**
 * An arrow from one point to another. `bend` bows the shaft to its left as it travels (negative bows right),
 * as a fraction of its length.
 */
export function arrow({
  from,
  to,
  bend = 0.2,
  head = 34,
  delay,
}: {
  from: Point
  to: Point
  bend?: number
  head?: number
  delay?: number
}): Doodle {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const length = Math.hypot(dx, dy)
  const [nx, ny] = [dy / length, -dx / length]
  const lift = bend * length
  const c1: Point = [from[0] + dx * 0.25 + nx * lift, from[1] + dy * 0.25 + ny * lift]
  const c2: Point = [from[0] + dx * 0.7 + nx * lift * 0.8, from[1] + dy * 0.7 + ny * lift * 0.8]
  const shaft = curve([from, c1, c2, to])
  // The head opens back along the shaft's final direction, one side a little longer, as a hand draws it
  const back = Math.atan2(c2[1] - to[1], c2[0] - to[0])
  const barb = (turn: number, size: number): Point => [
    to[0] + Math.cos(back + turn) * size,
    to[1] + Math.sin(back + turn) * size,
  ]
  const [left, right] = [barb(0.55, head), barb(-0.5, head * 0.85)]
  return { type: "arrow", strokes: [shaft, smooth([left, to, right])], delay }
}

/**
 * A loose circle around a box. It starts at the top right, overshoots its start as a quick hand does, and
 * leans a little.
 */
export function circle({
  around,
  pad = 16,
  tilt = -6,
  delay,
}: {
  around: Rect
  pad?: number
  tilt?: number
  delay?: number
}): Doodle {
  const [cx, cy] = [around.x + around.w / 2, around.y + around.h / 2]
  const [rx, ry] = [around.w / 2 + pad, around.h / 2 + pad]
  const turn = (tilt * Math.PI) / 180
  const points: Point[] = []
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    const angle = -Math.PI / 4 - t * Math.PI * 2.08
    // Starts a little wide and finishes inside its start, so the ends cross
    const r = 1.04 - t * 0.12
    const [x, y] = [Math.cos(angle) * rx * r, Math.sin(angle) * ry * r]
    points.push([cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)])
  }
  return { type: "circle", strokes: [smooth(points)], delay }
}

/** A hand-drawn underline from `x` to `x + w`, wavering a few pixels around `y`. */
export function underline({ x, y, w, delay }: { x: number; y: number; w: number; delay?: number }): Doodle {
  const count = Math.max(2, Math.round(w / 60))
  const points = Array.from({ length: count + 1 }, (_, i): Point => [
    x + (w * i) / count,
    y + (i % 2 ? 2.5 : -1.5) + (i / count) * -3,
  ])
  return { type: "line", strokes: [smooth(points)], delay }
}

/**
 * Short strokes radiating out of a point, like emphasis marks. `angle` is the middle stroke's direction in
 * degrees, clockwise from pointing right; the rest fan out `spread` degrees apart. `length` is the outer
 * strokes' length; strokes grow toward the middle, which is half again as long.
 */
export function burst({
  at,
  angle = -90,
  count = 3,
  spread = 35,
  gap = 18,
  length = 42,
  delay,
}: {
  at: Point
  angle?: number
  count?: number
  spread?: number
  gap?: number
  length?: number
  delay?: number
}): Doodle {
  const strokes = Array.from({ length: count }, (_, i) => {
    const a = ((angle + (i - (count - 1) / 2) * spread) * Math.PI) / 180
    const along = (r: number): Point => [at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r]
    // A slight curve, so the marks read as flicks of a brush rather than rules
    const bow = (r: number, side: number): Point => {
      const [px, py] = along(r)
      return [px - Math.sin(a) * side, py + Math.cos(a) * side]
    }
    const middle = (count - 1) / 2
    const reach = length * (1 + 0.5 * (middle ? 1 - Math.abs(i - middle) / middle : 1))
    return smooth([along(gap), bow(gap + reach / 2, 2), along(gap + reach)])
  })
  return { type: "burst", strokes, origin: at, delay }
}
