import type { DoodleArt } from "../../../components/portfolio-page/overview-slides"

/**
 * Every doodle in `public/portfolio/overview`, by file name: its size in slide pixels and how it enters.
 * Line, circle and arrow doodles also need the centerline of their Figma vector, moved into the doodle's
 * viewBox (by the vector's offset from the doodle's render bounds).
 */
export const doodles = {
  circle: {
    w: 193.2,
    h: 174.5,
    type: "circle",
    strokes: [
      "M193.51 41.59C171.56 0.55 125.79 -9.52 65.57 22.7C21.37 46.35 -11.67 98.57 10.29 139.62C34.97 185.74 96.18 179.55 141.08 143.81C182.11 111.14 191.69 81.3 177.14 37.17",
    ],
  },
  cross: { w: 58.4, h: 72.5 },
  curl: { w: 280.3, h: 166.6 },
  dashes: { w: 58.5, h: 53.1, type: "pop" },
  glasses: { w: 161.4, h: 59.9 },
  heart: { w: 88.9, h: 81.4 },
  loop: { w: 78.3, h: 74.6 },
  rays: { w: 91.1, h: 89.1, type: "pop" },
  sparkle: { w: 68.2, h: 77.7 },
  squiggle: {
    w: 136.4,
    h: 29.9,
    type: "line",
    strokes: [
      "M3.12 28.28C3.12 28.28 17.3 3.28 20.97 3.28C24.64 3.28 37.53 26.24 40.7 26.24C43.87 26.24 62.82 3.28 67.68 3.28C72.53 3.28 78.19 20.75 81.56 20.87C84.93 21 109.33 3.28 113.79 3.28C118.25 3.28 134.12 22.54 134.12 22.54",
    ],
  },
  swirl: { w: 113.6, h: 85 },
} satisfies Record<string, DoodleArt>

export type DoodleName = keyof typeof doodles
