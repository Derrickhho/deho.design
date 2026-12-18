"use client"

import { ChevronDown, ChevronLeft, Eye, Pencil, Play, RotateCw, Square, X } from "lucide-react"
import { type PointerEvent, type SyntheticEvent, useEffect, useMemo, useRef, useState } from "react"
import { Button, Chip, Dialog, Field, FormSection, Icon, IconButton, Pill, SegmentedControl, Select, Tabs, TextInput, Well, theme } from "../design-systems/watershed/components"
import { MacPointingHand } from "../stageshow/kit/cursors"
import { bezier } from "../stageshow/kit/ease"
import { clamp, easeInOutCubic } from "../stageshow/kit/util"
import styles from "./watershed-graph.module.css"

/*
 * Watershed's production graph, at the Figma frame's own 1280 × 880, scaled to fit whatever box it's given.
 * It opens on the material's overview page. Its Production graph tab shows the graph, and Edit opens the edit view.
 * Clicking a node focuses the graph on it: its inputs above, what it feeds below, and its details in a panel.
 */

const FRAME = { w: 1280, h: 880 }
/** The graph viewport: the frame less the nav, header, and toolbar. Its height is measured once it's on screen. */
const VIEWPORT = { w: 1226, h: 724 }
const PANEL_W = 360
const NODE = { w: 200, h: 123, gap: 16, row: 210 }
/** Room around the nodes for the widest edge stroke */
const EDGE_PAD = 24
const ZOOM = { step: 1.25, min: 0.35, max: 1.6 }
const ROOT = "xylitol"

type Kind = "city" | "flash" | "object"
/** `removed` keeps an input on screen, at no weight, while a suggestion to drop it is under review */
type Input = { id: string; qty: string; unit: string; kg: number; removed?: boolean }
type Activity = {
  id: string
  name: string
  product: string
  kind: Kind
  location: string
  country: string
  output: [string, string]
  /** How much of what goes in comes out; 98% unless edited */
  rate?: [string, string]
  /** The activity's own emissions, before its inputs */
  direct: number
  /** Scales the activity's emissions, as moving a grid to a cleaner or dirtier country does */
  scale?: number
  /** A market mixes many suppliers of one product; anything else is a single facility */
  market?: boolean
  supplier?: [string, string]
  facility?: [string, string]
  inputs?: Input[]
}

const input = (id: string, qty: string, unit: string, kg: number): Input => ({ id, qty, unit, kg })

const ACTIVITIES: Activity[] = [
  {
    id: ROOT, name: "Xylitol production", product: "Xylitol", kind: "city", location: "Little Rock, Arkansas, USA, 91273", country: "United States",
    output: ["1", "kg"], direct: 0.42, supplier: ["Acme Co", "DE2918"], facility: ["Factory B", "8974389"],
    inputs: [
      input("sorbitol", "1.18", "kg", 3.12), input("hydrogen", "0.04", "kg", 0.86), input("grid", "2.1", "kWh", 0.71), input("gas", "6.2", "MJ", 0.48),
      input("packaging", "0.06", "kg", 0.19), input("truck", "14", "tkm", 0.12),
    ],
  },
  {
    id: "sorbitol", name: "Sorbitol production", product: "Sorbitol", kind: "city", location: "Little Rock, Arkansas, USA, 91273", country: "United States",
    output: ["1.18", "kg"], direct: 0.21, supplier: ["Acme Co", "DE2918"], facility: ["Factory A", "8974112"],
    inputs: [input("starch", "1.31", "kg", 1.64), input("purification", "0.9", "kWh", 0.74), input("steam", "2.4", "kg", 0.38), input("nickel", "0.002", "kg", 0.11), input("water", "4.8", "L", 0.04)],
  },
  {
    id: "starch", name: "Corn wet milling", product: "Corn starch", kind: "city", location: "Cedar Rapids, Iowa, USA, 52401", country: "United States",
    output: ["1.31", "kg"], direct: 0.18, supplier: ["Harvest Mills", "HM0441"], facility: ["Cedar Rapids Mill", "5520931"],
    inputs: [input("corn", "2.2", "kg", 1.12), input("grid", "0.4", "kWh", 0.26), input("gas", "1.1", "MJ", 0.08)],
  },
  {
    id: "corn", name: "Corn farming", product: "Corn", kind: "object", location: "Story County, Iowa, USA, 50201", country: "United States",
    output: ["2.2", "kg"], direct: 0.41, supplier: ["Prairie Co-op", "PC1180"], facility: ["Story Farms", "2201874"],
    inputs: [input("fertilizer", "0.03", "kg", 0.52), input("diesel", "0.04", "L", 0.15), input("irrigation", "11", "L", 0.04)],
  },
  {
    id: "fertilizer", name: "Nitrogen fertilizer", product: "Ammonium nitrate", kind: "city", location: "Donaldsonville, Louisiana, USA, 70346", country: "United States",
    output: ["0.03", "kg"], direct: 0.31, supplier: ["Gulf Nitrogen", "GN7720"], facility: ["Donaldsonville Complex", "3390218"],
    inputs: [input("gas", "2.9", "MJ", 0.21)],
  },
  {
    id: "purification", name: "Purification electricity", product: "Electricity", kind: "flash", location: "Orlando, Florida, USA, 32801", country: "United States",
    output: ["0.9", "kWh"], direct: 0, supplier: ["Sunshine Utilities", "SU3021"], facility: ["Orlando Substation", "7712033"],
    inputs: [input("gasPlant", "0.5", "kWh", 0.44), input("coal", "0.2", "kWh", 0.22), input("solar", "0.12", "kWh", 0.05), input("wind", "0.08", "kWh", 0.03)],
  },
  {
    id: "steam", name: "Steam", product: "Steam", kind: "flash", location: "Little Rock, Arkansas, USA, 91273", country: "United States",
    output: ["2.4", "kg"], direct: 0.06, supplier: ["Acme Co", "DE2918"], facility: ["Boiler House", "8974120"],
    inputs: [input("gas", "4.4", "MJ", 0.32)],
  },
  {
    id: "hydrogen", name: "Hydrogen production", product: "Hydrogen", kind: "city", location: "Baton Rouge, Louisiana, USA, 70801", country: "United States",
    output: ["0.04", "kg"], direct: 0.38, supplier: ["Bayou Gases", "BG5531"], facility: ["SMR Unit 2", "6640187"],
    inputs: [input("gas", "5.6", "MJ", 0.41), input("grid", "0.1", "kWh", 0.07)],
  },
  {
    id: "grid", name: "Electricity", product: "Electricity", kind: "flash", location: "US grid (SERC)", country: "United States",
    output: ["2.1", "kWh"], direct: 0, market: true,
    inputs: [input("gasPlant", "0.9", "kWh", 0.38), input("coal", "0.6", "kWh", 0.27), input("solar", "0.4", "kWh", 0.04), input("wind", "0.2", "kWh", 0.02)],
  },
  {
    id: "packaging", name: "Corrugated packaging", product: "Cardboard boxes", kind: "object", location: "Memphis, Tennessee, USA, 38103", country: "United States",
    output: ["0.06", "kg"], direct: 0.07, supplier: ["River Box Co", "RB2290"], facility: ["Memphis Plant", "4418823"],
    inputs: [input("kraft", "0.05", "kg", 0.09), input("freight", "12", "tkm", 0.03)],
  },
  { id: "gas", name: "Natural gas", product: "Natural gas", kind: "flash", location: "Rest of world (RoW)", country: "Global", output: ["20", "MJ"], direct: 1.5, market: true },
  { id: "nickel", name: "Nickel catalyst", product: "Raney nickel", kind: "object", location: "International (INT)", country: "Global", output: ["0.002", "kg"], direct: 0.11, market: true },
  { id: "water", name: "Process water", product: "Water", kind: "object", location: "Little Rock, Arkansas, USA, 91273", country: "United States", output: ["4.8", "L"], direct: 0.04, market: true },
  { id: "diesel", name: "Diesel", product: "Diesel", kind: "flash", location: "Rest of world (RoW)", country: "Global", output: ["0.04", "L"], direct: 0.15, market: true },
  { id: "irrigation", name: "Irrigation water", product: "Water", kind: "object", location: "Story County, Iowa, USA, 50201", country: "United States", output: ["11", "L"], direct: 0.04, market: true },
  { id: "kraft", name: "Kraft paper", product: "Kraft paper", kind: "object", location: "Rest of world (RoW)", country: "Global", output: ["0.05", "kg"], direct: 0.09, market: true },
  { id: "freight", name: "Truck freight", product: "Transport", kind: "object", location: "North America (NA)", country: "United States", output: ["12", "tkm"], direct: 0.03, market: true },
  { id: "gasPlant", name: "Gas power plant", product: "Electricity", kind: "flash", location: "SERC grid region", country: "United States", output: ["1.4", "kWh"], direct: 0.82, market: true },
  { id: "coal", name: "Coal power plant", product: "Electricity", kind: "flash", location: "SERC grid region", country: "United States", output: ["0.8", "kWh"], direct: 0.49, market: true },
  { id: "solar", name: "Solar farm", product: "Electricity", kind: "flash", location: "SERC grid region", country: "United States", output: ["0.52", "kWh"], direct: 0.09, market: true },
  { id: "wind", name: "Wind farm", product: "Electricity", kind: "flash", location: "SERC grid region", country: "United States", output: ["0.28", "kWh"], direct: 0.05, market: true },
  { id: "truck", name: "Truck transportation", product: "Transport", kind: "object", location: "North America (NA)", country: "United States", output: ["14", "tkm"], direct: 0.12, market: true },
  // Not in the starting graph: regenerating suggests them when production moves abroad
  { id: "ship", name: "Ship transportation", product: "Transport", kind: "object", location: "Ocean freight (GLO)", country: "Global", output: ["38", "tkm"], direct: 0.06, market: true },
  { id: "air", name: "Air transportation", product: "Transport", kind: "object", location: "Air freight (GLO)", country: "Global", output: ["2", "tkm"], direct: 0.31, market: true },
]

