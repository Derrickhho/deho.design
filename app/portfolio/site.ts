import type { ReactNode } from "react"
import type { ProjectLink } from "../../components/portfolio-page/project-menu"
import { pageToMarkdown } from "../../components/portfolio-page/to-markdown"
import { project as project1 } from "./project-1/content"

export const author = "Derrick Ho"

/** Every page also has a Markdown version at `${path}.md`. `middleware.ts` relies on that convention. */
export const OVERVIEW_PATH = "/portfolio/overview"
export const INDEX_PATH = "/llms.txt"

export const markdownPath = (path: string) => `${path}.md`

/** The pages in the menu under the page name. Project 2 has no page yet. */
const pages = [
  { label: "Overview", href: OVERVIEW_PATH },
  { label: project1.name, href: project1.path },
  { label: "Project 2", href: "#" },
]

export function projectMenu(currentPath: string): ProjectLink[] {
  return pages.map((p) => ({ ...p, current: p.href === currentPath }))
}

/** A page's Markdown version for agents, with links made absolute against the request. */
export function markdownResponse(
  request: Request,
  page: { path: string; title: string; summary: string; details: Record<string, string>; content: ReactNode },
) {
  const origin = new URL(request.url).origin
  const body = pageToMarkdown({
    content: page.content,
    title: page.title,
    summary: page.summary,
    details: page.details,
    baseUrl: origin,
    pagePath: page.path,
    indexPath: INDEX_PATH,
  })
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${origin}${page.path}>; rel="canonical", <${origin}${INDEX_PATH}>; rel="describedby"`,
      Vary: "Accept",
    },
  })
}
