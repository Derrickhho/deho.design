"use client"

import { type PointerEvent, type SyntheticEvent, useEffect, useMemo, useRef, useState } from "react"
import styles from "./watershed-graph.module.css"

/*
 * Watershed's production graph editor, rebuilt from the Figma frame at its own 1280 × 880 and scaled to fit
 * whatever box it's given. Click a node to trace where its emissions come from; drag to pan.
 */

const FRAME = { w: 1280, h: 880 }
/** The graph viewport: the frame less the nav, header, and toolbar */
const VIEWPORT = { w: 1226, h: 775 }
const NODE = { w: 200, h: 123, gap: 16 }
const DEFAULT_VIEW = { x: -197, y: -451, k: 1 }
const ZOOM = { step: 1.25, min: 0.4, max: 1.6 }
const ICONS = "/portfolio/overview/watershed"

type Kind = "city" | "flash" | "object"
type GraphNode = {
  id: string
  name: string
  location: string
  kind: Kind
  output: [string, string]
  emissions: number
  /** The node this one feeds into */
  to?: string
}

const ROOT = "xylitol"

const NODES: GraphNode[] = [
  { id: "geothermal", name: "Geothermal Energy Grid", location: "Global (GLO)", kind: "object", output: ["30", "kwH"], emissions: 1.23, to: "purification" },
  { id: "wind", name: "Wind Energy Network", location: "Global (GLO)", kind: "object", output: ["30", "kwH"], emissions: 1.11, to: "purification" },
  { id: "hydro", name: "Hydroelectric System", location: "Global (GLO)", kind: "object", output: ["30", "kwH"], emissions: 0.87, to: "purification" },
  { id: "solar", name: "Solar Power Grid", location: "Global (GLO)", kind: "object", output: ["30", "kwH"], emissions: 0.25, to: "purification" },
  { id: "agents", name: "Sorbitol processing agents", location: "International (INT)", kind: "object", output: ["1", "kg"], emissions: 0.05, to: "sorbitol" },
  { id: "purification", name: "Purification electricity", location: "Orlando, Florida, USA, 32801", kind: "city", output: ["120", "kwH"], emissions: 4.11, to: "sorbitol" },
  { id: "catalysts", name: "Sorbitol catalysts", location: "Rest of world (RoW)", kind: "object", output: ["1", "kg"], emissions: 0.06, to: "sorbitol" },
  { id: "ingredients", name: "Sorbitol ingredients", location: "Boulder, Colorado, USA, 80302", kind: "city", output: ["1", "kg"], emissions: 0.04, to: "sorbitol" },
  { id: "feedstock", name: "Sorbitol feedstock", location: "Austin, Texas, USA, 73301", kind: "city", output: ["1", "kg"], emissions: 0.03, to: "sorbitol" },
  { id: "raw", name: "Sorbitol raw materials", location: "Rest of world (RoW)", kind: "city", output: ["1", "kg"], emissions: 0.02, to: "sorbitol" },
  { id: "sorbitol", name: "Sorbitol production", location: "Little Rock, Arkansas, USA, 91273", kind: "city", output: ["4.21", "kg"], emissions: 4.51, to: ROOT },
  { id: "electricity", name: "Electricity", location: "Rest of world (RoW)", kind: "flash", output: ["29", "kwH"], emissions: 1.21, to: ROOT },
  { id: "gas", name: "Natural gas", location: "Rest of world (RoW)", kind: "flash", output: ["304", "kJ"], emissions: 0.26, to: ROOT },
  { id: ROOT, name: "Xylitol production", location: "Little Rock, Arkansas, USA, 91273", kind: "city", output: ["4.21", "kg"], emissions: 5.98 },
]

/** Rows top to bottom, with each row's top on the canvas */
const ROWS: [number, string[]][] = [
  [231, ["geothermal", "wind", "hydro", "solar"]],
  [473, ["agents", "purification", "catalysts", "ingredients", "feedstock", "raw"]],
  [715, ["sorbitol", "electricity", "gas"]],
  [957, [ROOT]],
]
const CANVAS_CENTER = 809.5

const byId = new Map(NODES.map((node) => [node.id, node]))
const position = new Map<string, { x: number; y: number }>()
for (const [top, ids] of ROWS) {
  const width = ids.length * NODE.w + (ids.length - 1) * NODE.gap
  ids.forEach((id, i) => position.set(id, { x: CANVAS_CENTER - width / 2 + i * (NODE.w + NODE.gap), y: top }))
}