type Placed = { key: string; id: string; x: number; y: number }
/** The nodes on screen, and the one in focus. `fresh` when the whole graph was rebuilt rather than grown upwards. */
type Graph = { nodes: Placed[]; focus: string; fresh: boolean }

/** Inputs heaviest in the middle, lighter ones fanning out to either side, so what feeds them sits centred */
const centreOut = (ids: string[]) => ids.reduce<string[]>((row, id, i) => (i % 2 ? [id, ...row] : [...row, id]), [])

/** Orders a row by where its neighbours sit in the row it connects to, so lines cross less */
function orderBy(row: string[], neighbours: string[], linked: (a: string, b: string) => boolean) {
  const centre = (id: string) => {
    const at = neighbours.map((n, i) => (linked(id, n) ? i : -1)).filter((i) => i >= 0)
    return at.length ? at.reduce((s, i) => s + i, 0) / at.length : neighbours.length / 2
  }
  return [...row].sort((a, b) => centre(a) - centre(b))
}

/** A row of nodes centred on `centre`; keys carry the row so an activity can appear once per row */
function placeRow(ids: string[], centre: number, y: number): Placed[] {
  const width = ids.length * NODE.w + (ids.length - 1) * NODE.gap
  return ids.map((id, i) => ({ key: `${y}:${id}`, id, x: centre - width / 2 + i * (NODE.w + NODE.gap), y }))
}

const sumInputs = (activity: Activity) => activity.direct + (activity.inputs ?? []).reduce((sum, i) => sum + i.kg, 0)
/** Each activity's emissions in the data as written, which every input's `kg` is measured against */
const BASE_TOTALS = new Map(ACTIVITIES.map((activity) => [activity.id, sumInputs(activity)]))

/**
 * The supply chain with any edits laid over it. An input's `kg` is its share at the data's own emissions, so
 * when an input's emissions change, everything downstream of it moves in proportion.
 */
function makeModel(activities: Activity[]) {
  const byId = new Map(activities.map((activity) => [activity.id, activity]))
  const get = (id: string) => byId.get(id)!
  const totals = new Map<string, number>()
  const ratio = (id: string) => total(id) / (BASE_TOTALS.get(id) || total(id) || 1)
  function total(id: string): number {
    const known = totals.get(id)
    if (known !== undefined) return known
    const activity = get(id)
    const own = activity.direct + (activity.inputs ?? []).reduce((sum, i) => sum + (i.removed ? 0 : i.kg * ratio(i.id)), 0)
    totals.set(id, own * (activity.scale ?? 1))
    return totals.get(id)!
  }
  const inputOf = (from: string, to: string) => byId.get(to)?.inputs?.find((i) => i.id === from)
  const contribution = (from: string, to: string) => {
    const i = inputOf(from, to)
    return i && !i.removed ? i.kg * ratio(from) * (get(to).scale ?? 1) : 0
  }
  const feeds = (from: string, to: string) => !!inputOf(from, to)
  const consumers = (id: string) => activities.filter((activity) => activity.inputs?.some((i) => i.id === id))
  const byKg = (id: string) => centreOut([...(get(id).inputs ?? [])].sort((a, b) => contribution(b.id, id) - contribution(a.id, id)).map((i) => i.id))

  /** What the product is made from, all the way up */
  function chain(id = ROOT, seen = new Set<string>()) {
    if (seen.has(id)) return seen
    seen.add(id)
    for (const i of get(id).inputs ?? []) if (!i.removed) chain(i.id, seen)
    return seen
  }

  /**
   * The shortest chain from an activity down to the product. The product comes last, so a rebuilt graph ends at
   * Xylitol rather than at whatever it feeds along the way, such as Sorbitol.
   */
  function chainToProduct(from: string): string[] {
    if (from === ROOT) return []
    const parent = new Map<string, string>()
    const queue = [from]
    const seen = new Set([from])
    let found = false
    while (queue.length && !found) {
      const id = queue.shift()!
      for (const consumer of consumers(id)) {
        if (seen.has(consumer.id)) continue
        seen.add(consumer.id)
        parent.set(consumer.id, id)
        if (consumer.id === ROOT) {
          found = true
          break
        }
        queue.push(consumer.id)
      }
    }
    if (!found) return []
    const path = [ROOT]
    for (let id = parent.get(ROOT); id && id !== from; id = parent.get(id)) path.push(id)
    return path.reverse()
  }

  /** Shortest number of steps from an activity down to the product. */
  function stepsToProduct(id: string): number {
    if (id === ROOT) return 0
    const queue: [string, number][] = [[id, 0]]
    const seen = new Set([id])
    while (queue.length) {
      const [cur, d] = queue.shift()!
      for (const consumer of consumers(cur)) {
        if (consumer.id === ROOT) return d + 1
        if (seen.has(consumer.id)) continue
        seen.add(consumer.id)
        queue.push([consumer.id, d + 1])
      }
    }
    return 1
  }

  /**
   * The rows around a focused activity. Its own inputs sit above it, and any input carrying at least 30% of a
   * step's emissions opens one more row. Below, the chain runs to the product, and each step keeps its other
   * inputs, so a leaf such as Natural gas still shows the product's branches instead of a single line of two nodes.
   */
  function focusRows(focus: string) {
    const spine = [focus, ...chainToProduct(focus)]
    const include = new Set(spine)
    for (const id of spine) for (const input of byKg(id)) include.add(input)
    let extra = 0
    for (const id of spine) {
      for (const heavy of byKg(id).filter((input) => contribution(input, id) >= total(id) * 0.3)) {
        for (const up of byKg(heavy)) {
          if (include.has(up) || extra >= 7) continue
          include.add(up)
          extra++
        }
      }
    }
    const depth = new Map([...include].map((id) => [id, stepsToProduct(id)]))
    const max = Math.max(...depth.values())
    const rows = Array.from({ length: max + 1 }, (_, fromTop) => {
      const at = max - fromTop
      const ids = [...include].filter((id) => depth.get(id) === at)
      const below = [...include].filter((id) => depth.get(id) === at - 1)
      const weight = (id: string) => Math.max(0, ...below.map((b) => (feeds(id, b) ? contribution(id, b) : 0)))
      return centreOut(ids.sort((a, b) => weight(b) - weight(a) || a.localeCompare(b)))
    })
    return { rows, focusRow: rows.findIndex((row) => row.includes(focus)) }
  }

  /** A new graph around an activity: its inputs above, and below it the chain down to the product */
  function freshGraph(focus: string): Graph {
    const { rows, focusRow } = focusRows(focus)
    for (let r = focusRow - 2; r >= 0; r--) rows[r] = orderBy(rows[r], rows[r + 1], feeds)
    for (let r = focusRow + 1; r < rows.length; r++) rows[r] = orderBy(rows[r], rows[r - 1], (a, b) => feeds(b, a))
    const nodes = rows.flatMap((row, r) => placeRow(row, 0, (r - focusRow) * NODE.row))
    return { nodes, focus: `0:${focus}`, fresh: true }
  }

  /**
   * Focuses a node already on screen. Its row and everything below stay put; only the rows above are replaced
   * with its inputs (and the inputs of any heavy one), unless those inputs are already shown right above it.
   */
  function growGraph(graph: Graph, key: string): Graph {
    const node = graph.nodes.find((n) => n.key === key)!
    const inputs = byKg(node.id)
    const above = graph.nodes.filter((n) => n.y === node.y - NODE.row)
    if (!inputs.length || inputs.every((id) => above.some((n) => n.id === id))) return { ...graph, focus: key, fresh: false }

    const heavy = inputs.filter((id) => contribution(id, node.id) >= total(node.id) * 0.3)
    const up2 = orderBy([...new Set(heavy.flatMap(byKg))].slice(0, 7), inputs, feeds)
    const centre = node.x + NODE.w / 2
    const nodes = [
      ...placeRow(up2, centre, node.y - NODE.row * 2),
      ...placeRow(inputs, centre, node.y - NODE.row),
      ...graph.nodes.filter((n) => n.y >= node.y),
    ]
    return { nodes, focus: key, fresh: false }
  }

  function graphEdges(nodes: Placed[]) {
    return nodes.flatMap((to) =>
      nodes
        .filter((from) => from.y === to.y - NODE.row && feeds(from.id, to.id))
        .map((from) => ({ id: `${from.key}>${to.key}`, from, to, kg: contribution(from.id, to.id), removed: !!inputOf(from.id, to.id)?.removed })),
    )
  }

  return { activities, get, total, contribution, consumers, chain, freshGraph, growGraph, graphEdges }
}

type Model = ReturnType<typeof makeModel>

/** Green → yellow → orange → red, by how much of the heaviest visible edge this one carries */
const REMOVED_EDGE = "#ffc9bd"
const STATUS = { added: styles.nodeAdded, removed: styles.nodeRemoved, edited: styles.nodeEdited }

const RAMP: [number, number[]][] = [
  [0, [120, 190, 110]],
  [0.22, [210, 210, 80]],
  [0.48, [255, 160, 50]],
  [0.75, [255, 64, 28]],
  [1, [196, 0, 0]],
]

