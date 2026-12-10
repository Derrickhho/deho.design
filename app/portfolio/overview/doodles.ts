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
  curl: {
    w: 280.3,
    h: 166.6,
    type: "arrow",
    strokes: [
      // From the tail, around the loop the way the pen moves, to the tip
      "M278.23 88.7C247.52 110.51 207.52 128.03 169.23 118.32C159.53 115.86 150.38 110.65 142.76 103.68C131.15 93.07 123.11 78.38 122.11 63.13C120.55 39.26 129 14.45 152.82 5.77C165.24 1.25 178.07 2.76 185.38 14.84C196.55 33.3 184.83 61.51 172.5 76.27C163.97 86.47 153.91 95.68 142.76 103.68C103.59 131.8 51.07 145.11 5.23 135.06",
      "M40.12 163.56C31.28 157.82 11.53 144.09 3.17 135.11C12.4 130.02 33.09 117.75 42.07 109.39",
    ],
  },
  dashes: { w: 58.5, h: 53.1, type: "pop" },
  glasses: {
    w: 161.4,
    h: 59.9,
    type: "line",
    strokes: [
      "M2.85 34.08C2.85 34.08 13.46 17.84 31.17 14.79C49.18 11.69 74.29 21.75 72.27 39.96C71.17 49.76 65.95 56.35 56.12 56.3C46.33 56.26 40.02 49.59 38.07 39.96C33.91 19.35 60.25 3.49 81.22 3.45C102.23 3.41 129.18 19.32 124.95 39.96C122.97 49.62 116.87 56.59 107.05 56.3C97.42 56.02 90.75 49.46 89 39.96C85.24 19.69 110.21 1.53 130.67 3.45C144.03 4.71 153.07 11.03 158.85 23.18",
    ],
  },
  heart: {
    w: 88.9,
    h: 81.4,
    type: "line",
    strokes: [
      // The file holds the heart unrotated (its placement turns it), so this is the vector before its rotation
      "M45.54 36.53C40.93 34.02 24.3 1.04 7.18 15.11C-9.93 29.18 43.4 77.51 50.49 77.51C56.17 77.51 102.68 14.01 77.81 5.08C52.94 -3.85 50.16 39.04 45.54 36.53",
    ],
  },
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
