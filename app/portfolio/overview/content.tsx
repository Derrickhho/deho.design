import { ArticleHeader, BentoFigure, Figure, P, Section, Subheading } from "../../../components/portfolio-page/article"
import type { SlideData } from "../../../components/portfolio-page/deck"
import {
  CompanySlide,
  PhotoSlide,
  type Rect,
  STACKED_VISUAL,
  StackedSlide,
  TitleCardSlide,
} from "../../../components/portfolio-page/overview-slides"
import { type Doodle, fan, shape } from "../../../components/portfolio-page/doodles/kit"
import { doodleLibrary } from "../../../components/portfolio-page/doodles/library"
import { author } from "../site"

export const overview = {
  name: "Overview",
  summary: "Product designer leading the Core Agent experience at Harvey in SF.",
}

/** The photo story after the title slide. A photo listed twice stays put while its doodle changes. */
const photos: Rect[] = [
  { x: 331, y: 115, w: 1258, h: 851 },
  { x: 654, y: 167, w: 1092, h: 614 },
  { x: 199, y: 257, w: 910, h: 697 },
  { x: 483, y: 126, w: 1252, h: 705 },
]

const story: { photo: number; doodle: Doodle }[] = [
  { photo: 0, doodle: shape("circle", { x: 794.05, y: 448.74 }) },
  { photo: 1, doodle: fan({ at: [675.9, 192.5], angle: -135, spread: 25, gap: 57, length: 48 }) },
  { photo: 2, doodle: shape("heart", { x: 1145.22, y: 910, rotate: 11.92 }) },
  { photo: 3, doodle: shape("glasses", { x: 535, y: 204 }) },
]

const companies = [
  {
    id: "harvey",
    name: "Harvey",
    description: "AI for legal and professional services: research, draft, and review work with an agent that knows the domain.",
    tint: "#ece8e1",
    logo: <img src="/portfolio/overview/harvey-logo.png" alt="Harvey" />,
  },
  {
    id: "watershed",
    name: "Watershed",
    description: "Measure, report, and act on your carbon footprint.",
    tint: "#e4f1ff",
    logo: <img src="/portfolio/overview/watershed-logo.png" alt="Watershed" />,
  },
  {
    id: "common-room",
    name: "Common Room",
    description:
      "Track any customer interaction, spot signals from noise, and take action with context—all in one place.",
    tint: "#bacbcf",
    logo: <img src="/portfolio/overview/common-room-logo.png" alt="Common Room" />,
  },
  {
    id: "robinhood",
    name: "Robinhood",
    description:
      "Focused on democratizing finance for all by allowing you to invest, manage your money, and plan for the future—in a way that’s as easy to understand as possible.",
    tint: "#bfdecb",
    logo: <img src="/portfolio/overview/robinhood-logo.png" alt="Robinhood" />,
  },
  {
    id: "dropbox",
    name: "Dropbox",
    description:
      "Store, access, and edit your files from anywhere. Dropbox Paper also is the built in text editor allowing you to share docs easily and delightfully across your team.",
    tint: "#b6d2ea",
    logo: <img src="/portfolio/overview/dropbox-logo.png" alt="Dropbox" />,
  },
]

const projects = [
  {
    id: "linecove",
    name: "Linecove",
    description: "One line on what Linecove is and why you made it.",
    code: "npm install linecove",
  },
  {
    id: "dawdle",
    name: "Dawdle",
    description: "The library of hand-drawn annotations animated throughout this presentation.",
    library: true,
  },
  {
    id: "aiya",
    name: "AiYa!",
    description: "One line on what AiYa! is and why you made it.",
    tint: "#f3dede",
  },
]

/** Dawdle's visual: every doodle in the kit, laid out inside a container where the visual would be */
function libraryProps() {
  const { x, y, w, h } = STACKED_VISUAL
  const entries = doodleLibrary({ x: x + 72, y: y + 48, w: w - 144, h: h - 96 })
  return { frame: false, container: true, annotations: entries.map((e) => e.doodle), captions: entries.map((e) => e.caption) }
}

export const slides: SlideData[] = [
  {
    id: "intro",
    title: "About",
    section: "about",
    content: <TitleCardSlide title={author.split(" ")[0]} annotations={[shape("squiggle", { x: 110, y: 772 })]} />,
  },
  ...story.map(({ photo, doodle }, i) => {
    const previous = story[i - 1]?.photo
    return {
      id: `about-${i + 1}`,
      title: "About",
      section: "about",
      content: (
        <PhotoSlide
          photo={photos[photo]}
          previous={previous !== undefined && previous !== photo ? photos[previous] : undefined}
          label={`Photo ${photo + 1}`}
          annotations={[doodle]}
        />
      ),
    }
  }),
  {
    id: "work-experience",
    title: "Work experience",
    section: "work-experience",
    content: (
      <TitleCardSlide
        title="Work experience"
        annotations={[shape("star", { x: 628, y: 418, scale: 0.5 })]}
      />
    ),
  },
  ...companies.map((company) => ({
    id: company.id,
    title: company.name,
    section: company.id,
    nested: true,
    content: (
      <CompanySlide
        name={company.name}
        description={company.description}
        tint={company.tint}
        label={company.name}
        logo={company.logo}
      />
    ),
  })),
  {
    id: "projects",
    title: "Projects",
    section: "projects",
    content: <TitleCardSlide title="Projects" />,
  },
  ...projects.map((project) => ({
    id: project.id,
    title: project.name,
    section: project.id,
    nested: true,
    content: project.tint ? (
      <CompanySlide name={project.name} description={project.description} tint={project.tint} label={project.name} />
    ) : (
      <StackedSlide
        name={project.name}
        description={project.description}
        code={project.code}
        {...(project.library ? libraryProps() : { label: project.name })}
      />
    ),
  })),
]

/** The overview page. It follows the slides, and like the case studies it is also converted to Markdown for agents. */
export const overviewContent = (
  <article>
    <ArticleHeader title={author} date={overview.name} />

    <Section id="about" title="About">
      <P>
        Introduce yourself in a sentence or two: where you grew up, what you care about, and what you do outside of
        work. The photos tell the rest.
      </P>
      <BentoFigure caption="A few photos, from childhood to now." />
    </Section>

    <Section id="work-experience" title="Work experience">
      {companies.map((company) => (
        <div key={company.id}>
          <Subheading id={company.id}>{company.name}</Subheading>
          <P>{company.description}</P>
          <Figure ratio="1014 / 747" label={company.name} />
        </div>
      ))}
    </Section>

    <Section id="projects" title="Projects">
      {projects.map((project) => (
        <div key={project.id}>
          <Subheading id={project.id}>{project.name}</Subheading>
          <P>{project.description}</P>
          <Figure ratio="1014 / 747" label={project.name} />
        </div>
      ))}
    </Section>
  </article>
)
