import { NextResponse, type NextRequest } from "next/server"

const INDEX = "/llms.txt"
const OVERVIEW = "/portfolio/overview"

/** The q-value the Accept header gives `type`, using the most specific range that matches it. */
function quality(accept: string, type: string) {
  const [major] = type.split("/")
  let best = { specificity: -1, q: 0 }
  for (const part of accept.split(",")) {
    const [range, ...params] = part.trim().toLowerCase().split(";")
    const specificity = range === type ? 2 : range === `${major}/*` ? 1 : range === "*/*" ? 0 : -1
    if (specificity <= best.specificity) continue
    const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="))
    best = { specificity, q: q ? Number.parseFloat(q.slice(2)) || 0 : 1 }
  }
  return best.q
}

/**
 * Markdown only when the client names it explicitly and ranks it at least as high as HTML,
 * so browsers and `*\/*` clients keep getting the page.
 */
function wantsMarkdown(accept: string | null) {
  if (!accept || !/(^|,)\s*text\/markdown/i.test(accept)) return false
  const markdown = quality(accept, "text/markdown")
  return markdown > 0 && markdown >= quality(accept, "text/html")
}

/** Every portfolio page has a Markdown version at `${path}.md`. */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname.replace(/\/$/, "") === "/portfolio") {
    const url = request.nextUrl.clone()
    url.pathname = OVERVIEW
    return NextResponse.redirect(url)
  }
  if (pathname.includes(".")) return NextResponse.next()
  const markdown = `${pathname.replace(/\/$/, "")}.md`
  if (wantsMarkdown(request.headers.get("accept"))) {
    return NextResponse.rewrite(new URL(markdown, request.url))
  }
  const response = NextResponse.next()
  response.headers.set("Vary", "Accept")
  response.headers.set("Link", `<${markdown}>; rel="alternate"; type="text/markdown", <${INDEX}>; rel="describedby"`)
  return response
}

export const config = { matcher: ["/portfolio/:path*"] }
