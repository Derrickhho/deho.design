import type { Metadata, Viewport } from "next"
import { CaseStudyShell } from "../../components/portfolio-page/case-study-shell"
import { listSections } from "../../components/portfolio-page/to-markdown"
import { author, caseStudy, paths, project, slides } from "./content"

export const metadata: Metadata = {
  title: `${project.name} — ${author}`,
  description: project.summary,
  alternates: { types: { "text/markdown": paths.markdown } },
}

export const viewport: Viewport = {
  themeColor: "#fcfcfb",
  colorScheme: "light",
}

const HOME = "/"

export default function CaseStudyPage() {
  return (
    <CaseStudyShell
      name={project.name}
      home={HOME}
      slides={slides}
      sections={listSections(caseStudy)}
      markdownHref={paths.markdown}
      indexHref={paths.index}
    >
      {caseStudy}
    </CaseStudyShell>
  )
}
