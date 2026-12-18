"use client"

import { Check, ChevronDown, ChevronLeft, Factory, Minus, Plus, X, Zap } from "lucide-react"
import { useState } from "react"
import { Bar, Button, Count, Menu, Popover, Roll, Spinner, Stage, Window, type Act } from "../stageshow/kit"
import "./watershed-stage.css"

// Watershed, as a stageshow scene: one supplier edit, and the product's footprint follows.
// Context: a production graph is open for editing, Natural gas selected in the side panel.
// 1. The pointer opens Country and picks United States; the node's location rolls to match and it marks as edited.
// 2. Regenerate with changes wakes up; the pointer clicks it and it works for a beat.
// 3. Payoff: Natural gas and then Xylitol production roll to their lower emissions, and Xylitol washes once.
// Plays once when it scrolls into view; Replay in the host is the reset.
// Not shown on the portfolio. To use it, render <WatershedStage /> inside a `position: relative` figure.
//
// Real strings: the title, the three node names, Country and its options, the button, the emissions.
// Everything else on the graph and the panel is placeholder.

type S = {
  menu: boolean
  country: number
  regen: "off" | "ready" | "busy"
  gas: number
  total: number
  wash: boolean
}

const COUNTRIES = ["Global", "United States", "Canada", "Brazil"]
const LOCATIONS = ["Rest of world (RoW)", "United States (US)"]
const US = 1

const initial: S = { menu: false, country: 0, regen: "off", gas: 1.5, total: 4.82, wash: false }
const poster: S = { ...initial, country: US, gas: 1.12, total: 4.47 }

const kg = (n: number) => n.toFixed(2)

async function script(a: Act<S>) {
  await a.wait(1000)
  await a.move({ at: "country", x: 0.86, y: 0.5 })
  await a.wait(150)
  await a.click({ at: "country", x: 0.86, y: 0.5 })
  await a.set({ menu: true })
  await a.wait(450)
  await a.move({ at: "opt-us", x: 0.82, y: 0.5 })
  await a.wait(350)
  await a.click({ at: "opt-us", x: 0.82, y: 0.5 })
  a.put({ country: US })
  await a.wait(160)
  await a.set({ menu: false })
  await a.wait(250)
  a.put({ regen: "ready" })
  await a.wait(900)
  await a.move({ at: "regen", x: 0.84, y: 0.5 })
  await a.wait(150)
  await a.click({ at: "regen", x: 0.84, y: 0.5 })
  a.put({ regen: "busy" })
  await a.wait(1400)
  a.put({ regen: "off", gas: 1.12, total: 4.47, wash: true })
  await a.wait(1000)
  a.put({ wash: false })
  await a.wait(2600)
}

