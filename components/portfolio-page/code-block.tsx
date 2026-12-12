"use client"

import { ArrowUpRight, Copy, ShoppingCart, Terminal } from "lucide-react"
import type React from "react"
import { useState } from "react"
import styles from "./portfolio-page.module.css"

/** A one-line shell command with a copy button; the command name is tinted apart from its arguments. */
export function CodeBlock({ command }: { command: string }) {
  const [copied, setCopied] = useState(false)
  const [program, ...args] = command.split(" ")

  async function copy(e: React.MouseEvent) {
    // In fullscreen a click on the slide turns it
    e.stopPropagation()
    await navigator.clipboard.writeText(command)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <button type="button" className={styles.ovCode} data-copied={copied || undefined} aria-label={copied ? `Copied ${command}` : `Copy ${command}`} onClick={copy}>
      <Terminal className={styles.ovCodePrompt} aria-hidden />
      <code className={styles.ovCodeText}>
        <span className={styles.ovCodeProgram}>{program}</span> {args.join(" ")}
      </code>
      <span className={styles.ovCodeAction}>
        <span className={styles.ovCodeActionLabel}>{copied ? "Copied" : "Copy to clipboard"}</span>
        <Copy aria-hidden />
      </span>
    </button>
  )
}

/** The same bar for a project sold in a shop. Hovering shows an arrow and "Shop". */
export function ShopNote({ note, href }: { note: string; href: string }) {
  return (
    <a className={styles.ovCode} href={href} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
      <ShoppingCart className={styles.ovNoteIcon} aria-hidden />
      <span className={styles.ovNoteText}>{note}</span>
      <span className={styles.ovCodeAction}>
        <span className={styles.ovCodeActionLabel}>Shop</span>
        <ArrowUpRight aria-hidden />
      </span>
    </a>
  )
}
