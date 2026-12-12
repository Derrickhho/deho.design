import { overview, overviewContent } from "../overview/content"
import { OVERVIEW_PATH, author, markdownResponse } from "../site"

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
