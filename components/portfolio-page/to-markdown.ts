import { isValidElement, type ReactElement, type ReactNode } from "react"
import {
  A,
  AnnotatedFigure,
  ArticleHeader,
  BentoFigure,
  Brief,
  Card,
  CardGrid,
  DefinitionList,
  Figure,
  FootnoteRef,
  Footnotes,
  Mono,
  P,
  Pair,
  Placeholder,
  ProjectCard,
  ProjectList,
  Section,
  Subheading,
  Table,
} from "./article"
import { SteppedFigure } from "./stepped-figure"

/*
 * Converts a page's JSX into Markdown for agents, so the human page and the
 * agent version come from the same source and can't drift. Each article component maps
 * to plain Markdown: sections become headings, figures become their captions, and
 * decoration (margin notes, placeholders, layout grids) is dropped.
 */

type Props = Record<string, any>

function propsOf(node: ReactElement): Props {
  return node.props as Props
}

function absolute(href: string, baseUrl: string) {
  if (/^[a-z]+:/i.test(href) || href.startsWith("#")) return href
  return new URL(href, baseUrl).toString()
}

function cell(text: string) {
  return text.replace(/\|/g, "\\|")
}

function inline(node: ReactNode, baseUrl: string): string {
  if (node === null || node === undefined || typeof node === "boolean") return ""
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map((n) => inline(n, baseUrl)).join("")
  if (!isValidElement(node)) return ""

  const props = propsOf(node)
  const text = () => inline(props.children, baseUrl)
  switch (node.type) {
    case A:
      return props.href === "#" ? text() : `[${text()}](${absolute(props.href, baseUrl)})`
    case Mono:
      return `\`${text()}\``
    case FootnoteRef:
      return `[^${props.n}]`
    default:
      return text()
  }
}

function image(caption: ReactNode, baseUrl: string) {
  const text = inline(caption, baseUrl).trim()
  return text ? `[Image: ${text}]` : null
}

function blocks(node: ReactNode, baseUrl: string): string[] {
  if (node === null || node === undefined || typeof node === "boolean") return []
  if (typeof node === "string" || typeof node === "number") {
    const text = String(node).trim()
    return text ? [text] : []
  }
  if (Array.isArray(node)) return node.flatMap((n) => blocks(n, baseUrl))
  if (!isValidElement(node)) return []

  const props = propsOf(node)
  const children = () => blocks(props.children, baseUrl)
  const text = (value: ReactNode) => inline(value, baseUrl).trim()
  const notes = (list: { text: string }[] = []) => list.map((a) => a.text).join("; ")

  switch (node.type) {
    case ArticleHeader:
    case Placeholder:
      return []
    case Section:
      return [`## ${props.title}${props.meta ? ` (${props.meta})` : ""}`, ...children()]
    case Subheading:
      return [`### ${text(props.children)}`]
    case P:
      return [text(props.children)]
    case Figure:
    case BentoFigure:
    case Card: {
      const caption = image(props.caption, baseUrl)
      return caption ? [caption] : children()
    }
    case CardGrid: {
      const items = children().map((b) => `- ${b}`)
      return items.length ? [items.join("\n")] : []
    }
    case ProjectList: {
      const items = children().map((b) => `- ${b}`)
      return items.length ? [items.join("\n")] : []
    }
    case ProjectCard: {
      const meta = props.meta ? ` (${props.meta})` : ""
      if (props.href === "#") return [`${props.title}${meta}: ${text(props.summary)}`]
      // Every page has a Markdown version at `${path}.md`.
      const markdown = props.href.startsWith("/") ? ` Markdown: ${absolute(`${props.href}.md`, baseUrl)}` : ""
      return [`[${props.title}](${absolute(props.href, baseUrl)})${meta}: ${text(props.summary)}${markdown}`]
    }
    case Brief:
      return [`> ${props.label ? `${props.label}: ` : ""}${text(props.children)}`]
    case AnnotatedFigure:
      return [`[Image: ${props.label}${props.annotations?.length ? `. Callouts: ${notes(props.annotations)}` : ""}]`]
    case Pair: {
      const lines = [`- Before: ${notes(props.before) || "image"}`]
      if (props.after?.length) lines.push(`- After: ${notes(props.after)}`)
      return [`### ${props.title}`, ...(props.brief ? [`> ${props.brief}`] : []), lines.join("\n")]
    }
    case DefinitionList:
      return [
        (props.items as { term: ReactNode; body: ReactNode }[])
          .map((item) => `- **${text(item.term)}**: ${text(item.body)}`)
          .join("\n"),
      ]
    case Table: {
      const [a, b] = props.head as [string, string]
      const rows = (props.rows as [ReactNode, ReactNode][]).map((r) => `| ${cell(text(r[0]))} | ${cell(text(r[1]))} |`)
      return [[`| ${cell(a)} | ${cell(b)} |`, "| --- | --- |", ...rows].join("\n")]
    }
    case SteppedFigure:
      return [
        (props.steps as { label: string; caption: string }[])
          .map((s, i) => `${i + 1}. **${s.label}**: ${s.caption}`)
          .join("\n"),
      ]
    case Footnotes:
      return [(props.notes as ReactNode[]).map((n, i) => `[^${i + 1}]: ${text(n)}`).join("\n")]
    default:
      return children()
  }
}

/** A page's top-level sections, in order, as they appear in the rail. */
export function listSections(node: ReactNode): { id: string; title: string; depth?: number; heading?: string }[] {
  if (Array.isArray(node)) return node.flatMap(listSections)
  if (!isValidElement(node)) return []
  const props = propsOf(node)
  if (node.type === Section) return [{ id: props.id, title: props.title }, ...listSections(props.children)]
  if (node.type === Subheading) {
    if (!props.id || typeof props.children !== "string") return []
    return [{ id: props.id, title: props.label ?? props.children, depth: 1, heading: props.children }]
  }
  return listSections(props.children)
}

export function pageToMarkdown({
  content,
  title,
  summary,
  details,
  baseUrl,
  pagePath,
  indexPath,
}: {
  content: ReactNode
  title: string
  summary: string
  /** Shown as a short key/value list under the title. */
  details: Record<string, string>
  baseUrl: string
  pagePath: string
  indexPath: string
}) {
  const body = blocks(content, baseUrl)
  const header = [
    `# ${title}`,
    `> ${summary}`,
    [
      ...Object.entries(details).map(([k, v]) => `- ${k}: ${v}`),
      `- Web version: ${absolute(pagePath, baseUrl)}`,
      `- Site index for agents: ${absolute(indexPath, baseUrl)}`,
    ].join("\n"),
  ]
  if (body.some((b) => b.includes("[Image: "))) {
    header.push("Images are not included. Each one is described by its caption in square brackets.")
  }
  return [...header, ...body].join("\n\n") + "\n"
}
