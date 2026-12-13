import type { Metadata, Viewport } from "next"
import { CaseStudyShell } from "../../../components/portfolio-page/case-study-shell"
import { listSections } from "../../../components/portfolio-page/to-markdown"
import { overview, overviewContent, slides } from "./content"
import { INDEX_PATH, OVERVIEW_PATH, author, markdownPath, projectMenu } from "../site"

export const metadata: Metadata = {
  title: `${author} — Portfolio`,
  description: overview.summary,
  alternates: { types: { "text/markdown": markdownPath(OVERVIEW_PATH) } },
}

export const viewport: Viewport = {
  themeColor: "#fcfcfb",
  colorScheme: "light",
}

export default function OverviewPage() {
  return (
    <CaseStudyShell
      name={overview.name}
      projects={projectMenu(OVERVIEW_PATH)}
      slides={slides}
      sections={listSections(overviewContent)}
      markdownHref={markdownPath(OVERVIEW_PATH)}
      indexHref={INDEX_PATH}
    >
      {overviewContent}
    </CaseStudyShell>
  )
}
