"use client"

import type React from "react"
import { useState } from "react"
import styles from "./portfolio-page.module.css"
import type { TocEntry } from "./use-sections"

/**
 * Shows the Markdown that agents get, as plain text. Each `## ` heading is matched, in order, to a
 * case study section so the rail and place-keeping work here too.
 */
export function AgentView({ href, text, sections }: { href: string; text: string | null; sections: TocEntry[] }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    if (!text) return
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div data-view="agent" className={styles.agentView}>
      <p className={styles.agentNote}>
        What AI agents read: this page as plain Markdown, served at{" "}
        <a href={href} className={styles.agentLink}>
          {href}
        </a>{" "}
        and to requests that ask for <code>text/markdown</code>.{" "}
        <button type="button" className={styles.agentCopy} onClick={copy} disabled={!text}>
          {copied ? "Copied" : "Copy"}
        </button>
      </p>
      <pre className={styles.agentText}>{text === null ? "Loading…" : withAnchors(text, sections)}</pre>
    </div>
  )
}

function withAnchors(text: string, sections: TocEntry[]) {
  let heading = 0
  const out: React.ReactNode[] = []
  let buffer = ""
  for (const line of text.split("\n")) {
    const section = line.startsWith("## ") ? sections[heading++] : undefined
    if (!section) {
      buffer += `${line}\n`
      continue
    }
    out.push(buffer)
    buffer = "\n"
    out.push(
      <span key={section.id} id={`agent-${section.id}`} data-toc-title={section.title} className={styles.agentHeading}>
        {line}
      </span>,
    )
  }
  out.push(buffer.replace(/\n$/, ""))
  return out
}