/** Every node that feeds into `id`, directly or not, with `id` itself */
function upstream(id: string) {
  const found = new Set([id])
  for (let grew = true; grew; ) {
    grew = false
    for (const node of NODES) {
      if (node.to && found.has(node.to) && !found.has(node.id)) {
        found.add(node.id)
        grew = true
      }
    }
  }
  return found
}

const PINK = [255, 196, 196]
const RED = [255, 20, 20]

/**
 * A share of the selected node's emissions, as an edge's heat: gray below 5%, then pink deepening to red.
 * Opaque, so edges sharing a bus don't stack into a deeper red.
 */
function heat(share: number) {
  if (share < 0.05) return { color: "#c9ccd3", width: 2.5, order: 0 }
  const t = Math.min(1, (share - 0.05) / 0.7)
  const [r, g, b] = PINK.map((from, i) => Math.round(from + (RED[i] - from) * t))
  return { color: `rgb(${r}, ${g}, ${b})`, width: 4 + 8 * share, order: share }
}

/** Down from the child, along a shared bus, and down into the parent, with rounded elbows */
function edgePath(from: { x: number; y: number }, to: { x: number; y: number }) {
  const x1 = from.x + NODE.w / 2
  const y1 = from.y + NODE.h
  const x2 = to.x + NODE.w / 2
  const y2 = to.y
  const bus = (y1 + y2) / 2
  const dx = x2 - x1
  if (Math.abs(dx) < 1) return `M${x1} ${y1} V${y2}`
  const r = Math.min(20, Math.abs(dx) / 2, (y2 - y1) / 4)
  const s = Math.sign(dx)
  return `M${x1} ${y1} V${bus - r} Q${x1} ${bus} ${x1 + s * r} ${bus} H${x2 - s * r} Q${x2} ${bus} ${x2} ${bus + r} V${y2}`
}

function fitView() {
  const xs = [...position.values()].map((p) => p.x)
  const ys = [...position.values()].map((p) => p.y)
  const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) + NODE.w - Math.min(...xs), h: Math.max(...ys) + NODE.h - Math.min(...ys) }
  const pad = { x: 40, top: 32, bottom: 120 }
  const k = Math.min(1, (VIEWPORT.w - pad.x * 2) / box.w, (VIEWPORT.h - pad.top - pad.bottom) / box.h)
  return { k, x: (VIEWPORT.w - box.w * k) / 2 - box.x * k, y: pad.top - box.y * k }
}

