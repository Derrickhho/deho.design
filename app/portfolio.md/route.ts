import { caseStudyToMarkdown } from "../../components/portfolio-page/to-markdown"
import { author, caseStudy, paths, project } from "../portfolio/content"

/** The case study as Markdown for agents. `/portfolio` also serves this to `Accept: text/markdown`. */
export function GET(request: Request) {
  const origin = new URL(request.url).origin
  const body = caseStudyToMarkdown({
    content: caseStudy,
    title: project.name,
    summary: project.summary,
    details: { Author: author, Company: project.company, Year: project.year },
    baseUrl: origin,
    pagePath: paths.page,
    indexPath: paths.index,
  })
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${origin}${paths.page}>; rel="canonical", <${origin}${paths.index}>; rel="describedby"`,
      Vary: "Accept",
    },
  })
}
