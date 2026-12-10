/*
 * Path helpers for doodles. Paths use absolute M, L, Q, C and Z commands, the form Figma exports vectors in,
 * so moving, turning or scaling a path is exact: transform its points.
 */

export type Point = [number, number]
/** An affine transform [a, b, c, d, e, f], as in SVG's matrix(): x' = a·x + c·y + e, y' = b·x + d·y + f */
export type Matrix = [number, number, number, number, number, number]

type Segment = { command: "M" | "L" | "Q" | "C" | "Z"; points: Point[] }

const ARITY = { M: 1, L: 1, Q: 2, C: 3, Z: 0 } as const

function parse(d: string): Segment[] {
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? []
  const segments: Segment[] = []
  let i = 0
  let command: Segment["command"] | undefined
  while (i < tokens.length) {
    if (/[A-Za-z]/.test(tokens[i])) {
      const letter = tokens[i++]
      if (!(letter in ARITY)) throw new Error(`Doodle paths support M, L, Q, C and Z only, not "${letter}"`)
      command = letter as Segment["command"]
    }
    if (!command) throw new Error("Doodle paths must start with a command")
    const points: Point[] = []
    for (let k = 0; k < ARITY[command]; k++) points.push([Number(tokens[i++]), Number(tokens[i++])])
    segments.push({ command, points })
    if (command === "M") command = "L"
    else if (command === "Z") command = undefined
  }
  return segments
}

const round = (n: number) => String(Math.round(n * 100) / 100)

function serialize(segments: Segment[]): string {
  return segments.map(({ command, points }) => command + points.map((p) => p.map(round).join(" ")).join(" ")).join("")
}

export function apply([a, b, c, d, e, f]: Matrix, [x, y]: Point): Point {
  return [a * x + c * y + e, b * x + d * y + f]
}

/** `first`, then `second` */
export function compose(first: Matrix, second: Matrix): Matrix {
  const [a, b, c, d, e, f] = first
  const [a2, b2, c2, d2, e2, f2] = second
  return [a2 * a + c2 * b, b2 * a + d2 * b, a2 * c + c2 * d, b2 * c + d2 * d, a2 * e + c2 * f + e2, b2 * e + d2 * f + f2]
}

export const translate = (x: number, y: number): Matrix => [1, 0, 0, 1, x, y]
export const scale = (x: number, y = x): Matrix => [x, 0, 0, y, 0, 0]
/** Clockwise on screen, in degrees */
export function rotate(degrees: number): Matrix {
  const r = (degrees * Math.PI) / 180
  return [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]
}

export function transformPath(d: string, matrix: Matrix): string {
  return serialize(parse(d).map(({ command, points }) => ({ command, points: points.map((p) => apply(matrix, p)) })))
}

function casteljau(points: Point[], t: number): Point {
  if (points.length === 1) return points[0]
  return casteljau(
    points.slice(1).map((p, k): Point => [points[k][0] + (p[0] - points[k][0]) * t, points[k][1] + (p[1] - points[k][1]) * t]),
    t,
  )
}

/** Each drawn segment of a path, as a path of its own */
export function splitPath(d: string): string[] {
  const pieces: string[] = []
  let current: Point = [0, 0]
  let start: Point = [0, 0]
  for (const { command, points } of parse(d)) {
    if (command === "M") {
      current = start = points[0]
      continue
    }
    const segment: Segment = command === "Z" ? { command: "L", points: [start] } : { command, points }
    pieces.push(serialize([{ command: "M", points: [current] }, segment]))
    current = segment.points[segment.points.length - 1]
  }
  return pieces
}

export function pathLength(d: string): number {
  let length = 0
  let current: Point = [0, 0]
  let start: Point = [0, 0]
  for (const { command, points } of parse(d)) {
    if (command === "M") {
      current = start = points[0]
      continue
    }
    const curve = command === "Z" ? [current, start] : [current, ...points]
    let previous = current
    const steps = curve.length === 2 ? 1 : 32
    for (let step = 1; step <= steps; step++) {
      const next = casteljau(curve, step / steps)
      length += Math.hypot(next[0] - previous[0], next[1] - previous[1])
      previous = next
    }
    current = curve[curve.length - 1]
  }
  return length
}

/** Corners of a box holding the path, from its points and control points */
export function bounds(paths: string[]): { x: number; y: number; w: number; h: number } {
  const points = paths.flatMap((d) => parse(d).flatMap((s) => s.points))
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}

/** A cubic curve from its start, control points and end */
export function curve([start, c1, c2, end]: Point[]): string {
  return serialize([
    { command: "M", points: [start] },
    { command: "C", points: [c1, c2, end] },
  ])
}

/** A smooth curve through the points (Catmull–Rom), the way a hand passes through them. */
export function smooth(points: Point[]): string {
  const segments: Segment[] = [{ command: "M", points: [points[0]] }]
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]]
    segments.push({
      command: "C",
      points: [
        [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6],
        [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6],
        p2,
      ],
    })
  }
  return serialize(segments)
}
