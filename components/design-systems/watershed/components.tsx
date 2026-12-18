"use client"

import { type ButtonHTMLAttributes, type ReactNode, useState } from "react"
import styles from "./components.module.css"
import tokens from "./tokens.module.css"

/** Put on the root of anything drawn in Watershed's UI, so its components pick up Watershed's tokens */
export const theme = tokens.theme

const ICONS = "/design-systems/watershed/icons"

export function Icon({ name, size }: { name: string; size: number }) {
  return <img src={`${ICONS}/${name}.svg`} alt="" width={size} height={size} className={styles.icon} draggable={false} />
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { block?: boolean; danger?: boolean; primary?: boolean }

export function Button({ block, danger, primary, className, ...props }: ButtonProps) {
  const classes = [styles.button, block && styles.buttonBlock, danger && styles.buttonDanger, primary && styles.buttonPrimary, className]
  return <button type="button" className={classes.filter(Boolean).join(" ")} {...props} />
}

/** A modal over its nearest positioned ancestor, with a title bar, a body, and an optional footer of actions */
export function Dialog({ title, onClose, footer, children }: { title: string; onClose: () => void; footer?: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.dialogBackdrop}>
      <div className={styles.dialog} role="dialog" aria-modal aria-label={title}>
        <div className={styles.dialogHead}>
          <span className={styles.dialogTitle}>{title}</span>
          <IconButton aria-label="Close" className={styles.dialogClose} onClick={onClose}>
            <Icon name="close" size={14} />
          </IconButton>
        </div>
        {children}
        {footer && <div className={styles.dialogFoot}>{footer}</div>}
      </div>
    </div>
  )
}

export function IconButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { "aria-label": string }) {
  return <button type="button" className={[styles.iconButton, className].filter(Boolean).join(" ")} {...props} />
}

export function SegmentedControl<T extends string>({ label, options, value, onChange }: { label: string; options: [T, string, string][]; value: T; onChange: (value: T) => void }) {
  return (
    <div className={styles.segmented} role="tablist" aria-label={label}>
      {options.map(([id, text, icon]) => (
        <button key={id} type="button" role="tab" aria-selected={id === value} className={styles.segment} onClick={() => onChange(id)}>
          <Icon name={icon} size={14} />
          {text}
        </button>
      ))}
    </div>
  )
}

export function Tabs<T extends string>({ tabs, active, onChange }: { tabs: [T, string][]; active: T; onChange: (tab: T) => void }) {
  return (
    <div className={styles.tabs} role="tablist">
      {tabs.map(([id, label]) => (
        <button key={id} type="button" role="tab" aria-selected={id === active} className={styles.tab} data-demo={id} onClick={() => onChange(id)}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** A titled tray of cards, with an optional action on the right of its title */
export function Well({ title, action, icon, onAction, className, children }: { title: string; action?: string; icon?: string; onAction?: () => void; className?: string; children: ReactNode }) {
  return (
    <section className={[styles.well, className].filter(Boolean).join(" ")}>
      <div className={styles.wellHead}>
        <span className={styles.wellTitle}>{title}</span>
        {action && (
          <button type="button" className={styles.wellAction} onClick={onAction}>
            {action}
            {icon && <Icon name={icon} size={12} />}
          </button>
        )}
      </div>
      {children}
    </section>
  )
}

export function Pill({ icon, children }: { icon?: string; children: ReactNode }) {
  return (
    <span className={styles.pill}>
      {icon && <Icon name={icon} size={12} />}
      <span className={styles.pillText}>{children}</span>
    </span>
  )
}

/** A name and its id, the name truncating first */
export function Chip({ value: [name, id] }: { value: [string, string] }) {
  return (
    <span className={styles.chip} title={`${name} ${id}`}>
      <span className={styles.chipName}>{name}</span>
      <span className={styles.chipId}>{id}</span>
    </span>
  )
}

export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <section className={styles.formSection}>
      <button type="button" className={styles.formSectionHead} aria-expanded={open} onClick={() => setOpen(!open)}>
        {title}
        <span className={styles.formSectionChevron}>
          <Icon name="chevron-down" size={12} />
        </span>
      </button>
      {open && <div className={styles.formSectionBody}>{children}</div>}
    </section>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <span className={styles.fieldControls}>{children}</span>
    </label>
  )
}

export function Select({ value, options, onChange, narrow, demo }: { value: string; options: string[]; onChange: (value: string) => void; narrow?: boolean; demo?: string }) {
  return (
    <span data-field className={[styles.input, narrow && styles.inputNarrow].filter(Boolean).join(" ")}>
      <select value={value} data-demo={demo} onChange={(e) => onChange(e.target.value)}>
        {[...new Set([value, ...options])].map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      <span className={styles.inputCaret}>
        <Icon name="caret-down" size={10} />
      </span>
    </span>
  )
}

export function TextInput({ value, suffix, onChange }: { value: string; suffix?: string; onChange: (value: string) => void }) {
  return (
    <span data-field className={styles.input}>
      <input value={value} onChange={(e) => onChange(e.target.value)} />
      {suffix && <span className={styles.inputSuffix}>{suffix}</span>}
    </span>
  )
}
