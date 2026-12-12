"use client"

import { Check, Copy, Terminal } from "lucide-react"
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
    <div className={styles.ovCode}>
      <Terminal className={styles.ovCodePrompt} aria-hidden />
      <code className={styles.ovCodeText}>
        <span className={styles.ovCodeProgram}>{program}</span> {args.join(" ")}
      </code>
      <button type="button" className={styles.ovCodeCopy} onClick={copy} aria-label={copied ? "Copied" : "Copy"}>
        {copied ? <Check /> : <Copy />}
      </button>
    </div>
  )
}
