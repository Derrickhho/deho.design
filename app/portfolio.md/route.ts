import { overview, overviewContent } from "../portfolio/content"
import { OVERVIEW_PATH, author, markdownResponse } from "../portfolio/site"

/** The portfolio overview as Markdown for agents. The page also serves this to `Accept: text/markdown`. */
export function GET(request: Request) {
  return markdownResponse(request, {
    path: OVERVIEW_PATH,
    title: `${author}: portfolio`,
    summary: overview.summary,
    details: { Author: author },
    content: overviewContent,
  })
}
