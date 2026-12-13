"use client"

import { IconAiBotHead, IconFileText, IconSlidesWide } from "@central-icons-react/round-outlined-radius-2-stroke-2"
import styles from "./portfolio-page.module.css"

export type ViewMode = "case-study" | "presentation" | "agent"

const MODES: { mode: ViewMode; label: string; Icon: typeof IconFileText }[] = [
  { mode: "case-study", label: "Case study", Icon: IconFileText },
  { mode: "presentation", label: "Presentation", Icon: IconSlidesWide },
  { mode: "agent", label: "Agent (plain Markdown)", Icon: IconAiBotHead },
]

export function ModeToggle({ mode, onChange }: { mode: ViewMode; onChange: (mode: ViewMode) => void }) {
  return (
    <div className={styles.modeToggle} role="group" aria-label="View">
      {MODES.map(({ mode: m, label, Icon }) => (
        <button
          key={m}
          type="button"
          className={`${styles.modeButton} ${m === mode ? styles.modeButtonActive : ""}`}
          aria-pressed={m === mode}
          aria-label={label}
          title={label}
          onClick={() => onChange(m)}
        >
          <Icon size={14} />
        </button>
      ))}
    </div>
  )
}
