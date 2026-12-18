"use client"

import { ChevronDown, ChevronLeft, Eye, Pencil, X } from "lucide-react"
import { type PointerEvent, type SyntheticEvent, useEffect, useMemo, useRef, useState } from "react"
import styles from "./watershed-graph.module.css"

/*
 * Watershed's production graph, at the Figma frame's own 1280 × 880, scaled to fit whatever box it's given.
 * Clicking a node focuses the graph on it: its inputs above, what it feeds below, and its details in a panel.
 */

const FRAME = { w: 1280, h: 880 }
/** The graph viewport: the frame less the nav, header, and toolbar */
const VIEWPORT = { w: 1226, h: 724 }
const PANEL_W = 360
const NODE = { w: 200, h: 123, gap: 16, row: 210 }
/** Room around the nodes for the widest edge stroke */
const EDGE_PAD = 24
const ZOOM = { step: 1.25, min: 0.35, max: 1.6 }
const ICONS = "/portfolio/overview/watershed"
const ROOT = "xylitol"

type Kind = "city" | "flash" | "object"
type Input = { id: string; qty: string; unit: string; kg: number }
type Activity = {
  id: string
  name: string
  product: string
  kind: Kind
  location: string
  country: string
  output: [string, string]
  /** The activity's own emissions, before its inputs */
  direct: number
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
    inputs: [input("sorbitol", "1.18", "kg", 3.12), input("hydrogen", "0.04", "kg", 0.86), input("grid", "2.1", "kWh", 0.71), input("gas", "6.2", "MJ", 0.48), input("packaging", "0.06", "kg", 0.19)],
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
]

const byId = new Map(ACTIVITIES.map((activity) => [activity.id, activity]))
const total = (activity: Activity) => activity.direct + (activity.inputs ?? []).reduce((sum, i) => sum + i.kg, 0)
const consumers = (id: string) => ACTIVITIES.filter((activity) => activity.inputs?.some((i) => i.id === id))
const contribution = (from: string, to: string) => byId.get(to)?.inputs?.find((i) => i.id === from)?.kg ?? 0
/** Inputs heaviest in the middle, lighter ones fanning out to either side, so what feeds them sits centred */
const centreOut = (ids: string[]) => ids.reduce<string[]>((row, id, i) => (i % 2 ? [id, ...row] : [...row, id]), [])
const byKg = (id: string) => centreOut([...(byId.get(id)!.inputs ?? [])].sort((a, b) => b.kg - a.kg).map((i) => i.id))

/**
 * The rows shown around a focused activity: its inputs above (and above them, the inputs of any input carrying
 * at least 30% of its emissions), and below, what it feeds and what those feed.
 */
function focusRows(focus: string) {
  const shown = new Set([focus])
  const take = (ids: string[]) => ids.filter((id) => !shown.has(id) && shown.add(id))

  const up1 = take(byKg(focus))
  const heavy = up1.filter((id) => contribution(id, focus) >= total(byId.get(focus)!) * 0.3)
  const up2 = take(heavy.flatMap(byKg)).slice(0, 7)

  const down: string[][] = []
  let last = [focus]
  for (let depth = 0; depth < 2; depth++) {
    const next = take([...new Set(last.flatMap((id) => consumers(id).map((c) => c.id)))])
    if (!next.length) break
    down.push(next)
    last = next
  }
  return { rows: [...(up2.length ? [up2] : []), ...(up1.length ? [up1] : []), [focus], ...down], focusRow: (up2.length ? 1 : 0) + (up1.length ? 1 : 0) }
}

/** Orders a row by where its neighbours sit in the row it connects to, so lines cross less */
function orderBy(row: string[], neighbours: string[], linked: (a: string, b: string) => boolean) {
  const centre = (id: string) => {
    const at = neighbours.map((n, i) => (linked(id, n) ? i : -1)).filter((i) => i >= 0)
    return at.length ? at.reduce((s, i) => s + i, 0) / at.length : neighbours.length / 2
  }
  return [...row].sort((a, b) => centre(a) - centre(b))
}