function heat(share: number) {
  const t = Math.min(1, Math.max(0, share))
  const i = RAMP.findIndex((stop, n) => n === RAMP.length - 1 || t <= RAMP[n + 1][0])
  const [a, b] = [RAMP[Math.max(0, i)], RAMP[Math.min(RAMP.length - 1, i + 1)]]
  const u = a[0] === b[0] ? 1 : (t - a[0]) / (b[0] - a[0])
  return `rgb(${a[1].map((v, n) => Math.round(v + (b[1][n] - v) * u)).join(", ")})`
}

/** Down from the input, along a bus, and down into the activity it feeds, with rounded elbows */
function edgePath(from: { x: number; y: number }, to: { x: number; y: number }) {
  const x1 = from.x + NODE.w / 2
  const y1 = from.y + NODE.h
  const x2 = to.x + NODE.w / 2
  const y2 = to.y
  const bus = (y1 + y2) / 2
  const r = Math.max(0.01, Math.min(42, Math.abs(x2 - x1) / 2, (y2 - y1) / 2.1))
  const s = Math.sign(x2 - x1) || 1
  return `M${x1} ${y1} V${bus - r} Q${x1} ${bus} ${x1 + s * r} ${bus} H${x2 - s * r} Q${x2} ${bus} ${x2} ${bus + r} V${y2}`
}

type View = { k: number; x: number; y: number }
type Size = { w: number; h: number }
const PAD = { x: 40, top: 36, bottom: 96 }

function bounds(nodes: Placed[]) {
  const xs = nodes.map((n) => n.x)
  const ys = nodes.map((n) => n.y)
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) + NODE.w - Math.min(...xs), h: Math.max(...ys) + NODE.h - Math.min(...ys) }
}

/** Centres a box in the viewport, at no more than `most` zoom */
function frameBox(box: ReturnType<typeof bounds>, size: Size, most = 1): View {
  const k = Math.max(ZOOM.min, Math.min(most, (size.w - PAD.x * 2) / box.w, (size.h - PAD.top - PAD.bottom) / box.h))
  const free = size.h - PAD.top - PAD.bottom - box.h * k
  return { k, x: (size.w - box.w * k) / 2 - box.x * k, y: PAD.top + Math.max(0, free / 2) - box.y * k }
}

const fitView = (nodes: Placed[], size: Size) => frameBox(bounds(nodes), size)

/** Leaves the view alone if the focused node and everything above it are in sight; otherwise brings them in */
function follow(view: View, graph: Graph, size: Size): View {
  const focus = graph.nodes.find((n) => n.key === graph.focus)!
  const box = bounds([focus, ...graph.nodes.filter((n) => n.y < focus.y)])
  const inSight =
    box.x * view.k + view.x >= PAD.x &&
    (box.x + box.w) * view.k + view.x <= size.w - PAD.x &&
    box.y * view.k + view.y >= PAD.top &&
    (box.y + box.h) * view.k + view.y <= size.h - PAD.bottom
  return inSight ? view : frameBox(box, size, view.k)
}

const NAV = ["nav-home", "nav-tasks", "nav-facilities", "nav-data", "nav-formulas", "nav-layers", "nav-chart", "nav-report", "nav-reductions", "nav-clean-power"]

/** Fits the fixed-size frame inside its box, centred */
function useFitScale() {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => setScale(Math.min(el.clientWidth / FRAME.w, el.clientHeight / FRAME.h))
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return { ref, scale }
}

/** Changes made in the edit view, by activity id, laid over the activity */
type Edits = Record<string, Partial<Activity>>
const BASE = new Map(ACTIVITIES.map((activity) => [activity.id, activity]))
const withEdits = (edits: Edits) => (id: string): Activity => ({ ...BASE.get(id)!, ...edits[id] })
const modelOf = (edits: Edits) => makeModel(ACTIVITIES.map((activity) => withEdits(edits)(activity.id)))
const same = (a: Edits, b: Edits) => JSON.stringify(a) === JSON.stringify(b)

/** How much dirtier each country's grid is than the US's */
const GRID: Record<string, number> = { "United States": 1, Global: 1.1, Canada: 0.45, Mexico: 1.05, Brazil: 0.3, Germany: 0.85, China: 1.45, India: 1.6 }
const regional = new Set(["Electricity", "Natural gas", "Water"])

type Change = [label: string, from: string, to: string]
/** What regenerating suggests for one edited activity: nodes to add to its inputs, inputs to drop, and edits */
type Suggestion = { id: string; title: string; target: string; added: string[]; removed: string[]; edited: { id: string; changes: Change[]; patch: Partial<Activity> }[] }

const FIELDS: [keyof Activity, string, (activity: Activity) => string][] = [
  ["country", "Country", (a) => a.country],
  ["location", "Facility location", (a) => a.location],
  ["output", "Output amount", (a) => a.output.join(" ")],
  ["rate", "Output rate", (a) => (a.rate ?? ["98%", a.output[1]]).join(" ")],
  ["supplier", "Supplier", (a) => a.supplier?.[0] ?? "—"],
  ["facility", "Facility", (a) => a.facility?.[0] ?? "—"],
]

/**
 * The regenerated graph's suggestions, one per edited activity. Moving production abroad brings its freight by
 * ship and air instead of truck, and moves its grid, gas, and water to the new country.
 */
function suggest(saved: Edits, draft: Edits): Suggestion[] {
  const before = withEdits(saved)
  const after = withEdits(draft)
  return Object.keys(draft)
    .filter((id) => !same({ [id]: draft[id] }, { [id]: saved[id] ?? {} }))
    .flatMap((id): Suggestion[] => {
      const [was, now] = [before(id), after(id)]
      const changes = FIELDS.filter(([, , show]) => show(was) !== show(now)).map(([, label, show]): Change => [label, show(was), show(now)])
      if (!changes.length) return []
      const own = { id, changes, patch: {} }
      const inputs = (now.inputs ?? []).map((i) => before(i.id))
      if (now.country === was.country || now.market) return [{ id, title: `${now.name} updated`, target: id, added: [], removed: [], edited: [own] }]

      const country = now.country
      const moved = inputs
        .filter((i) => i.market && regional.has(i.product) && i.country !== country)
        .map((i) => {
          const grid = i.product === "Electricity"
          const location = grid ? `${country} grid` : `${country} (market)`
          const changes: Change[] = [["Country", i.country, country], ...(grid ? [["Electricity grid", i.location, location] as Change] : [])]
          const patch: Partial<Activity> = { country, location, ...(grid && { scale: (GRID[country] ?? 1) / (GRID[BASE.get(i.id)!.country] ?? 1) }) }
          return { id: i.id, changes, patch }
        })
      return [
        {
          id,
          title: `Production location updated to ${country}`,
          target: id,
          added: ["ship", "air"].filter((n) => !inputs.some((i) => i.id === n)),
          removed: inputs.filter((i) => i.product === "Transport" && i.id !== "ship" && i.id !== "air").map((i) => i.id),
          edited: [own, ...moved],
        },
      ]
    })
}

/**
 * The draft with the suggestions taken, less any the reviewer turned down (keyed `suggestion:activity`).
 * While reviewing, dropped inputs stay in the graph, marked, so they can be shown and kept.
 */
function accept(draft: Edits, suggestions: Suggestion[], declined: string[], keepRemoved: boolean): Edits {
  const edits: Edits = { ...draft }
  const ok = (s: Suggestion, id: string) => !declined.includes(`${s.id}:${id}`)
  for (const s of suggestions) {
    const target = withEdits(edits)(s.target)
    const inputs = (target.inputs ?? [])
      .map((i) => (s.removed.includes(i.id) && ok(s, i.id) ? { ...i, removed: true } : i))
      .filter((i) => keepRemoved || !i.removed)
    const added = s.added.filter((id) => ok(s, id)).map((id) => {
      const node = BASE.get(id)!
      return input(id, node.output[0], node.output[1], node.direct)
    })
    edits[s.target] = { ...edits[s.target], inputs: [...inputs, ...added] }
    for (const e of s.edited) if (e.id !== s.target) edits[e.id] = { ...edits[e.id], ...e.patch }
  }
  return edits
}

type Page = "overview" | "graph" | "edit" | "review"
type Regenerating = "loading" | "done" | null

const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

/** A cursor arriving from off the frame, already moving. The stageshow `enter` curve. */
const enterEase = bezier("enter")

type Point = { x: number; y: number }

/** A point in the frame's own coordinates, so the cursor lands on a control after the frame is scaled */
function centerIn(frame: HTMLElement, el: Element): Point {
  const a = frame.getBoundingClientRect()
  const b = el.getBoundingClientRect()
  const scale = a.width / frame.offsetWidth || 1
  return { x: (b.left + b.width / 2 - a.left) / scale, y: (b.top + b.height / 2 - a.top) / scale }
}

/**
 * One frame of a stageshow `move`: a shallow arc, eased in and out, bowed at most 24px
 * to the side of the straight line. `t` is 0 to 1.
 */
function arcPoint(from: Point, end: Point, t: number): Point {
  const dist = Math.hypot(end.x - from.x, end.y - from.y)
  const e = easeInOutCubic(t)
  const bow = Math.min(dist * 0.08, 24)
  const lift = Math.sin(Math.PI * e) * bow
  const nx = -(end.y - from.y) / dist
  const ny = (end.x - from.x) / dist
  return { x: from.x + (end.x - from.x) * e + nx * lift, y: from.y + (end.y - from.y) * e + ny * lift }
}

