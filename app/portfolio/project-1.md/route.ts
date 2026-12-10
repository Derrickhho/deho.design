import { caseStudy, project } from "../project-1/content"
import { author, markdownResponse } from "../site"

/** Project 1 as Markdown for agents. The page also serves this to `Accept: text/markdown`. */
export function GET(request: Request) {
  return markdownResponse(request, {
    path: project.path,
    title: project.name,
    summary: project.summary,
    details: { Author: author, Company: project.company, Year: project.year },
    content: caseStudy,
  })
}
