import portfolioJson from "../../content/portfolio.json"
import { overview } from "../portfolio/content"
import { project as project1 } from "../portfolio/project-1/content"
import { OVERVIEW_PATH, author, markdownPath } from "../portfolio/site"

type Block = { type: string; content?: string; items?: { content: string; url: string }[] }
type Node = { id: string; children?: Node[]; content?: { blocks: Block[] } }

function find(nodes: Node[], id: string): Node | undefined {
  for (const node of nodes) {
    if (node.id === id) return node
    const match = node.children && find(node.children, id)
    if (match) return match
  }
}

/** A site index for agents, following https://llmstxt.org. */
export function GET(request: Request) {
  const origin = new URL(request.url).origin
  const nodes = portfolioJson as Node[]
  const about = (find(nodes, "about-me")?.content?.blocks ?? [])
    .filter((b) => b.type === "paragraph" && b.content)
    .map((b) => b.content)
  const contact = (find(nodes, "contact-me")?.content?.blocks ?? []).flatMap((b) => b.items ?? [])

  const body = [
    `# ${author}`,
    `> Product designer. ${about[0] ?? ""}`.trim(),
    ...about.slice(1),
    "Every portfolio page is available as plain Markdown. Requesting a page with `Accept: text/markdown` returns the same Markdown.",
    "## Portfolio",
    [
      `- [Overview](${origin}${markdownPath(OVERVIEW_PATH)}): ${overview.summary} Lists all case studies.`,
      `- [${project1.name}](${origin}${markdownPath(project1.path)}): ${project1.summary}`,
    ].join("\n"),
    "## Contact",
    contact.map((c) => `- [${c.content}](${c.url})`).join("\n"),
  ].join("\n\n")

  return new Response(body + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
}