type Placed = { key: string; id: string; x: number; y: number }
/** The nodes on screen, and the one in focus. `fresh` when the whole graph was rebuilt rather than grown upwards. */
type Graph = { nodes: Placed[]; focus: string; fresh: boolean }

const feeds = (a: string, b: string) => contribution(a, b) > 0

/** A row of nodes centred on `centre`; keys carry the row so an activity can appear once per row */
function placeRow(ids: string[], centre: number, y: number): Placed[] {
  const width = ids.length * NODE.w + (ids.length - 1) * NODE.gap
  return ids.map((id, i) => ({ key: `${y}:${id}`, id, x: centre - width / 2 + i * (NODE.w + NODE.gap), y }))
}

/** A new graph around an activity: its inputs above, what it feeds below */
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

  const heavy = inputs.filter((id) => contribution(id, node.id) >= total(byId.get(node.id)!) * 0.3)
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
      .map((from) => ({ id: `${from.key}>${to.key}`, from, to, kg: contribution(from.id, to.id) })),
  )
}

/** Green → yellow → orange → red, by how much of the heaviest visible edge this one carries */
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
const PAD = { x: 40, top: 36, bottom: 96 }

function bounds(nodes: Placed[]) {
  const xs = nodes.map((n) => n.x)
  const ys = nodes.map((n) => n.y)
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) + NODE.w - Math.min(...xs), h: Math.max(...ys) + NODE.h - Math.min(...ys) }
}

/** Centres a box in the viewport, at no more than `most` zoom */
function frameBox(box: ReturnType<typeof bounds>, width: number, most = 1): View {
  const k = Math.max(ZOOM.min, Math.min(most, (width - PAD.x * 2) / box.w, (VIEWPORT.h - PAD.top - PAD.bottom) / box.h))
  const free = VIEWPORT.h - PAD.top - PAD.bottom - box.h * k
  return { k, x: (width - box.w * k) / 2 - box.x * k, y: PAD.top + Math.max(0, free / 2) - box.y * k }
}

const fitView = (nodes: Placed[], width: number) => frameBox(bounds(nodes), width)

/** Leaves the view alone if the focused node and everything above it are in sight; otherwise brings them in */
function follow(view: View, graph: Graph, width: number): View {
  const focus = graph.nodes.find((n) => n.key === graph.focus)!
  const box = bounds([focus, ...graph.nodes.filter((n) => n.y < focus.y)])
  const inSight =
    box.x * view.k + view.x >= PAD.x &&
    (box.x + box.w) * view.k + view.x <= width - PAD.x &&
    box.y * view.k + view.y >= PAD.top &&
    (box.y + box.h) * view.k + view.y <= VIEWPORT.h - PAD.bottom
  return inSight ? view : frameBox(box, width, view.k)
}

const NAV = ["nav-home", "nav-tasks", "nav-facilities", "nav-data", "nav-formulas", "nav-layers", "nav-chart", "nav-report", "nav-reductions", "nav-clean-power"]

function Icon({ name, size }: { name: string; size: number }) {
  return <img src={`${ICONS}/${name}.svg`} alt="" width={size} height={size} className={styles.icon} draggable={false} />
}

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

