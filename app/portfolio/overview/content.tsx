import { IconCodeBrackets, IconLightBulb, IconSparklesTwo, IconTarget } from "@central-icons-react/round-outlined-radius-2-stroke-2"
import { ArticleHeader, BentoFigure, Figure, P, Section, Subheading } from "../../../components/portfolio-page/article"
import type { SlideData } from "../../../components/portfolio-page/deck"
import {
  CompanySlide,
  type Doodle,
  PhotoSlide,
  type Principle,
  PrinciplesSlide,
  type Rect,
  TitleCardSlide,
} from "../../../components/portfolio-page/overview-slides"
import { CraftIllustration } from "../../../components/portfolio-page/illustrations/craft"
import { author } from "../site"

export const overview = {
  name: "Overview",
  summary: "Product designer leading the Core Agent experience at Harvey in SF.",
}

/** Doodle placements, in pixels of the 1920 × 1080 slide. */
function doodle(name: string, x: number, y: number, w: number, h: number, rotate?: number): Doodle {
  return { src: `/portfolio/overview/${name}.svg`, x, y, w, h, rotate }
}

/** Centerlines of the line doodles, from their Figma vectors, in each doodle's own viewBox. */
const strokes = {
  squiggle:
    "M3.12 28.28C3.12 28.28 17.3 3.28 20.97 3.28C24.64 3.28 37.53 26.24 40.7 26.24C43.87 26.24 62.82 3.28 67.68 3.28C72.53 3.28 78.19 20.75 81.56 20.87C84.93 21 109.33 3.28 113.79 3.28C118.25 3.28 134.12 22.54 134.12 22.54",
  circle:
    "M193.51 41.59C171.56 0.55 125.79 -9.52 65.57 22.7C21.37 46.35 -11.67 98.57 10.29 139.62C34.97 185.74 96.18 179.55 141.08 143.81C182.11 111.14 191.69 81.3 177.14 37.17",
}

/** The photo story after the title slide. A photo listed twice stays put while its doodle changes. */
const photos: Rect[] = [
  { x: 331, y: 115, w: 1258, h: 851 },
  { x: 654, y: 167, w: 1092, h: 614 },
  { x: 199, y: 257, w: 910, h: 697 },
  { x: 483, y: 126, w: 1252, h: 705 },
  { x: 243, y: 240, w: 1086, h: 725 },
  { x: 566, y: 93, w: 1028, h: 682 },
  { x: 185, y: 225, w: 1024, h: 768 },
  { x: 272, y: 49, w: 671, h: 898 },
  { x: 672, y: 278, w: 759, h: 732 },
  { x: 342, y: 140, w: 858, h: 571 },
]

const story: { photo: number; doodle?: Doodle }[] = [
  { photo: 0 },
  { photo: 0, doodle: { ...doodle("circle", 790.7, 445.1, 193.2, 174.5), boil: true, draw: strokes.circle } },
  { photo: 1, doodle: doodle("rays", 569.1, 87.9, 91.1, 89.1) },
  { photo: 2, doodle: doodle("heart", 1132.7, 913.2, 88.9, 81.4, 11.92) },
  { photo: 3, doodle: doodle("glasses", 532.1, 200.7, 161.4, 59.9) },
  { photo: 4, doodle: doodle("curl", 1236, 434.1, 280.3, 166.6) },
  { photo: 5, doodle: doodle("swirl", 1536.4, 732.6, 113.6, 85) },
  { photo: 6, doodle: doodle("loop", 1080.2, 169.4, 78.3, 74.6) },
  { photo: 7, doodle: doodle("cross", 932.2, 76.6, 58.4, 72.5) },
  { photo: 8, doodle: doodle("squiggle", 495.9, 964.7, 136.4, 29.9) },
  { photo: 9, doodle: doodle("loop", 1161.2, 120.4, 78.3, 74.6) },
]

