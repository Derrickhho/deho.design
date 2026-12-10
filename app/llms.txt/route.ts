import portfolioJson from "../../content/portfolio.json"
import { author, paths, project } from "../portfolio/content"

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
    "Every case study is available as plain Markdown. Requesting a case study page with `Accept: text/markdown` returns the same Markdown.",
    "## Case studies",
    `- [${project.name}](${origin}${paths.markdown}): ${project.summary}`,
    "## Contact",
    contact.map((c) => `- [${c.content}](${c.url})`).join("\n"),
  ].join("\n\n")

  return new Response(body + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
}