/** Where a stageshow `enter` starts: past the frame edge nearest the target, so the hand is hidden. */
function enterFrom(end: Point, size: { w: number; h: number }): Point {
  const out = 40
  const gaps = [end.x, size.w - end.x, end.y, size.h - end.y]
  const side = gaps.indexOf(Math.min(...gaps))
  if (side === 0) return { x: -out, y: end.y + size.h * 0.12 }
  if (side === 1) return { x: size.w + out * 0.4, y: end.y + size.h * 0.12 }
  if (side === 2) return { x: end.x - size.w * 0.06, y: -out }
  return { x: end.x + size.w * 0.06, y: size.h + out * 0.4 }
}

/** Sets a controlled select the way a click would, without opening the browser's menu */
function setSelectValue(select: HTMLSelectElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set?.call(select, value)
  select.dispatchEvent(new Event("change", { bubbles: true }))
}

export function WatershedGraph() {
  const { ref, scale } = useFitScale()
  const [page, setPage] = useState<Page>("overview")
  const [mode, setMode] = useState<"graph" | "table">("graph")
  const [panelTab, setPanelTab] = useState<PanelTab>("io")
  /** What's saved, and what the edit view's form holds */
  const [saved, setSaved] = useState<Edits>({})
  const [draft, setDraft] = useState<Edits>({})
  const [regenerating, setRegenerating] = useState<Regenerating>(null)
  /** The regenerated graph's suggestions under review, and the ones turned down */
  const [review, setReview] = useState<{ suggestions: Suggestion[]; declined: string[] }>({ suggestions: [], declined: [] })
  const reviewing = page === "review"
  const shown = useMemo(
    () => (reviewing ? accept(draft, review.suggestions, review.declined, true) : saved),
    [reviewing, draft, review, saved],
  )
  const model = useMemo(() => modelOf(shown), [shown])
  const [{ graph, panelOpen }, setState] = useState(() => ({ graph: modelOf({}).freshGraph(ROOT), panelOpen: false }))
  /** Each click's starting point, so clicking the selected node again steps back */
  const [history, setHistory] = useState<{ graph: Graph; panelOpen: boolean }[]>([])
  const edges = useMemo(() => model.graphEdges(graph.nodes), [model, graph])
  const focusNode = graph.nodes.find((n) => n.key === graph.focus)!
  const viewportRef = useRef<HTMLDivElement>(null)
  /** The edit view's header is shorter than the material page's, so the viewport is measured */
  const [viewHeight, setViewHeight] = useState(VIEWPORT.h)
  const viewWidth = VIEWPORT.w - (panelOpen || reviewing ? PANEL_W : 0)
  const size = useMemo(() => ({ w: viewWidth, h: viewHeight }), [viewWidth, viewHeight])
  const [view, setView] = useState(() => fitView(graph.nodes, size))
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ x: number; y: number; view: typeof view; moved: boolean } | null>(null)
  /** Set when a pan ends, so the click that follows doesn't also select a node */
  const panned = useRef(false)

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const measure = () => setViewHeight(el.clientHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [page, mode])

  useEffect(() => setView((was) => (graph.fresh ? fitView(graph.nodes, size) : follow(was, graph, size))), [graph, size])

  // Chrome sometimes skips repainting SVG content that overflows its box inside a transformed layer, so the
  // box covers every edge instead of relying on overflow
  const edgeBox = useMemo(() => {
    const box = bounds(graph.nodes)
    return { x: box.x - EDGE_PAD, y: box.y - EDGE_PAD, w: box.w + EDGE_PAD * 2, h: box.h + EDGE_PAD * 2 }
  }, [graph])
  const heaviest = Math.max(...edges.map((edge) => edge.kg), 0.01)
  const ranked = edges.filter((edge) => !edge.removed).sort((a, b) => a.kg - b.kg || a.id.localeCompare(b.id))
  const paths = [
    ...edges.filter((edge) => edge.removed).map((edge) => ({ ...edge, d: edgePath(edge.from, edge.to), color: REMOVED_EDGE, width: 3 })),
    ...ranked.map((edge, i) => ({
      ...edge,
      d: edgePath(edge.from, edge.to),
      color: heat(edge.kg / heaviest),
      width: 1.4 + (7.6 * i) / Math.max(1, ranked.length - 1),
    })),
  ]
  /** How each node fares under review */
  const status = useMemo(() => {
    const marks = new Map<string, "added" | "removed" | "edited">()
    if (!reviewing) return marks
    for (const s of review.suggestions) {
      const ok = (id: string) => !review.declined.includes(`${s.id}:${id}`)
      for (const e of s.edited) marks.set(e.id, "edited")
      for (const id of s.added.filter(ok)) marks.set(id, "added")
      for (const id of s.removed.filter(ok)) marks.set(id, "removed")
    }
    return marks
  }, [reviewing, review])

  const go = (next: Graph) => {
    setHistory([...history, { graph, panelOpen }])
    setState({ graph: next, panelOpen: true })
  }
  const back = () => {
    setState(history.at(-1) ?? { graph: model.freshGraph(ROOT), panelOpen: false })
    setHistory(history.slice(0, -1))
  }
  const open = (key: string) => (panelOpen && key === graph.focus ? back() : go(model.growGraph(graph, key)))
  const setPanelOpen = (open: boolean) => setState({ graph, panelOpen: open })
  /** Redraws the graph around an activity once what's shown changes underneath it */
  const rebuild = (edits: Edits, focus: string, open: boolean) => {
    setState({ graph: modelOf(edits).freshGraph(focus), panelOpen: open })
    setHistory([])
  }

  /** Opens the edit view on the selected activity, or the material's own, with its attributes to hand */
  const edit = () => {
    setDraft(saved)
    setPanelTab("attributes")
    setState({ graph, panelOpen: true })
    setPage("edit")
  }
  /** Back to the read-only graph, keeping the draft (and any suggestions taken) or dropping them */
  const leaveEdit = (keep: boolean) => {
    const next = !keep ? saved : reviewing ? accept(draft, review.suggestions, review.declined, false) : draft
    setSaved(next)
    setPanelTab("io")
    setPage("graph")
    if (reviewing || keep) rebuild(next, focusNode.id, false)
  }
  const editActivity = (id: string, patch: Partial<Activity>) => setDraft({ ...draft, [id]: { ...draft[id], ...patch } })

  /** After the regenerate dialogs: the graph with the suggestions in, centred on what was edited */
  const startReview = () => {
    const suggestions = suggest(saved, draft)
    setRegenerating(null)
    setReview({ suggestions, declined: [] })
    setPage("review")
    rebuild(accept(draft, suggestions, [], true), suggestions[0]?.target ?? focusNode.id, false)
  }
  const decline = (key: string, redraw: boolean) => {
    const declined = [...review.declined, key]
    setReview({ ...review, declined })
    if (redraw) rebuild(accept(draft, review.suggestions, declined, true), graph.nodes.find((n) => n.key === graph.focus)!.id, panelOpen)
  }

  /** Opens an activity by id: the copy next to the focus if there is one, any copy on screen, or a new graph */
  const select = (id: string) => {
    const copies = graph.nodes.filter((n) => n.id === id)
    const near = copies.find((n) => Math.abs(n.y - focusNode.y) === NODE.row) ?? copies[0]
    if (near) open(near.key)
    else go(model.freshGraph(id))
  }

  const zoom = (factor: number) =>
    setView((was) => {
      const k = Math.min(ZOOM.max, Math.max(ZOOM.min, was.k * factor))
      const cx = viewWidth / 2
      const cy = viewHeight / 2
      return { k, x: cx - ((cx - was.x) * k) / was.k, y: cy - ((cy - was.y) * k) / was.k }
    })

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    panned.current = false
    drag.current = { x: e.clientX, y: e.clientY, view, moved: false }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const start = drag.current
    if (!start || !scale) return
    const dx = (e.clientX - start.x) / scale
    const dy = (e.clientY - start.y) / scale
    if (!start.moved && Math.hypot(dx, dy) < 4) return
    if (!start.moved) {
      start.moved = true
      e.currentTarget.setPointerCapture(e.pointerId)
      setDragging(true)
    }
    setView({ ...start.view, x: start.view.x + dx, y: start.view.y + dy })
  }
  const onPointerUp = () => {
    panned.current = !!drag.current?.moved
    drag.current = null
    setDragging(false)
  }

  const stop = (e: SyntheticEvent) => e.stopPropagation()

  const frameRef = useRef<HTMLDivElement>(null)
  const cursorRef = useRef<HTMLSpanElement>(null)
  const cursorAt = useRef<Point>({ x: 0, y: 0 })
  const [tour, setTour] = useState(false)
  const tourToken = useRef(0)

  const resetDemo = () => {
    setPage("overview")
    setMode("graph")
    setPanelTab("io")
    setSaved({})
    setDraft({})
    setRegenerating(null)
    setReview({ suggestions: [], declined: [] })
    setHistory([])
    setState({ graph: modelOf({}).freshGraph(ROOT), panelOpen: false })
  }

  const toggleTour = () => {
    if (tour) {
      tourToken.current += 1
      setTour(false)
      resetDemo()
    } else setTour(true)
  }

  useEffect(() => {
    if (!tour) return
    const token = ++tourToken.current
    let stopped = false
    const live = () => !stopped && tourToken.current === token
    const frame = () => frameRef.current

    let hovered: Element | null = null
    const setHover = (next: Element | null) => {
      if (next instanceof HTMLButtonElement && next.disabled) next = null
      if (next === hovered) return
      hovered?.removeAttribute("data-hover")
      next?.setAttribute("data-hover", "")
      hovered = next
    }
    /** The control under the cursor, so it shows its hover state as the pointer passes over it. */
    const hoverAt = (p: Point) => {
      const box = frame()
      const cursor = cursorRef.current
      if (!box || !cursor) return
      const rect = box.getBoundingClientRect()
      const scale = rect.width / box.offsetWidth || 1
      const hit = document.elementFromPoint(rect.left + p.x * scale, rect.top + p.y * scale)
      const control = hit?.closest("button, a, select, input, textarea, summary, [role='tab'], [data-field]") ?? null
      setHover(control && box.contains(control) ? control : null)
      const clickable = control?.closest("button, a[href], select, summary, [role='tab'], [role='button'], [role='menuitem'], [role='option']")
      const hand = !!clickable && box.contains(clickable) && !(clickable instanceof HTMLButtonElement && clickable.disabled)
      cursor.dataset.kind = hand ? "hand" : "arrow"
    }

    const place = (p: Point) => {
      cursorAt.current = p
      const el = cursorRef.current
      if (!el) return
      el.style.visibility = "visible"
      el.style.left = `${p.x}px`
      el.style.top = `${p.y}px`
      hoverAt(p)
    }

    const hideCursor = () => {
      const el = cursorRef.current
      if (!el) return
      el.style.visibility = "hidden"
      el.removeAttribute("data-pressed")
      el.dataset.kind = "arrow"
      setHover(null)
    }

    /** A ring that spreads from the click and fades, and stays where the click was. */
    const ripple = () => {
      const box = frame()
      if (!box) return
      const ring = document.createElement("span")
      ring.className = styles.cursorRing
      ring.style.left = `${cursorAt.current.x}px`
      ring.style.top = `${cursorAt.current.y}px`
      box.appendChild(ring)
      ring.addEventListener("animationend", () => ring.remove())
    }

    async function tween(ms: number, step: (t: number) => void) {
      const start = performance.now()
      for (;;) {
        if (!live()) return
        const t = Math.min(1, (performance.now() - start) / ms)
        step(t)
        if (t === 1) return
        await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)))
      }
    }

    async function waitFor(selector: string) {
      const start = performance.now()
      while (live() && performance.now() - start < 8000) {
        const el = frame()?.querySelector(selector)
        if (el) return el
        await sleep(40)
      }
      return null
    }

    /** A node of `id`. With `above`, the one sitting higher on screen than that node. */
    async function waitForNode(id: string, above?: string) {
      const start = performance.now()
      while (live() && performance.now() - start < 8000) {
        const box = frame()
        const nodes = [...(box?.querySelectorAll<HTMLElement>(`[data-demo="${id}"]`) ?? [])]
        if (above) {
          const anchor = box?.querySelector(`[data-demo="${above}"]`)
          const higher = anchor ? nodes.filter((n) => n.getBoundingClientRect().top < anchor.getBoundingClientRect().top - 4) : []
          if (higher.length) return higher.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0]
        } else if (nodes[0]) return nodes[0]
        await sleep(40)
      }
      return null
    }

    /** `move`: the hand travels in a shallow arc, quicker over a short hop. */
    async function move(el: Element) {
      const box = frame()
      if (!box || !live()) return
      const from = { ...cursorAt.current }
      const end = centerIn(box, el)
      const dist = Math.hypot(end.x - from.x, end.y - from.y)
      if (dist < 0.5) return
      const ms = clamp(260 + dist * 0.9, 300, 650)
      await tween(ms, (t) => place(arcPoint(from, end, t)))
    }

    /**
     * `enter`: in from outside the frame, already moving, settling on the target.
     * It never fades in mid-frame.
     */
    async function enter(el: Element) {
      const box = frame()
      if (!box || !live()) return
      const end = centerIn(box, el)
      const from = enterFrom(end, { w: box.offsetWidth, h: box.offsetHeight })
      place(from)
      await tween(700, (t) => {
        const e = enterEase(t)
        place({ x: from.x + (end.x - from.x) * e, y: from.y + (end.y - from.y) * e })
      })
    }

    /**
     * `click`: move there, rest 120ms, press for 100ms, then release. The action
     * runs as the press lifts, which is when a click fires.
     */
    async function press(el: HTMLElement, act: () => void) {
      await move(el)
      if (!live()) return
      await sleep(120)
      if (!live()) return
      const cursor = cursorRef.current
      cursor?.setAttribute("data-pressed", "true")
      ripple()
      await sleep(100)
      cursor?.removeAttribute("data-pressed")
      if (!live()) return
      act()
      // A beat after the step, so the result can be read before the cursor moves on
      if (live()) await sleep(800)
    }

    ;(async () => {
      resetDemo()
      hideCursor()
      const tab = await waitFor('[data-demo="graph"]')
      if (!tab || !live()) return
      await enter(tab)
      if (!live()) return
      await press(tab as HTMLElement, () => (tab as HTMLElement).click())
      const milling = await waitForNode("starch")
      if (!milling || !live()) return
      await press(milling, () => milling.click())
      // Natural gas sits above Corn wet milling once that node is open. The graph also has a
      // Natural gas feeding Xylitol, so take the one higher than the mill.
      const gas = await waitForNode("gas", "starch")
      if (!gas || !live()) return
      await press(gas, () => gas.click())
      const edit = await waitFor('[data-demo="edit"]')
      if (!edit || !live()) return
      await press(edit as HTMLElement, () => (edit as HTMLElement).click())
      const country = (await waitFor('[data-demo="country"]')) as HTMLSelectElement | null
      if (!country || !live()) return
      await press(country, () => setSelectValue(country, "Brazil"))
      const regen = await waitFor('[data-demo="regenerate"]:not(:disabled)')
      if (!regen || !live()) return
      await press(regen as HTMLElement, () => (regen as HTMLElement).click())
      const cont = await waitFor('[data-demo="continue"]')
      if (!cont || !live()) return
      await sleep(1200)
      if (!live()) return
      await press(cont as HTMLElement, () => (cont as HTMLElement).click())
      const save = await waitFor('[data-demo="save"]:not(:disabled)')
      if (!save || !live()) return
      await sleep(1200)
      if (!live()) return
      await press(save as HTMLElement, () => (save as HTMLElement).click())
      if (!live()) return
      hideCursor()
      setTour(false)
    })()

    return () => {
      stopped = true
      tourToken.current += 1
      frame()?.querySelectorAll(`.${styles.cursorRing}`).forEach((n) => n.remove())
      frame()?.querySelectorAll("[data-hover]").forEach((n) => n.removeAttribute("data-hover"))
    }
  }, [tour])

  return (
    <div ref={ref} className={styles.fit} onClick={stop}>
      <div ref={frameRef} className={`${theme} ${styles.frame}`} style={{ scale: scale || undefined, visibility: scale ? undefined : "hidden" }}>
        <nav className={styles.nav} aria-label="Watershed">
          <span className={styles.navLogo}>
            <Icon name="globe" size={20} />
          </span>
          <span className={styles.navItems}>
            {NAV.map((icon) => (
              <span key={icon} className={styles.navItem}>
                <Icon name={icon} size={14} />
              </span>
            ))}
          </span>
        </nav>

        <div className={styles.main}>
          {page === "edit" || reviewing ? (
            <header className={styles.header}>
              <button type="button" className={styles.headerTitle} onClick={() => leaveEdit(false)}>
                <ChevronLeft size={14} strokeWidth={2.25} />
                Edit production graph
              </button>
              <div className={styles.headerActions}>
                <button type="button" className={`${styles.button} ${styles.buttonCancel}`} onClick={() => leaveEdit(false)}>
                  Cancel
                </button>
                <button type="button" className={`${styles.button} ${styles.buttonSave}`} data-demo="save" disabled={same(draft, saved)} onClick={() => leaveEdit(true)}>
                  Save
                </button>
              </div>
            </header>
          ) : (
            <PageHeader page={page === "overview" ? "overview" : "graph"} onPage={setPage} />
          )}

          {page === "overview" ? (
            <MaterialOverview />
          ) : (
            <>
              <div className={styles.toolbar}>
                <SegmentedControl
                  label="View"
                  options={[
                    ["table", "Table", "table"],
                    ["graph", "Graph", "node"],
                  ]}
                  value={mode}
                  onChange={setMode}
                />
                <div className={styles.toolbarActions}>
                  <Button>
                    <Eye size={13} strokeWidth={2} />
                    View options
                  </Button>
                  {page === "graph" && (
                    <Button data-demo="edit" onClick={edit}>
                      <Icon name="pencil-button" size={14} />
                      Edit
                    </Button>
                  )}
                </div>
              </div>

              <div className={styles.body}>
                {mode === "graph" ? (
                  <div
                    ref={viewportRef}
                    className={`${styles.viewport} ${dragging ? styles.viewportDragging : ""}`}
                    style={{ backgroundPosition: `${view.x}px ${view.y}px`, backgroundSize: `${24 * view.k}px ${24 * view.k}px` }}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                  >
                    <div className={styles.canvas} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
                      <svg
                        className={styles.edges}
                        style={{ left: edgeBox.x, top: edgeBox.y, width: edgeBox.w, height: edgeBox.h }}
                        viewBox={`${edgeBox.x} ${edgeBox.y} ${edgeBox.w} ${edgeBox.h}`}
                        aria-hidden
                      >
                        {paths.map((edge) => (
                          <path key={edge.id} style={{ d: `path("${edge.d}")` } as React.CSSProperties} stroke={edge.color} strokeWidth={edge.width} />
                        ))}
                      </svg>
                      {graph.nodes.map((node) => (
                        <button
                          key={node.key}
                          type="button"
                          className={[styles.node, node.key === graph.focus && panelOpen && styles.nodeSelected, status.has(node.id) && STATUS[status.get(node.id)!]].filter(Boolean).join(" ")}
                          style={{ transform: `translate(${node.x}px, ${node.y}px)` }}
                          data-demo={node.id}
                          aria-pressed={node.key === graph.focus && panelOpen}
                          onClick={() => {
                            if (!panned.current) open(node.key)
                          }}
                        >
                          <NodeCard activity={model.get(node.id)} emissions={model.total(node.id)} />
                        </button>
                      ))}
                    </div>

                    <div className={styles.controls} style={{ left: viewWidth / 2 }} onPointerDown={stop}>
                      {page === "edit" && (
                        <>
                          <button type="button" className={styles.regenerate} data-demo="regenerate" disabled={same(draft, saved)} onClick={() => setRegenerating("loading")}>
                            <RotateCw size={13} strokeWidth={2} />
                            Regenerate with changes
                          </button>
                          <span className={styles.controlsDivider} />
                        </>
                      )}
                      <IconButton aria-label="Zoom in" onClick={() => zoom(ZOOM.step)}>
                        <Icon name="zoom-in" size={14} />
                      </IconButton>
                      <IconButton aria-label="Zoom out" onClick={() => zoom(1 / ZOOM.step)}>
                        <Icon name="zoom-out" size={14} />
                      </IconButton>
                      <IconButton aria-label="Zoom to fit" onClick={() => setView(fitView(graph.nodes, size))}>
                        <Icon name="zoom-to-fit" size={14} />
                      </IconButton>
                    </div>
                  </div>
                ) : (
                  <ActivityTable
                    model={model}
                    focus={panelOpen ? focusNode.id : undefined}
                    onSelect={(id) => {
                      select(id)
                      setMode("graph")
                    }}
                  />
                )}

                {reviewing ? (
                  <ReviewPanel
                    suggestions={review.suggestions}
                    declined={review.declined}
                    before={modelOf(saved).total(ROOT)}
                    after={modelOf(accept(draft, review.suggestions, review.declined, false)).total(ROOT)}
                    onDecline={decline}
                  />
                ) : (
                  <DetailPanel
                    model={model}
                    activity={model.get(focusNode.id)}
                    draft={withEdits(draft)(focusNode.id)}
                    tabs={page === "edit"}
                    tab={panelTab}
                    onTab={setPanelTab}
                    open={panelOpen}
                    onClose={() => setPanelOpen(false)}
                    onSelect={select}
                    onEdit={(patch) => editActivity(focusNode.id, patch)}
                  />
                )}
              </div>
            </>
          )}
        </div>

        {regenerating === "loading" && <RegeneratingDialog onDone={() => setRegenerating("done")} onStop={() => setRegenerating(null)} />}
        {regenerating === "done" && <ReviewIntroDialog onContinue={startReview} onClose={() => setRegenerating(null)} />}
        {tour && (
          <span ref={cursorRef} className={styles.cursor} data-kind="arrow" style={{ visibility: "hidden" }} aria-hidden>
            <svg className={styles.cursorArrow} width="22" height="22" viewBox="0 0 22 22">
              <path d="M4 3 18.5 9.6 11.8 11.8 9.6 18.5Z" />
            </svg>
            <span className={styles.cursorHand}>
              <MacPointingHand />
            </span>
          </span>
        )}
      </div>
      <button type="button" className={styles.play} data-tour aria-pressed={tour} aria-label={tour ? "Stop clickthrough" : "Play clickthrough"} onClick={toggleTour}>
        {tour ? <Square size={11} strokeWidth={2.5} /> : <Play size={14} strokeWidth={2.25} />}
        <span className={styles.playLabel}>{tour ? "Stop" : "Play clickthrough"}</span>
      </button>
    </div>
  )
}

