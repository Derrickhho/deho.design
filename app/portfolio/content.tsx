import {
  A,
  ArticleHeader,
  DefinitionList,
  P,
  ProjectCard,
  ProjectList,
  Section,
} from "../../components/portfolio-page/article"
import type { SlideData } from "../../components/portfolio-page/deck"
import { ListSlide, TitleSlide, VisualSlide } from "../../components/portfolio-page/slides"
import { project as project1 } from "./project-1/content"
import { author } from "./site"

export const overview = {
  name: "Overview",
  summary: "Product designer leading the Core Agent experience at Harvey in SF.",
}

const project2 = {
  name: "Project 2",
  href: "#",
  meta: "Company, Year",
  summary: "One line on what this project is and why it mattered.",
}

const experience = [
  { company: "Harvey", href: "https://harvey.ai", work: "Leading the Core Agent experience." },
  { company: "Watershed", href: "https://watershed.com", work: "Learned about climate." },
  { company: "Common Room", href: "https://commonroom.io", work: "Launched from stealth." },
  { company: "Robinhood", href: "https://robinhood.com", work: "Scaled through Gamestop and an IPO." },
  { company: "Dropbox", href: "https://dropbox.com", work: "Designed delightful experiences with Dropbox Paper." },
]

const contact = [
  { label: "Email", text: "derrickhho@gmail.com", href: "mailto:derrickhho@gmail.com" },
  { label: "LinkedIn", text: "/in/derrickhho", href: "https://linkedin.com/in/derrickhho" },
  { label: "Twitter", text: "@derrickhho", href: "https://x.com/derrickhho" },
]

export const slides: SlideData[] = [
  {
    id: "intro",
    title: "Intro",
    content: <TitleSlide eyebrow="Portfolio" title={author} subtitle={overview.summary} />,
  },
  {
    id: "project-1",
    title: project1.name,
    section: "work",
    content: <VisualSlide label={project1.name} caption={project1.summary} />,
  },
  {
    id: "project-2",
    title: project2.name,
    content: <VisualSlide label={project2.name} caption={project2.summary} />,
  },
  {
    id: "experience",
    title: "Experience",
    section: "experience",
    content: <ListSlide label="Experience" items={experience.map((e) => e.company)} />,
  },
  {
    id: "contact",
    title: "Contact",
    section: "contact",
    content: <ListSlide label="Contact" items={contact.map((c) => c.text)} />,
  },
]

/** The overview page. Like the case studies, it is also converted to Markdown for agents. */
export const overviewContent = (
  <article>
    <ArticleHeader title={author} date="Selected work" />

    <P>
      Introduce yourself in a sentence or two: what you design, who you design for, and what you care about. Then
      point people to the work below.
    </P>

    <Section id="work" title="Work">
      <ProjectList>
        <ProjectCard
          href={project1.path}
          title={project1.name}
          meta={`${project1.company}, ${project1.year}`}
          summary={project1.summary}
        />
        <ProjectCard href={project2.href} title={project2.name} meta={project2.meta} summary={project2.summary} />
      </ProjectList>
    </Section>

    <Section id="experience" title="Experience">
      <DefinitionList
        items={experience.map((e) => ({ term: <A href={e.href}>{e.company}</A>, body: e.work }))}
      />
    </Section>

    <Section id="contact" title="Contact">
      <DefinitionList items={contact.map((c) => ({ term: c.label, body: <A href={c.href}>{c.text}</A> }))} />
    </Section>
  </article>
)
