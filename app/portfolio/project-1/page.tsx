import type { Metadata, Viewport } from "next"
import { CaseStudyShell } from "../../../components/portfolio-page/case-study-shell"
import { listSections } from "../../../components/portfolio-page/to-markdown"
import { INDEX_PATH, author, markdownPath, projectMenu } from "../site"
import { caseStudy, project, slides } from "./content"

export const metadata: Metadata = {
  title: `${project.name} — ${author}`,
  description: project.summary,
  alternates: { types: { "text/markdown": markdownPath(project.path) } },
}

export const viewport: Viewport = {
  themeColor: "#fcfcfb",
  colorScheme: "light",
}

export default function Project1Page() {
  return (
    <CaseStudyShell
      name={project.name}
      projects={projectMenu(project.path)}
      slides={slides}
      sections={listSections(caseStudy)}
      markdownHref={markdownPath(project.path)}
      indexHref={INDEX_PATH}
    >
      {caseStudy}
    </CaseStudyShell>
  )
}