/** The Watershed graph edit, filmed with stageshow. `key` on it is the replay. */
function Scene() {
  return (
    <Stage<S>
      width={660}
      height={480}
      compact={{ below: 420, width: 358, height: 460 }}
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      greys="cool"
      cursor={{ at: { wide: { x: 560, y: 430 }, compact: { x: 300, y: 420 } }, ripple: true }}
      className="wsd"
    >
      {(s, rect, layout) => {
        const compact = layout === "compact"
        const country = rect("country")
        return (
          <>
          <Window url="dashboard.watershed.com" urlShape="pill" className="wsd-win">
            <div className="wsd-app">
              <div className="wsd-header">
                <span className="wsd-title">
                  <ChevronLeft size={16} strokeWidth={2} />
                  Edit production graph
                </span>
                <span className="wsd-actions">
                  <span className="wsd-ghost">
                    <Bar w={40} h={6} tone={1} />
                  </span>
                  <span className="wsd-save">
                    <Bar w={28} h={6} tone={1} />
                  </span>
                </span>
              </div>

              <div className="wsd-body">
                <div className="wsd-canvas">
                  <svg className="wsd-edges" aria-hidden>
                    <path d={compact ? "M83 120 V150" : "M93 120 C93 142 171 142 171 164"} />
                    {!compact && <path d="M253 120 C253 142 175 142 175 164" />}
                  </svg>

                  <Node
                    className="wsd-node--gas"
                    icon={<Zap size={12} strokeWidth={2} />}
                    name="Natural gas"
                    location={<Roll delay={120}>{LOCATIONS[s.country === US ? 1 : 0]}</Roll>}
                    value={s.gas}
                    edited={s.country === US}
                  />
                  {!compact && (
                    <span className="wsd-node wsd-node--filler" aria-hidden>
                      <span className="wsd-node-head">
                        <Bar w={84} h={7} tone={3} />
                        <Bar w={112} h={6} tone={2} />
                      </span>
                      <span className="wsd-node-body">
                        <Bar w={60} h={6} tone={2} />
                        <Bar w={36} h={6} tone={3} />
                      </span>
                    </span>
                  )}
                  <Node
                    className="wsd-node--root"
                    icon={<Factory size={12} strokeWidth={2} />}
                    name="Xylitol production"
                    location="Little Rock, Arkansas, USA"
                    value={s.total}
                    wash={s.wash}
                  />

                  <div className="wsd-controls">
                    {!compact && (
                      <>
                        <span className="wsd-zoom">
                          <Minus size={14} />
                        </span>
                        <span className="wsd-zoom">
                          <Plus size={14} />
                        </span>
                        <span className="wsd-divider" />
                      </>
                    )}
                    <Button
                      variant="primary"
                      size="large"
                      className="wsd-regen"
                      data-target="regen"
                      data-cursor={s.regen === "ready" ? "hand" : undefined}
                      data-off={s.regen === "off" || undefined}
                      icon={s.regen === "busy" ? <Spinner size={13} /> : undefined}
                    >
                      {s.regen === "busy" ? "Regenerating" : compact ? "Regenerate" : "Regenerate with changes"}
                    </Button>
                  </div>
                </div>

                <aside className="wsd-panel">
                  <div className="wsd-panel-head">
                    <span className="wsd-panel-title">
                      <Zap size={12} strokeWidth={2} />
                      Natural gas
                    </span>
                    <X size={14} className="wsd-panel-close" />
                  </div>
                  <div className="wsd-panel-body">
                    <div className="wsd-label">
                      <Bar w={46} h={6} tone={2} />
                    </div>
                    <div className="wsd-input">
                      <Bar w={compact ? 64 : 92} h={6} tone={3} />
                    </div>
                    <div className="wsd-label wsd-label--real">Country</div>
                    <div className="wsd-input wsd-select" data-target="country" data-cursor="hand" data-open={s.menu || undefined}>
                      <Roll variant="fade">{COUNTRIES[s.country]}</Roll>
                      <ChevronDown size={14} className="wsd-chevron" />
                    </div>
                    <div className="wsd-label">
                      <Bar w={64} h={6} tone={2} />
                    </div>
                    <div className="wsd-input">
                      <Bar w={compact ? 52 : 76} h={6} tone={3} />
                    </div>
                    <div className="wsd-label">
                      <Bar w={38} h={6} tone={2} />
                    </div>
                    <div className="wsd-input">
                      <Bar w={compact ? 44 : 58} h={6} tone={3} />
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          </Window>
          <Popover
            show={s.menu}
            className="wsd-menu"
            style={{ left: country.x, top: country.y + country.height + 4, width: country.width }}
          >
            <Menu
              items={COUNTRIES.map((c, i) => (
                <span key={c} className="wsd-option" data-cursor="hand">
                  {c}
                  {i === s.country && <Check size={13} strokeWidth={2.25} className="wsd-tick" />}
                </span>
              ))}
              targets={COUNTRIES.map((_, i) => (i === US ? "opt-us" : undefined))}
            />
          </Popover>
          </>
        )
      }}
    </Stage>
  )
}

function Node({
  className,
  icon,
  name,
  location,
  value,
  edited,
  wash,
}: {
  className: string
  icon: React.ReactNode
  name: string
  location: React.ReactNode
  value: number
  edited?: boolean
  wash?: boolean
}) {
  return (
    <span className={`wsd-node ${className}`} data-edited={edited || undefined} data-wash={wash || undefined}>
      <span className="wsd-node-head">
        <span className="wsd-node-name">
          <span className="wsd-node-icon">{icon}</span>
          {name}
        </span>
        <span className="wsd-node-location">{location}</span>
      </span>
      <span className="wsd-node-body">
        <span className="wsd-node-label">Cumulative emissions</span>
        <span className="wsd-node-value">
          <Count value={value} format={kg} duration={800} />
          <span className="wsd-node-unit">kgCO₂e</span>
        </span>
      </span>
    </span>
  )
}

export function WatershedStage() {
  const [run, setRun] = useState(0)
  return (
    <>
      <Scene key={run} />
      <button type="button" className="wsd-replay" onClick={() => setRun((n) => n + 1)} aria-label="Replay the Watershed demo">
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2.75 8a5.25 5.25 0 1 0 1.6-3.77" />
          <path d="M2.5 2.5v2.75h2.75" />
        </svg>
        <span>Replay</span>
      </button>
    </>
  )
}