function NodeCard({ activity, emissions }: { activity: Activity; emissions: number }) {
  return (
    <>
      <span className={styles.nodeHead}>
        <span className={styles.nodeTitle}>
          <span className={styles.nodeIcon}>
            <Icon name={activity.kind} size={12} />
          </span>
          <span className={styles.nodeName}>{activity.name}</span>
        </span>
        <span className={styles.nodeLocation}>{activity.location}</span>
      </span>
      <span className={styles.nodeBody}>
        <span className={styles.nodeRow}>
          <span className={styles.nodeLabel}>Output quantity</span>
          <span className={styles.nodeValue}>
            {activity.output[0]}
            <span className={styles.nodeUnit}>{activity.output[1]}</span>
          </span>
        </span>
        <span className={styles.nodeRow}>
          <span className={styles.nodeLabel}>Cumulative emissions</span>
          <span className={styles.nodeValue}>
            <span className={styles.nodeEmissions}>{emissions.toFixed(2)}</span>
            <span className={styles.nodeUnit}>kgCO₂e</span>
          </span>
        </span>
      </span>
    </>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <section className={styles.section}>
      <button type="button" className={styles.sectionHead} aria-expanded={open} onClick={() => setOpen(!open)}>
        {title}
        <ChevronDown size={14} strokeWidth={2} className={styles.sectionChevron} />
      </button>
      {open && <div className={styles.sectionBody}>{children}</div>}
    </section>
  )
}