export function WatershedGraph() {
  const { ref, scale } = useFitScale()
  const [mode, setMode] = useState<"graph" | "table">("graph")
  const [{ graph, panelOpen }, setState] = useState(() => ({ graph: freshGraph(ROOT), panelOpen: false }))
  /** Each click's starting point, so clicking the selected node again steps back */
  const [history, setHistory] = useState<{ graph: Graph; panelOpen: boolean }[]>([])
  const edges = useMemo(() => graphEdges(graph.nodes), [graph])
  const focusNode = graph.nodes.find((n) => n.key === graph.focus)!
  const viewWidth = VIEWPORT.w - (panelOpen ? PANEL_W : 0)
  const [view, setView] = useState(() => fitView(graph.nodes, viewWidth))
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ x: number; y: number; view: typeof view; moved: boolean } | null>(null)
  /** Set when a pan ends, so the click that follows doesn't also select a node */
  const panned = useRef(false)

  useEffect(() => setView((was) => (graph.fresh ? fitView(graph.nodes, viewWidth) : follow(was, graph, viewWidth))), [graph, viewWidth])

  // Chrome sometimes skips repainting SVG content that overflows its box inside a transformed layer, so the
  // box covers every edge instead of relying on overflow
  const edgeBox = useMemo(() => {
    const box = bounds(graph.nodes)
    return { x: box.x - EDGE_PAD, y: box.y - EDGE_PAD, w: box.w + EDGE_PAD * 2, h: box.h + EDGE_PAD * 2 }
  }, [graph])
  const heaviest = Math.max(...edges.map((edge) => edge.kg), 0.01)
  const ranked = [...edges].sort((a, b) => a.kg - b.kg || a.id.localeCompare(b.id))
  const paths = ranked.map((edge, i) => ({
    ...edge,
    d: edgePath(edge.from, edge.to),
    color: heat(edge.kg / heaviest),
    width: 1.4 + (7.6 * i) / Math.max(1, ranked.length - 1),
  }))

  const go = (next: Graph) => {
    setHistory([...history, { graph, panelOpen }])
    setState({ graph: next, panelOpen: true })
  }
  const back = () => {
    setState(history.at(-1) ?? { graph: freshGraph(ROOT), panelOpen: false })
    setHistory(history.slice(0, -1))
  }
  const open = (key: string) => (panelOpen && key === graph.focus ? back() : go(growGraph(graph, key)))
  const setPanelOpen = (open: boolean) => setState({ graph, panelOpen: open })
  const reset = () => {
    setState({ graph: freshGraph(ROOT), panelOpen: false })
    setHistory([])
    setMode("graph")
  }

  /** Opens an activity by id: the copy next to the focus if there is one, any copy on screen, or a new graph */
  const select = (id: string) => {
    const copies = graph.nodes.filter((n) => n.id === id)
    const near = copies.find((n) => Math.abs(n.y - focusNode.y) === NODE.row) ?? copies[0]
    if (near) open(near.key)
    else go(freshGraph(id))
  }

  const zoom = (factor: number) =>
    setView((was) => {
      const k = Math.min(ZOOM.max, Math.max(ZOOM.min, was.k * factor))
      const cx = viewWidth / 2
      const cy = VIEWPORT.h / 2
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

  return (
    <div ref={ref} className={styles.fit} onClick={stop}>
      <div className={styles.frame} style={{ scale: scale || undefined, visibility: scale ? undefined : "hidden" }}>
        <nav className={styles.nav} aria-label="Watershed">
          <span className={styles.navLogo}>
            <img src={`${ICONS}/globe.svg`} alt="" width={20} height={20} className={styles.icon} />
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
          <header className={styles.header}>
            <div className={styles.headerTitle}>
              <ChevronLeft size={14} strokeWidth={2.25} />
              Edit production graph
            </div>
            <div className={styles.headerActions}>
              <button type="button" className={`${styles.button} ${styles.buttonCancel}`} onClick={reset}>
                Cancel
              </button>
              <button type="button" className={`${styles.button} ${styles.buttonSave}`} disabled>
                Save
              </button>
            </div>
          </header>

          <div className={styles.toolbar}>
            <div className={styles.segmented} role="tablist" aria-label="View">
              <button type="button" role="tab" aria-selected={mode === "table"} className={styles.segment} onClick={() => setMode("table")}>
                <Icon name="table" size={14} />
                Table
              </button>
              <button type="button" role="tab" aria-selected={mode === "graph"} className={styles.segment} onClick={() => setMode("graph")}>
                <Icon name="node" size={14} />
                Graph
              </button>
            </div>
            <button type="button" className={styles.outlineButton}>
              <Eye size={13} strokeWidth={2} />
              View options
            </button>
          </div>

          <div className={styles.body}>
            {mode === "graph" ? (
              <div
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
                      className={`${styles.node} ${node.key === graph.focus && panelOpen ? styles.nodeSelected : ""}`}
                      style={{ transform: `translate(${node.x}px, ${node.y}px)` }}
                      aria-pressed={node.key === graph.focus && panelOpen}
                      onClick={() => {
                        if (!panned.current) open(node.key)
                      }}
                    >
                      <NodeCard activity={byId.get(node.id)!} />
                    </button>
                  ))}
                </div>

                <div className={styles.controls} style={{ left: viewWidth / 2 }} onPointerDown={stop}>
                  <button type="button" className={styles.iconButton} aria-label="Zoom in" onClick={() => zoom(ZOOM.step)}>
                    <Icon name="zoom-in" size={14} />
                  </button>
                  <button type="button" className={styles.iconButton} aria-label="Zoom out" onClick={() => zoom(1 / ZOOM.step)}>
                    <Icon name="zoom-out" size={14} />
                  </button>
                  <button type="button" className={styles.iconButton} aria-label="Zoom to fit" onClick={() => setView(fitView(graph.nodes, viewWidth))}>
                    <Icon name="zoom-to-fit" size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <ActivityTable
                focus={panelOpen ? focusNode.id : undefined}
                onSelect={(id) => {
                  select(id)
                  setMode("graph")
                }}
              />
            )}

            <DetailPanel activity={byId.get(focusNode.id)!} open={panelOpen} onClose={() => setPanelOpen(false)} onSelect={select} />
          </div>
        </div>
      </div>
    </div>
  )
}

