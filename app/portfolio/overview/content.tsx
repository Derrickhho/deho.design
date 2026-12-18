import type { ReactNode } from "react"
import { ArticleHeader, BentoFigure, P, Section, Subheading } from "../../../components/portfolio-page/article"
import type { SlideData } from "../../../components/portfolio-page/deck"
import {
  CompanyFigure,
  CompanySlide,
  DoodleLibrary,
  type GridPhoto,
  type PhotoRect,
  PhotoGrid,
  PhotoSlide,
  ProjectFigure,
  StackedSlide,
  TitleCardSlide,
} from "../../../components/portfolio-page/overview-slides"
import { type Doodle, fan, shape } from "../../../components/portfolio-page/doodles/kit"
import { LinecoveHero } from "../../../components/portfolio-page/linecove-hero"
import { WatershedGraph } from "../../../components/portfolio-page/watershed-graph"
import { author } from "../site"

export const overview = {
  name: "Overview",
  summary: "Product designer leading the Core Agent experience at Harvey in SF.",
}

/** The photo story after the title slide. A photo listed twice stays put while its doodle changes. */
const photos: PhotoRect[] = [
  { x: 331, y: 115, w: 1258, h: 851, src: "/portfolio/overview/about-1.png" },
  { x: 654, y: 167, w: 1092, h: 724, src: "/portfolio/overview/about-2.png" },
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
    description: "Leading the Core Assistant and Agent team and learning a lot about the law.",
    tint: "#ece8e1",
    logo: "/portfolio/overview/harvey-logo.png",
    logoColor: "#000000",
    notes: ["AI that does real work", "a small team moving fast", "learning a whole new field"],
  },
  {
    id: "watershed",
    name: "Watershed",
    description: "Did some things to reduce our world's carbon emissions. Learned a lot about science, regulation, and AI.",
    tint: "#e4f1ff",
    logo: "/portfolio/overview/watershed-logo.png",
    screen: <WatershedGraph />,
    logoColor: "#005eff",
    notes: ["work that matters for the climate", "hard problems in data and science", "great people"],
  },
  {
    id: "common-room",
    name: "Common Room",
    description:
      "Reunited with some Dropboxers and worked on a little bit of everything. Launched a product from zero to GA and learned a lot about B2B and the art of customer obsession.",
    tint: "#bacbcf",
    logo: "/portfolio/overview/common-room-logo.png",
    logoColor: "#000000",
    notes: ["old Dropbox friends", "building something from zero", "getting close to customers"],
  },
  {
    id: "robinhood",
    name: "Robinhood",
    description:
      "Built out the Growth team as we scaled through Gamestop and an IPO.",
    tint: "#bfdecb",
    logo: "/portfolio/overview/robinhood-logo.png",
    logoColor: "#006504",
    notes: ["making investing open to everyone", "building a Growth team", "scale, fast"],
  },
  {
    id: "dropbox",
    name: "Dropbox",
    description:
      "Designed Dropbox Paper ;'). Learned a lot and made a lot of lifelong friends.",
    tint: "#b6d2ea",
    logo: "/portfolio/overview/dropbox-logo.png",
    logoColor: "#0070e0",
    notes: ["Paper!", "a design team to learn from", "tools people use every day"],
  },
]

const aiyaPhotos: GridPhoto[] = [
  { src: "/portfolio/overview/aiya-cards.jpg", alt: "A Monologue card fanned over the deck", area: "cards", focus: "60% 62%" },
  { src: "/portfolio/overview/aiya-box.jpg", alt: "The AiYa! box", area: "box", focus: "50% 55%" },
  { src: "/portfolio/overview/aiya-open.jpg", alt: "The box open, with the how-to-play card in the lid", area: "open", focus: "50% 55%" },
]

const projects: {
  id: string
  name: string
  description: string
  visual?: ReactNode
  images?: string[]
  code?: string
  note?: string
  /** The note opens this page. AiYa! is sold in two shops; the bar opens the first. */
  href?: string
}[] = [
  {
    id: "linecove",
    name: "Linecove",
    description: "One line on what Linecove is and why you made it.",
    code: "npm install linecove",
    visual: <LinecoveHero />,
  },
  {
    id: "dawdle",
    name: "Dawdle",
    description: "The library of hand-drawn annotations animated throughout this presentation.",
    visual: <DoodleLibrary />,
    code: "npm install dawdle",
  },
  {
    id: "aiya",
    name: "AiYa!",
    description: "One line on what AiYa! is and why you made it.",
    visual: <PhotoGrid photos={aiyaPhotos} layout="aiya" />,
    images: aiyaPhotos.map((photo) => photo.src),
    note: "Available at Abacus Row and On Waverly",
    href: "https://www.abacusrow.com/products/derrick-ho-game-card-aiya",
  },
]

export const slides: SlideData[] = [
  {
    id: "intro",
    title: "About",
    section: "about",
    content: <TitleCardSlide title={author.split(" ")[0]} annotations={[shape("squiggle", { x: 110, y: 772 })]} />,
  },
  ...story.map(({ photo, doodle }, i) => {
    const before = story[i - 1]?.photo
    const previous = before !== undefined && before !== photo ? photos[before] : undefined
    return {
      id: `about-${i + 1}`,
      title: "About",
      section: "about",
      images: [photos[photo].src, previous?.src].filter((src) => src !== undefined),
      content: (
        <PhotoSlide
          photo={photos[photo]}
          previous={previous}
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
    images: [company.logo, "screen" in company ? company.screen : undefined].filter((src): src is string => typeof src === "string"),
    content: (
      <CompanySlide
        name={company.name}
        description={company.description}
        tint={company.tint}
        label={company.name}
        screen={"screen" in company ? company.screen : undefined}
        logo={company.logo}
        notes={company.notes}
        notesColor={company.logoColor}
      />
    ),
  })),
  {
    id: "projects",
    title: "Projects",
    section: "projects",
    content: <TitleCardSlide title="Projects" annotations={[shape("heart", { x: 362, y: 428, rotate: 12, scale: 0.75 })]} />,
  },
  ...projects.map((project) => ({
    id: project.id,
    title: project.name,
    section: project.id,
    nested: true,
    images: project.images,
    content: (
      <StackedSlide name={project.name} description={project.description} label={project.name} code={project.code} note={project.note} href={project.href}>
        {project.visual}
      </StackedSlide>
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
      <BentoFigure
        caption="A few photos, from childhood to now."
        photos={photos.map((photo, i) => ({
          src: photo.src,
          alt: `Photo ${i + 1}`,
          frame: photo,
          doodle: story.find((step) => step.photo === i)?.doodle,
        }))}
      />
    </Section>

    <Section id="work-experience" title="Work experience">
      {companies.map((company) => (
        <div key={company.id}>
          <Subheading id={company.id}>{company.name}</Subheading>
          <P>{company.description}</P>
          <CompanyFigure label={company.name} tint={company.tint} screen={"screen" in company ? company.screen : undefined} />
        </div>
      ))}
    </Section>

    <Section id="projects" title="Projects">
      {projects.map((project) => (
        <div key={project.id}>
          <Subheading id={project.id}>{project.name}</Subheading>
          <P>{project.description}</P>
          <ProjectFigure label={project.name} visual={project.visual} code={project.code} note={project.note} href={project.href} />
        </div>
      ))}
    </Section>
  </article>
)