const INPUTS_SHOWN = 3

type PanelTab = "io" | "attributes"

type DetailPanelProps = {
  model: Model
  activity: Activity
  /** The activity as the edit view's form has it */
  draft: Activity
  /** The edit view's tabs, between the activity's inputs and outputs and its attributes */
  tabs: boolean
  tab: PanelTab
  onTab: (tab: PanelTab) => void
  open: boolean
  onClose: () => void
  onSelect: (id: string) => void
  onEdit: (patch: Partial<Activity>) => void
}

function DetailPanel({ model, activity, draft, tabs, tab, onTab, open, onClose, onSelect, onEdit }: DetailPanelProps) {
  const [more, setMore] = useState(false)
  const [allInputs, setAllInputs] = useState(false)
  useEffect(() => {
    setMore(false)
    setAllInputs(false)
  }, [activity.id])

  const inputs = (activity.inputs ?? []).filter((i) => !i.removed)
  const shown = allInputs ? inputs : inputs.slice(0, INPUTS_SHOWN)
  const description = activity.market
    ? `This is a market activity. Each market represents the consumption mix of a product in a given geography, connecting suppliers with consumers of the same product. Its emissions are the average of the ${activity.product.toLowerCase()} supplied in ${activity.location}.`
    : `This is a production activity. It turns its material inputs into ${activity.product.toLowerCase()} at a single facility, and its cumulative emissions add the facility's own ${activity.direct.toFixed(2)} kgCO₂e to everything it takes in.`

  return (
    <aside className={`${styles.panel} ${open ? styles.panelOpen : ""} ${tabs ? styles.panelEditing : ""}`} aria-hidden={!open}>
      <div className={styles.panelHead}>
        <span className={styles.nodeIcon}>
          <Icon name={activity.kind} size={12} />
        </span>
        <span className={styles.panelTitle}>{activity.name}</span>
        <Pencil size={12} strokeWidth={2} className={styles.panelEdit} />
        <button type="button" className={styles.panelClose} aria-label="Close details" tabIndex={open ? 0 : -1} onClick={onClose}>
          <X size={14} strokeWidth={2} />
        </button>
      </div>

      {tabs && (
        <div className={styles.panelTabs}>
          <Tabs
            tabs={[
              ["io", "Inputs/outputs"],
              ["attributes", "Edit attributes"],
            ]}
            active={tab}
            onChange={onTab}
          />
        </div>
      )}

      {tabs && tab === "attributes" ? (
        <AttributesForm key={activity.id} activity={draft} onEdit={onEdit} />
      ) : (
        <div className={styles.panelScroll}>
          <div>
            <p className={`${styles.panelDescription} ${more ? "" : styles.panelDescriptionClamped}`}>{description}</p>
            <button type="button" className={styles.link} onClick={() => setMore(!more)}>
              {more ? "See less" : "See more"}
            </button>
          </div>

          <Section title="Material inputs">
            {inputs.length ? (
              shown.map((i) => (
                <button key={i.id} type="button" className={styles.listRow} onClick={() => onSelect(i.id)}>
                  <span className={styles.listName}>{model.get(i.id).name}</span>
                  <span className={styles.listValue}>
                    {i.qty}
                    <span className={styles.nodeUnit}>{i.unit}</span>
                  </span>
                  <span className={styles.listValue}>
                    <span className={styles.nodeEmissions}>{model.contribution(i.id, activity.id).toFixed(2)}</span>
                    <span className={styles.nodeUnit}>kgCO₂e</span>
                  </span>
                </button>
              ))
            ) : (
              <p className={styles.empty}>No inputs. This is where the chain starts.</p>
            )}
            {inputs.length > INPUTS_SHOWN && (
              <button type="button" className={styles.link} onClick={() => setAllInputs(!allInputs)}>
                {allInputs ? "Show less" : `Show ${inputs.length - INPUTS_SHOWN} more`}
                <ChevronDown size={12} strokeWidth={2.5} style={{ rotate: allInputs ? "180deg" : undefined }} />
              </button>
            )}
          </Section>

          <Section title="Outputs">
            <div className={styles.listRow}>
              <span className={styles.listName}>{activity.product}</span>
              <span className={styles.listValue}>
                {activity.output[0]}
                <span className={styles.nodeUnit}>{activity.output[1]}</span>
              </span>
            </div>
            {model.consumers(activity.id).map((c) => (
              <button key={c.id} type="button" className={styles.listRow} onClick={() => onSelect(c.id)}>
                <span className={styles.listMuted}>Used by {c.name}</span>
                <span className={styles.listValue}>
                  <span className={styles.nodeEmissions}>{model.contribution(activity.id, c.id).toFixed(2)}</span>
                  <span className={styles.nodeUnit}>kgCO₂e</span>
                </span>
              </button>
            ))}
          </Section>

          <Section title="Metadata">
            <dl className={styles.meta}>
              <dt>Supplier</dt>
              <dd>{activity.supplier ? <Chip value={activity.supplier} /> : "Market average"}</dd>
              <dt>Supplier country</dt>
              <dd>{activity.country}</dd>
              <dt>Facility</dt>
              <dd>{activity.facility ? <Chip value={activity.facility} /> : "—"}</dd>
              <dt>Facility country</dt>
              <dd>{activity.facility ? activity.country : "—"}</dd>
              <dt>Direct emissions</dt>
              <dd className={styles.mono}>
                {activity.direct.toFixed(2)}
                <span className={styles.nodeUnit}>kgCO₂e</span>
              </dd>
            </dl>
          </Section>
        </div>
      )}
    </aside>
  )
}