const companies = [
  {
    id: "watershed",
    name: "Watershed",
    description: "Measure, report, and act on your carbon footprint.",
    tint: "#e4f1ff",
    visuals: 2,
  },
  {
    id: "common-room",
    name: "Common Room",
    description:
      "Track any customer interaction, spot signals from noise, and take action with context—all in one place.",
    tint: "#bacbcf",
    visuals: 2,
  },
  {
    id: "robinhood",
    name: "Robinhood",
    description:
      "Focused on democratizing finance for all by allowing you to invest, manage your money, and plan for the future—in a way that’s as easy to understand as possible.",
    tint: "#bfdecb",
    visuals: 2,
  },
  {
    id: "dropbox",
    name: "Dropbox",
    description:
      "Store, access, and edit your files from anywhere. Dropbox Paper also is the built in text editor allowing you to share docs easily and delightfully across your team.",
    tint: "#b6d2ea",
    visuals: 3,
  },
]

const operating = {
  title: "How do I operate",
  description: "My work principles and things I believe makes design an integral part of the process.",
}

const principles: Principle[] = [
  {
    title: "Craft and attention to details",
    icon: <IconSparklesTwo />,
    illustration: <CraftIllustration />,
  },
  { title: "Don’t point out problems, solve them", icon: <IconLightBulb /> },
  { title: "Engineering partnership", icon: <IconCodeBrackets /> },
  { title: "The customer knows best (mostly)", icon: <IconTarget /> },
]

const principleSlide = (active?: number) => (
  <PrinciplesSlide
    title={operating.title}
    description={operating.description}
    principles={principles}
    active={active}
  />
)

export const slides: SlideData[] = [
  {
    id: "intro",
    title: "Intro",
    content: <TitleCardSlide title={author.split(" ")[0]} doodle={{ ...doodle("squiggle", 106.9, 768.7, 136.4, 29.9), boil: true, draw: strokes.squiggle }} />,
  },
  ...story.map(({ photo, doodle: mark }, i) => {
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
          doodle={mark}
        />
      ),
    }
  }),
  {
    id: "work-experience",
    title: "Work experience",
    section: "work-experience",
    content: (
      <TitleCardSlide title="Work experience" doodle={doodle("sparkle", 188.6, 642, 68.2, 77.7)} rule={1282} />
    ),
  },
  ...companies.flatMap((company) =>
    Array.from({ length: company.visuals }, (_, i) => ({
      id: `${company.id}-${i + 1}`,
      title: company.name,
      section: "work-experience",
      content: (
        <CompanySlide
          name={company.name}
          description={company.description}
          tint={company.tint}
          label={`${company.name} ${i + 1}`}
        />
      ),
    })),
  ),
  {
    id: "design-principles",
    title: "Design principles",
    section: "design-principles",
    content: <TitleCardSlide title="Design principles" doodle={{ ...doodle("dashes", 639.2, 432.2, 58.5, 53.1), boil: true }} />,
  },
  { id: "principles", title: operating.title, section: "design-principles", content: principleSlide() },
  ...principles.map((p, i) => ({
    id: `principle-${i + 1}`,
    title: operating.title,
    section: "design-principles",
    content: principleSlide(i),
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
          <Subheading>{company.name}</Subheading>
          <P>{company.description}</P>
          {Array.from({ length: company.visuals }, (_, i) => (
            <Figure key={i} ratio="1014 / 747" label={`${company.name} ${i + 1}`} />
          ))}
        </div>
      ))}
    </Section>

    <Section id="design-principles" title="Design principles">
      <P>{operating.description}</P>
      {principles.map((p) => (
        <div key={p.title}>
          <Subheading>{p.title}</Subheading>
          <P>A sentence or two on what this principle means in practice, with an example from your work.</P>
          <Figure ratio="1136 / 484" label="Illustration">
            {p.illustration}
          </Figure>
        </div>
      ))}
    </Section>
  </article>
)