const NAV: { icon?: string; y: number }[] = [
  { icon: "nav-home", y: 72 },
  { icon: "nav-tasks", y: 106 },
  { icon: "nav-facilities", y: 185 },
  { icon: "nav-data", y: 218 },
  { icon: "nav-formulas", y: 286 },
  { icon: "nav-layers", y: 398 },
  { icon: "nav-chart", y: 435 },
  { icon: "nav-report", y: 620 },
  { icon: "nav-reductions", y: 699 },
  { icon: "nav-clean-power", y: 734 },
]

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
  const [selected, setSelected] = useState(ROOT)
  const [view, setView] = useState(DEFAULT_VIEW)
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ x: number; y: number; view: typeof view; moved: boolean } | null>(null)
  /** Set when a pan ends, so the click that follows doesn't also select a node */
  const panned = useRef(false)

  const traced = useMemo(() => upstream(selected), [selected])
  const total = byId.get(selected)!.emissions

  const edges = useMemo(
    () =>
      NODES.filter((node) => node.to)
        .map((node) => {
          const inPath = traced.has(node.to!)
          return { id: node.id, d: edgePath(position.get(node.id)!, position.get(node.to!)!), inPath, ...heat(inPath ? node.emissions / total : 0) }
        })
        .sort((a, b) => a.order - b.order),
    [traced, total],
  )

  const zoom = (factor: number) =>
    setView((was) => {
      const k = Math.min(ZOOM.max, Math.max(ZOOM.min, was.k * factor))
      const cx = VIEWPORT.w / 2
      const cy = VIEWPORT.h / 2
      return { k, x: cx - ((cx - was.x) * k) / was.k, y: cy - ((cy - was.y) * k) / was.k }
    })

  const select = (id: string) => setSelected((was) => (was === id && id !== ROOT ? ROOT : id))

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
          {NAV.map(({ icon, y }) => (
            <span key={icon} className={styles.navItem} style={{ top: y - 16 }}>
              <Icon name={icon!} size={14} />
            </span>
          ))}
        </nav>

        <div className={styles.main}>
          <header className={styles.header}>
            <div className={styles.headerTitle}>
              <span className={styles.headerBack}>
                <Icon name="chevron-left" size={12} />
              </span>
              Edit production graph
            </div>
            <div className={styles.headerActions}>
              <button
                type="button"
                className={`${styles.button} ${styles.buttonCancel}`}
                onClick={() => {
                  setSelected(ROOT)
                  setView(DEFAULT_VIEW)
                  setMode("graph")
                }}
              >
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
              <Icon name="view" size={14} />
              View options
            </button>
          </div>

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
                <svg className={styles.edges} width={1619} height={1311} aria-hidden>
                  {edges.map((edge) => (
                    <path key={edge.id} d={edge.d} stroke={edge.color} strokeWidth={edge.width} opacity={edge.inPath ? 1 : 0.6} />
                  ))}
                </svg>
                {NODES.map((node) => {
                  const at = position.get(node.id)!
                  return (
                    <button
                      key={node.id}
                      type="button"
                      className={`${styles.node} ${node.id === selected && selected !== ROOT ? styles.nodeSelected : ""} ${traced.has(node.id) ? "" : styles.nodeDimmed}`}
                      style={{ left: at.x, top: at.y }}
                      aria-pressed={node.id === selected}
                      onClick={() => {
                        if (!panned.current) select(node.id)
                      }}
                    >
                      <NodeCard node={node} />
                    </button>
                  )
                })}
              </div>

              <div className={styles.controls} onPointerDown={stop}>
                <button type="button" className={styles.outlineButton}>
                  <Icon name="ai" size={14} />
                  Describe changes to entire graph
                </button>
                <span className={styles.controlsDivider} />
                <div className={styles.zoomButtons}>
                  <button type="button" className={styles.iconButton} aria-label="Zoom in" onClick={() => zoom(ZOOM.step)}>
                    <Icon name="zoom-in" size={14} />
                  </button>
                  <button type="button" className={styles.iconButton} aria-label="Zoom out" onClick={() => zoom(1 / ZOOM.step)}>
                    <Icon name="zoom-out" size={14} />
                  </button>
                  <button type="button" className={styles.iconButton} aria-label="Zoom to fit" onClick={() => setView(fitView())}>
                    <Icon name="zoom-to-fit" size={14} />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <EmissionsTable
              selected={selected}
              onSelect={(id) => {
                setSelected(id)
                setMode("graph")
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}

function NodeCard({ node }: { node: GraphNode }) {
  return (
    <>
      <span className={styles.nodeHead}>
        <span className={styles.nodeTitle}>
          <span className={styles.nodeIcon}>
            <Icon name={node.kind} size={12} />
          </span>
          <span className={styles.nodeName}>{node.name}</span>
        </span>
        <span className={styles.nodeLocation}>{node.location}</span>
      </span>
      <span className={styles.nodeBody}>
        <span className={styles.nodeRow}>
          <span className={styles.nodeLabel}>Output quantity</span>
          <span className={styles.nodeValue}>
            {node.output[0]}
            <span className={styles.nodeUnit}>{node.output[1]}</span>
          </span>
        </span>
        <span className={styles.nodeRow}>
          <span className={styles.nodeLabel}>Cumulative emissions</span>
          <span className={styles.nodeValue}>
            <span className={styles.nodeEmissions}>{node.emissions.toFixed(2)}</span>
            <span className={styles.nodeUnit}>kgCO₂e</span>
          </span>
        </span>
      </span>
    </>
  )
}

function EmissionsTable({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  const rows = [...NODES].sort((a, b) => b.emissions - a.emissions)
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
          {rows.map((node) => (
            <tr key={node.id} className={node.id === selected ? styles.rowSelected : undefined} onClick={() => onSelect(node.id)}>
              <td>
                <span className={styles.tableName}>
                  <span className={styles.nodeIcon}>
                    <Icon name={node.kind} size={12} />
                  </span>
                  {node.name}
                </span>
              </td>
              <td className={styles.tableMuted}>{node.location}</td>
              <td className={`${styles.numeric} ${styles.mono}`}>
                {node.output[0]}
                <span className={styles.nodeUnit}>{node.output[1]}</span>
              </td>
              <td className={`${styles.numeric} ${styles.mono}`}>
                <span className={styles.nodeEmissions}>{node.emissions.toFixed(2)}</span>
                <span className={styles.nodeUnit}>kgCO₂e</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