/** The material page's header: breadcrumb, measurement, and the Overview and Production graph tabs */
function PageHeader({ page, onPage }: { page: Exclude<Page, "edit">; onPage: (page: Page) => void }) {
  return (
    <header className={styles.pageHeader}>
      <div className={styles.pageHeaderRow}>
        <div className={styles.breadcrumb}>
          <button type="button" className={styles.breadcrumbParent} onClick={() => onPage("overview")}>
            Materials
          </button>
          <Icon name="chevron-right" size={16} />
          <span className={styles.breadcrumbCurrent}>Xylitol</span>
        </div>
        <span className={styles.select}>
          <Icon name="check-circle" size={12} />
          2024 GHG Measurement
          <Icon name="caret-down" size={10} />
        </span>
      </div>
      <Tabs
        tabs={[
          ["overview", "Overview"],
          ["graph", "Production graph"],
        ]}
        active={page}
        onChange={onPage}
      />
    </header>
  )
}

const VARIANTS = [
  { name: "SD Acid Sanitary Cleaner - Sure 1.4L (138611)", cost: "$1.31/kg", emissions: "3.65 kgCO2e/kg" },
  { name: "Floor cleaner SD - Sure 1.4 L (138612)", cost: "$2.50/kg", emissions: "3.56 kgCO2e/kg" },
]
const PURCHASES = [80, 92, 65, 94, 86, 98, 115, 98, 71, 69, 90, 103]
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const LCA: [string, [string, string][]][] = [
  ["General Information", [["Per unit emissions", "1.74 kgCO2e"], ["Boundaries", "Cradle to gate"], ["A1 (Raw material)", "0.38473 kgCO2e"]]],
  ["Interpretation", [["Compliance Standards", "ISO 14044"], ["Peer Review Status", "Third-party reviewed"], ["Version", "1.2"]]],
  ["Inventory Data", [["Objective", "Product footprint"], ["Functional Unit", "1 kg xylitol"], ["System Boundaries", "Cradle to gate"]]],
]
const DETAILS: [string, [string, React.ReactNode][]][] = [
  ["Overview", [["Material", "Xylitol"], ["Material ID", "SRB123"], ["Unit", "kg"], ["Supplier", <Pill key="s">BUNZL CLEANING &amp; HYGIENE SUPPLIES (V0001640 - UK_005 Facility Services Ltd)</Pill>]]],
  ["Business activity", [["Units purchased", "2,000"], ["Cost per unit", "$1.29"], ["Total cost", "$2,580"], ["Purchase dates", "1/1/24 - 12/31/24"]]],
  ["Emissions factor", [["Source", <Pill key="f" icon="factor">AutoBOM</Pill>], ["Per unit emissions", "1.74 kgCO2e"], ["Boundaries", "Cradle to gate"], ["A1 (Raw material)", "0.38473 kgCO2e"], ["A2 (Transportation)", "0.58372 kgCO2e"]]],
]

