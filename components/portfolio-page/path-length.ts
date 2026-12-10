/** Length of an SVG path made of absolute M, L, Q, C and Z commands, the form Figma exports vectors in. */
export function pathLength(d: string): number {
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? []
  let i = 0
  let command = ""
  let [x, y, startX, startY, length] = [0, 0, 0, 0, 0]
  const point = () => [Number(tokens[i++]), Number(tokens[i++])]
  const segment = (controls: number[][]) => {
    const points = [[x, y], ...controls]
    let [px, py] = [x, y]
    for (let step = 1; step <= 32; step++) {
      const [qx, qy] = casteljau(points, step / 32)
      length += Math.hypot(qx - px, qy - py)
      ;[px, py] = [qx, qy]
    }
    ;[x, y] = controls[controls.length - 1]
  }

  while (i < tokens.length) {
    if (/[A-Za-z]/.test(tokens[i])) command = tokens[i++]
    if (command === "M") {
      ;[x, y] = point()
      ;[startX, startY] = [x, y]
      command = "L"
    } else if (command === "L") segment([point()])
    else if (command === "Q") segment([point(), point()])
    else if (command === "C") segment([point(), point(), point()])
    else if (command === "Z") {
      length += Math.hypot(startX - x, startY - y)
      ;[x, y] = [startX, startY]
      command = ""
    } else throw new Error(`pathLength: unsupported command "${command}"`)
  }
  return length
}

function casteljau(points: number[][], t: number): number[] {
  if (points.length === 1) return points[0]
  return casteljau(
    points.slice(1).map((p, k) => [points[k][0] + (p[0] - points[k][0]) * t, points[k][1] + (p[1] - points[k][1]) * t]),
    t,
  )
}