function NodeCard({ activity }: { activity: Activity }) {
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
            <span className={styles.nodeEmissions}>{total(activity).toFixed(2)}</span>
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

function DetailPanel({ activity, open, onClose, onSelect }: { activity: Activity; open: boolean; onClose: () => void; onSelect: (id: string) => void }) {
  const [more, setMore] = useState(false)
  const [allInputs, setAllInputs] = useState(false)
  useEffect(() => {
    setMore(false)
    setAllInputs(false)
  }, [activity.id])

  const inputs = activity.inputs ?? []
  const shown = allInputs ? inputs : inputs.slice(0, INPUTS_SHOWN)
  const description = activity.market
    ? `This is a market activity. Each market represents the consumption mix of a product in a given geography, connecting suppliers with consumers of the same product. Its emissions are the average of the ${activity.product.toLowerCase()} supplied in ${activity.location}.`
    : `This is a production activity. It turns its material inputs into ${activity.product.toLowerCase()} at a single facility, and its cumulative emissions add the facility's own ${activity.direct.toFixed(2)} kgCO₂e to everything it takes in.`

  return (
    <aside className={`${styles.panel} ${open ? styles.panelOpen : ""}`} aria-hidden={!open}>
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
                <span className={styles.listName}>{byId.get(i.id)!.name}</span>
                <span className={styles.listValue}>
                  {i.qty}
                  <span className={styles.nodeUnit}>{i.unit}</span>
                </span>
                <span className={styles.listValue}>
                  <span className={styles.nodeEmissions}>{i.kg.toFixed(2)}</span>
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
          {consumers(activity.id).map((c) => (
            <button key={c.id} type="button" className={styles.listRow} onClick={() => onSelect(c.id)}>
              <span className={styles.listMuted}>Used by {c.name}</span>
              <span className={styles.listValue}>
                <span className={styles.nodeEmissions}>{contribution(activity.id, c.id).toFixed(2)}</span>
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
    </aside>
  )
}

function Chip({ value: [name, id] }: { value: [string, string] }) {
  return (
    <span className={styles.chip} title={`${name} ${id}`}>
      <span className={styles.chipName}>{name}</span>
      <span className={styles.chipId}>{id}</span>
    </span>
  )
}

function ActivityTable({ focus, onSelect }: { focus?: string; onSelect: (id: string) => void }) {
  const rows = [...ACTIVITIES].sort((a, b) => total(b) - total(a))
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
                <span className={styles.nodeEmissions}>{total(activity).toFixed(2)}</span>
                <span className={styles.nodeUnit}>kgCO₂e</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