/** The material's overview page, where the walkthrough starts */
function MaterialOverview() {
  return (
    <div className={styles.overview}>
      <div className={styles.overviewMain}>
        <Well title="Overview" action="Edit" icon="pencil">
          <div className={styles.stats}>
            {[
              ["$1.29", "Cost per kg"],
              ["4.56", "Emissions per unit"],
              ["3%", "Spend of supplier revenue"],
            ].map(([value, label]) => (
              <div key={label} className={styles.stat}>
                <span className={styles.statValue}>{value}</span>
                <span className={styles.statLabel}>{label}</span>
              </div>
            ))}
          </div>
        </Well>

        <Well title="Similar material variants" action="Compare" icon="commitment">
          <ul className={styles.variants}>
            {VARIANTS.map((variant) => (
              <li key={variant.name} className={styles.variant}>
                <span className={styles.variantIcon}>
                  <Icon name="object" size={12} />
                </span>
                <span className={styles.variantName}>{variant.name}</span>
                <span className={styles.variantFigure}>{variant.cost}</span>
                <span className={styles.variantFigure}>{variant.emissions}</span>
                <Button>
                  View
                  <Icon name="arrow-right" size={14} />
                </Button>
              </li>
            ))}
          </ul>
        </Well>

        <Well title="Purchase history" action="View in drilldown" icon="arrow-ne">
          <div className={styles.chart}>
            <div className={styles.chartAxis}>
              {["30,000", "20,000", "10,000"].map((tick) => (
                <span key={tick}>{tick}</span>
              ))}
            </div>
            <div className={styles.chartPlot}>
              {PURCHASES.map((height, i) => (
                <span key={MONTHS[i]} className={styles.chartColumn}>
                  <span className={styles.chartBar} style={{ height }} />
                </span>
              ))}
            </div>
            <div className={styles.chartMonths}>
              {MONTHS.map((month) => (
                <span key={month}>{month}</span>
              ))}
            </div>
          </div>
        </Well>

        <Well title="SRB_LCA_1">
          {LCA.map(([title, rows]) => (
            <div key={title} className={styles.lcaCard}>
              <span className={styles.lcaTitle}>{title}</span>
              <div>
                {rows.map(([label, value]) => (
                  <div key={label} className={styles.lcaRow}>
                    <span className={styles.lcaLabel}>{label}</span>
                    <span>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </Well>
      </div>

      <Well title="Details">
        <div className={styles.details}>
          <div className={styles.detailsIntro}>
            <span className={styles.detailsTitle}>Xylitol</span>
            <p className={styles.detailsDescription}>
              Diversey TASKI Sani SmartDose 4-in-1 washroom cleaner super-concentrate bottle. Formulated for professional use, this solution will quickly clean, descale,
              disinfect and deodorise all of your acid-resistant washroom surfaces. As such, this solution will make it easy for you to keep your washroom surfaces
              spotlessly clean, incredibly hygienic and smelling fresh at all times.
            </p>
          </div>
          {DETAILS.map(([title, rows]) => (
            <DetailsSection key={title} title={title} rows={rows} />
          ))}
        </div>
      </Well>
    </div>
  )
}

function DetailsSection({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
  const [open, setOpen] = useState(true)
  return (
    <div className={styles.detailsSection}>
      <button type="button" className={styles.detailsHead} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="chevron-down" size={12} />
        {title}
      </button>
      {open && (
        <dl className={styles.detailsRows}>
          {rows.map(([label, value]) => (
            <div key={label} className={styles.detailsRow}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

const COUNTRIES = ["Global", "United States", "Canada", "Mexico", "Brazil", "Germany", "China", "India"]
const RATES = ["100%", "98%", "95%", "90%", "85%"]
const UNITS = ["kg", "L", "kWh", "MJ", "tkm"]

/** The edit view's form: changes here show on the graph once it's regenerated, and stick once saved */
function AttributesForm({ activity, onEdit }: { activity: Activity; onEdit: (patch: Partial<Activity>) => void }) {
  const [amount, unit] = activity.output
  const [rate, rateUnit] = activity.rate ?? ["98%", unit]
  return (
    <div className={styles.form}>
      <FormSection title="Geographical">
        <Field label="Country">
          <Select value={activity.country} options={COUNTRIES} demo="country" onChange={(country) => onEdit({ country })} />
        </Field>
      </FormSection>

      <FormSection title="Output">
        <Field label="Output rate">
          <Select value={rate} options={RATES} onChange={(next) => onEdit({ rate: [next, rateUnit] })} />
          <Select value={rateUnit} options={UNITS} narrow onChange={(next) => onEdit({ rate: [rate, next] })} />
        </Field>
        <Field label="Output amount">
          <TextInput value={amount} onChange={(next) => onEdit({ output: [next, unit] })} />
          <Select value={unit} options={UNITS} narrow onChange={(next) => onEdit({ output: [amount, next] })} />
        </Field>
      </FormSection>

      <FormSection title={activity.market ? "Market" : "Supplier"}>
        {activity.supplier && (
          <Field label="Supplier">
            <TextInput value={activity.supplier[0]} suffix={activity.supplier[1]} onChange={(name) => onEdit({ supplier: [name, activity.supplier![1]] })} />
          </Field>
        )}
        {activity.facility && (
          <Field label="Facility">
            <TextInput value={activity.facility[0]} suffix={activity.facility[1]} onChange={(name) => onEdit({ facility: [name, activity.facility![1]] })} />
          </Field>
        )}
        <Field label={activity.market ? "Market location" : "Facility location"}>
          <TextInput value={activity.location} onChange={(location) => onEdit({ location })} />
        </Field>
      </FormSection>

      <div className={styles.formActions}>
        <Button block>Add input</Button>
        <Button block danger>
          Remove node
        </Button>
      </div>
    </div>
  )
}

const LOADER = "/design-systems/watershed/images/loader.gif"

/** Plays while the graph regenerates, then hands over to the review dialog */
function RegeneratingDialog({ onDone, onStop }: { onDone: () => void; onStop: () => void }) {
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    const id = window.setTimeout(() => done.current(), 2900)
    return () => window.clearTimeout(id)
  }, [])
  return (
    <Dialog
      title="Regenerating production graph"
      onClose={onStop}
      footer={
        <Button danger onClick={onStop}>
          Stop
        </Button>
      }
    >
      <div className={styles.regenBody}>
        <div className={styles.regenProgress}>
          <img src={LOADER} alt="" width={72} height={72} className={styles.regenLoader} />
          <span className={styles.regenTrack}>
            <span className={styles.regenFill} onAnimationEnd={onDone} />
          </span>
        </div>
        <p className={styles.regenText}>Applying changes to your production graph</p>
      </div>
    </Dialog>
  )
}

const bar = (x: number, y: number) => ({ x, y, cx: x + 20 })
const ROWS = { top: [120, 172, 224, 276, 328].map((x) => bar(x, 17)), mid: [172, 224].map((x) => bar(x, 59)), low: bar(224, 101) }
/** Down from one bar, across, and down into another, with rounded elbows */
function elbow(from: { cx: number; y: number }, to: { cx: number; y: number }) {
  const [y1, y2] = [from.y + 16, to.y]
  const bus = (y1 + y2) / 2
  const r = Math.max(0.01, Math.min(6, Math.abs(to.cx - from.cx) / 2))
  const s = Math.sign(to.cx - from.cx) || 1
  return `M${from.cx} ${y1} V${bus - r} Q${from.cx} ${bus} ${from.cx + s * r} ${bus} H${to.cx - s * r} Q${to.cx} ${bus} ${to.cx} ${bus + r} V${y2}`
}

function ReviewIntroDialog({ onContinue, onClose }: { onContinue: () => void; onClose: () => void }) {
  const { top, mid, low } = ROWS
  const links = [
    [top[0], mid[0]],
    [top[1], mid[0]],
    [top[2], mid[1]],
    [top[3], mid[1]],
    [mid[0], low],
    [mid[1], low],
  ]
  return (
    <Dialog
      title="Review AI edits"
      onClose={onClose}
      footer={
        <Button primary data-demo="continue" onClick={onContinue}>
          Continue
        </Button>
      }
    >
      <div className={styles.introBody}>
        <svg className={styles.introArt} viewBox="0 0 480 150" aria-hidden>
          {links.map(([from, to], i) => (
            <path key={i} d={elbow(from, to)} stroke="#e2e6ee" strokeWidth={2} fill="none" />
          ))}
          <path d={elbow(top[4], mid[1])} stroke="#c3cad8" strokeWidth={2.5} fill="none" />
          {[...top, ...mid, low].map((b, i) => (
            <rect key={i} x={b.x} y={b.y} width={40} height={16} rx={6} fill={i === 4 ? "#4082c4" : "#afd7ff"} />
          ))}
        </svg>
        <div className={styles.introText}>
          <span className={styles.introTitle}>Review suggested changes</span>
          <p>The changes you&apos;ve made to your production graph include further changes beyond yours to ensure accuracy. Review the suggestions at the next step.</p>
        </div>
      </div>
    </Dialog>
  )
}

type ChangeKind = "added" | "removed" | "edited"
const BADGE: Record<ChangeKind, string> = { added: "badge-add", removed: "badge-remove", edited: "badge-edit" }
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

function Badge({ kind }: { kind: ChangeKind }) {
  return (
    <span className={`${styles.badge} ${styles[kind]}`}>
      <Icon name={BADGE[kind]} size={7} />
    </span>
  )
}

/** The review's side panel: what the changes do to the product's emissions, and each suggestion to keep or drop */
function ReviewPanel({ suggestions, declined, before, after, onDecline }: { suggestions: Suggestion[]; declined: string[]; before: number; after: number; onDecline: (key: string, redraw: boolean) => void }) {
  const delta = after - before
  const signed = (value: string) => `${delta > 0 ? "+" : "-"} ${value}`
  return (
    <aside className={`${styles.panel} ${styles.panelOpen} ${styles.review}`}>
      <div className={`${styles.reviewSummary} ${delta > 0 ? styles.reviewWorse : ""}`}>
        <span>Change in product emissions:</span>
        <span className={styles.reviewFigure}>{signed(`${Math.abs(delta).toFixed(2)} kgCO2e`)}</span>
        <span>Total change to supply chain:</span>
        <span className={styles.reviewFigure}>{signed(`${Math.abs((delta / before) * 100).toFixed(2)}%`)}</span>
      </div>
      <div className={styles.reviewList}>
        {suggestions.length ? (
          suggestions.map((s, i) => <SuggestionCard key={s.id} suggestion={s} declined={declined} open={i === 0} onDecline={onDecline} />)
        ) : (
          <p className={styles.empty}>Nothing else needs to change.</p>
        )}
      </div>
    </aside>
  )
}

function SuggestionCard({ suggestion: s, declined, open: startOpen, onDecline }: { suggestion: Suggestion; declined: string[]; open: boolean; onDecline: (key: string, redraw: boolean) => void }) {
  const [open, setOpen] = useState(startOpen)
  const kept = (id: string) => !declined.includes(`${s.id}:${id}`)
  const added = s.added.filter(kept)
  const removed = s.removed.filter(kept)
  const counts: [ChangeKind, number][] = [
    ["added", added.length],
    ["removed", removed.length],
    ["edited", s.edited.length],
  ]
  const name = (id: string) => BASE.get(id)!.name
  return (
    <section className={styles.suggestion}>
      <button type="button" className={styles.suggestionHead} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={styles.suggestionTitle}>
          {s.title}
          {!open && (
            <span className={styles.counts}>
              {counts
                .filter(([, n]) => n)
                .map(([kind, n]) => (
                  <span key={kind} className={styles.count}>
                    {n}
                    <Badge kind={kind} />
                  </span>
                ))}
            </span>
          )}
        </span>
        <span className={styles.chevron}>
          <Icon name="chevron-down-14" size={14} />
        </span>
      </button>
      {open && (
        <>
          {added.length > 0 && (
            <ChangeGroup kind="added" title={`${plural(added.length, "node")} added`}>
              {added.map((id) => (
                <ChangeRow key={id} kind="added" name={name(id)} onDecline={() => onDecline(`${s.id}:${id}`, true)} />
              ))}
            </ChangeGroup>
          )}
          {removed.length > 0 && (
            <ChangeGroup kind="removed" title={`${plural(removed.length, "node")} removed`}>
              {removed.map((id) => (
                <ChangeRow key={id} kind="removed" name={name(id)} onDecline={() => onDecline(`${s.id}:${id}`, false)} />
              ))}
            </ChangeGroup>
          )}
          <ChangeGroup kind="edited" title={`${plural(s.edited.length, "node")} edited`}>
            {s.edited.map((e) => (
              <ChangeRow key={e.id} kind="edited" name={name(e.id)}>
                {e.changes.map(([label, from, to]) => (
                  <span key={label} className={styles.diff}>
                    <span className={styles.diffLabel}>{label}:</span>
                    <span className={styles.diffValue}>{from}</span>→<span className={styles.diffValue}>{to}</span>
                  </span>
                ))}
              </ChangeRow>
            ))}
          </ChangeGroup>
        </>
      )}
    </section>
  )
}

function ChangeGroup({ kind, title, children }: { kind: ChangeKind; title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <div className={`${styles.changeGroup} ${styles[kind]}`}>
      <button type="button" className={styles.changeHead} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={styles.changeBadge}>
          <Badge kind={kind} />
        </span>
        <span className={styles.changeTitle}>{title}</span>
        <span className={styles.chevron}>
          <Icon name="chevron-down-14" size={14} />
        </span>
      </button>
      {open && <ul className={styles.changeItems}>{children}</ul>}
    </div>
  )
}

function ChangeRow({ kind, name, onDecline, children }: { kind: ChangeKind; name: string; onDecline?: () => void; children?: React.ReactNode }) {
  return (
    <li className={styles.changeRow}>
      <span className={styles.changeDot}>
        <span className={styles[`${kind}Dot`]} />
      </span>
      <span className={styles.changeBody}>
        <span className={styles.changeName}>{name}</span>
        {children}
      </span>
      {onDecline && (
        <IconButton aria-label={`Don't ${kind === "added" ? "add" : "remove"} ${name}`} className={styles.decline} onClick={onDecline}>
          <Icon name="close-small" size={12} />
        </IconButton>
      )}
    </li>
  )
}

function ActivityTable({ model, focus, onSelect }: { model: Model; focus?: string; onSelect: (id: string) => void }) {
  const rows = [...model.chain()].map(model.get).sort((a, b) => model.total(b.id) - model.total(a.id))
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Activity</th>
            <th>Location</th>
            <th className={styles.numeric}>Output quantity</th>
            <th className={styles.numeric}>Cumulative emissions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((activity) => (
            <tr key={activity.id} className={activity.id === focus ? styles.rowSelected : undefined} onClick={() => onSelect(activity.id)}>
              <td>
                <span className={styles.tableName}>
                  <span className={styles.nodeIcon}>
                    <Icon name={activity.kind} size={12} />
                  </span>
                  {activity.name}
                </span>
              </td>
              <td className={styles.tableMuted}>{activity.location}</td>
              <td className={`${styles.numeric} ${styles.mono}`}>
                {activity.output[0]}
                <span className={styles.nodeUnit}>{activity.output[1]}</span>
              </td>
              <td className={`${styles.numeric} ${styles.mono}`}>
                <span className={styles.nodeEmissions}>{model.total(activity.id).toFixed(2)}</span>
                <span className={styles.nodeUnit}>kgCO₂e</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
