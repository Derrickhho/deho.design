import type { Metadata, Viewport } from "next"
import {
  A,
  ArticleHeader,
  BentoFigure,
  Brief,
  Card,
  CardGrid,
  DefinitionList,
  Figure,
  FootnoteRef,
  Footnotes,
  Grid,
  Mono,
  P,
  Pair,
  Placeholder,
  Section,
  Subheading,
  Table,
} from "../../components/portfolio-page/article"
import { CaseStudyShell } from "../../components/portfolio-page/case-study-shell"
import type { SlideData } from "../../components/portfolio-page/deck"
import {
  CompareSlide,
  ListSlide,
  MetricsSlide,
  SplitSlide,
  StatementSlide,
  TitleSlide,
  VisualSlide,
} from "../../components/portfolio-page/slides"
import { SteppedFigure } from "../../components/portfolio-page/stepped-figure"
import styles from "../../components/portfolio-page/portfolio-page.module.css"

const project = {
  name: "Project name",
  company: "Company",
  year: "2025",
  summary: "One line on what this project is and why it mattered.",
}

export const metadata: Metadata = {
  title: `${project.name} — Derrick Ho`,
  description: project.summary,
}

export const viewport: Viewport = {
  themeColor: "#fcfcfb",
  colorScheme: "light",
}

const HOME = "/"

/**
 * Presentation mode: the same story, stripped back to one idea per slide.
 * `section` links a slide to its part of the case study so switching views keeps your place.
 */
const slides: SlideData[] = [
  {
    id: "intro",
    title: "Intro",
    content: <TitleSlide eyebrow={`${project.company}, ${project.year}`} title={project.name} subtitle={project.summary} />,
  },
  {
    id: "overview",
    title: "Overview",
    section: "overview",
    content: (
      <MetricsSlide
        label="Overview"
        metrics={[
          { value: "Role", label: "What you owned" },
          { value: "Team", label: "Who you worked with" },
          { value: "0 mo", label: "Kickoff to launch" },
        ]}
      />
    ),
  },
  {
    id: "context",
    title: "Context",
    section: "context",
    content: <StatementSlide label="The brief" statement="The original ask, in one line." quote />,
  },
  {
    id: "problem",
    title: "The problem",
    section: "problem",
    content: (
      <SplitSlide
        label="The problem"
        statement="The problem in one sentence, from the user's point of view."
        body="Why it mattered to the business."
      />
    ),
  },
  {
    id: "research",
    title: "Research",
    section: "research",
    content: (
      <ListSlide
        label="What we learned"
        items={["Insight one, in a few words", "Insight two, in a few words", "Insight three, in a few words"]}
      />
    ),
  },
  {
    id: "process",
    title: "Process",
    section: "process",
    content: <VisualSlide label="Process" caption="Explore, narrow, prototype, test, refine." />,
  },
  {
    id: "solution",
    title: "The solution",
    section: "solution",
    content: <SplitSlide label="The solution" statement="The core idea of what shipped, in one sentence." />,
  },
  {
    id: "solution-visual",
    title: "The solution in use",
    section: "solution",
    content: <VisualSlide label="The solution" caption="The key moment, shown the way people use it." />,
  },
  {
    id: "before-and-after",
    title: "Before and after",
    section: "before-and-after",
    content: <CompareSlide label="Before and after" />,
  },
  {
    id: "results",
    title: "Results",
    section: "results",
    content: (
      <MetricsSlide
        label="Results"
        metrics={[
          { value: "+00%", label: "Metric one" },
          { value: "−00%", label: "Metric two" },
          { value: "00", label: "Metric three" },
        ]}
      />
    ),
  },
  {
    id: "reflection",
    title: "Reflection",
    section: "reflection",
    content: <StatementSlide label="Reflection" statement="The one idea from this project you've carried into everything since." />,
  },
]

export default function CaseStudyPage() {
  return (
    <CaseStudyShell name="Derrick Ho" home={HOME} slides={slides}>
      <article>
        <ArticleHeader title={project.name} date={`${project.company}, ${project.year}`} />

        <P>
          Open with the project in two or three sentences: what it is, who it&apos;s for, and what changed because of
          it.
          <FootnoteRef n={1} /> Someone who reads only this paragraph should still know why the project is worth their
          time.
        </P>

        <Figure ratio="16 / 10" label="Hero" caption="The shipped design, shown the way people actually used it." />

        <P>
          Follow with one short paragraph that sets up the story. Name the tension: what made this hard, and what
          you were trying to protect while you changed it.
        </P>

        <Section id="overview" title="Overview">
          <DefinitionList
            items={[
              { term: "Role", body: "Your title on the project, and what you personally owned versus contributed to." },
              { term: "Team", body: "Who you worked with: design, engineering, product, research, and anyone else." },
              { term: "Timeline", body: "How long it took from kickoff to launch, and when it shipped." },
              { term: "Platform", body: "Web, iOS, Android, desktop, or a mix." },
              { term: "Outcome", body: "The one result you'd lead with if you only had a sentence." },
            ]}
          />
        </Section>

        <Section id="context" title="Context">
          <P>
            Describe the situation before the project started. Who uses the product, what was happening at the
            company, and why this came up when it did.
          </P>
          <P>Keep it short. Readers need just enough background to understand the problem, not the company history.</P>

          <Brief label="The brief, as it was given">
            Quote the original ask here, word for word if you can. It&apos;s often worth showing how the brief changed
            once you understood the problem.
          </Brief>
        </Section>

        <Section id="problem" title="The problem">
          <P>
            State the problem in one sentence, from the user&apos;s point of view. Then explain why it mattered to the
            business.
          </P>

          <Figure ratio="16 / 10" caption="The experience before the project. Point at where it broke down." />

          <P note="the real problem">
            If the problem you ended up solving was different from the one in the brief, say so here. This is often
            the most interesting part of a case study.
          </P>
        </Section>

        <Section id="research" title="Research">
          <P>
            Explain how you learned about the problem: interviews, data, support tickets, competitive audits. Then
            share the few findings that shaped the work.
          </P>

          <CardGrid>
            <Card caption="Insight one. What you saw, and why it changed the direction." />
            <Card caption="Insight two. A quote or a number makes it stick." />
            <Card caption="Insight three. Something that surprised the team." />
            <Card caption="Insight four. A constraint you discovered and had to design around." />
          </CardGrid>

          <P>Close with the principles or goals that came out of the research, so the decisions later have a reason.</P>
        </Section>

        <Section id="process" title="Process">
          <P>Walk through how the work moved from the first idea to the shipped version.</P>

          <SteppedFigure
            steps={[
              { label: "Explore", caption: "Wide, rough options. Show the range, not just the winner." },
              { label: "Narrow", caption: "The two or three directions worth pushing on, and why the rest were cut." },
              { label: "Prototype", caption: "The direction built for real, so the motion and timing could be felt." },
              { label: "Test", caption: "What happened when real people used it." },
              { label: "Refine", caption: "What changed because of testing, and what made it to launch." },
            ]}
          />

          <P>
            Then list the decisions that defined the project. Each one should say what you chose, and what you gave up.
          </P>

          <Table
            head={["Decision", "Why"]}
            rows={[
              ["Decision one", "The reasoning, and the alternative you set aside."],
              ["Decision two", "The trade-off, and who it was for."],
              ["Decision three", "The constraint that forced it, technical or otherwise."],
              ["Decision four", "What testing told you."],
            ]}
          />
        </Section>

        <Section id="explorations" title="Explorations">
          <P>
            Show the directions that didn&apos;t ship. They prove the final design was a choice, not the first idea.
          </P>

          <Subheading>Direction A</Subheading>
          <P>What it tried to do, what was good about it, and why it didn&apos;t go forward.</P>
          <Figure ratio="16 / 9" caption="Direction A, at its most complete." />

          <Subheading>Direction B</Subheading>
          <P>Same again. If parts of it survived into the final design, point them out.</P>
          <Grid columns={3}>
            <Placeholder ratio="4 / 5" />
            <Placeholder ratio="4 / 5" strong />
            <Placeholder ratio="4 / 5" />
          </Grid>
          <Figure caption="Direction B, from first sketch to the version we tested.">
            <Placeholder ratio="16 / 7" />
          </Figure>
        </Section>

        <Section id="solution" title="The solution">
          <P>
            Introduce what shipped. Lead with the core idea in a sentence, then walk through the key pieces one at a
            time.
          </P>

          <BentoFigure caption="The final design at a glance." />

          <Subheading>Key feature one</Subheading>
          <P>What it does, the problem it solves, and the detail you&apos;re proudest of.</P>
          <Figure ratio="16 / 10" caption="Caption the one thing to look at in this image." />

          <Subheading>Key feature two</Subheading>
          <P>Mobile screens, flows, or states work well side by side.</P>
          <Grid>
            <Placeholder ratio="4 / 5" />
            <Placeholder ratio="4 / 5" strong />
          </Grid>
          <Figure caption="Left, the default state. Right, what happens after the key interaction.">
            <Placeholder ratio="16 / 7" />
          </Figure>

          <Subheading>Key feature three</Subheading>
          <P>For a flow, show it as steps on phones.</P>
          <Grid columns={3}>
            <Placeholder ratio="9 / 19" />
            <Placeholder ratio="9 / 19" strong />
            <Placeholder ratio="9 / 19" />
          </Grid>
        </Section>

        <Section id="before-and-after" title="Before and after">
          <P>Put the old and new versions next to each other, and point at what changed.</P>

          <Pair
            title="The core screen"
            brief="Restate the goal for this screen in one sentence."
            before={[
              { at: 22, text: "what was confusing" },
              { at: 58, text: "what was missing" },
              { at: 82, text: "what got in the way" },
            ]}
            after={[
              { at: 30, text: "what's clearer now" },
              { at: 70, text: "what's new" },
            ]}
          />
        </Section>

        <Section id="details" title="Details">
          <P>The small things: interactions, motion, empty states and edge cases that show the level of care.</P>

          <CardGrid>
            <Card caption="A micro-interaction, and why it feels right." />
            <Card caption="An empty state that helps someone get started." />
            <Card caption="An error state, and how it recovers." />
            <Card caption="A piece of motion that explains a change." />
          </CardGrid>
        </Section>

        <Section id="results" title="Results">
          <P>
            Share what happened after launch. Numbers are best, but a quote from a customer or teammate works too.
            <FootnoteRef n={2} />
          </P>

          <Table
            head={["Metric", "Change"]}
            rows={[
              ["Metric one", <Mono>+00%</Mono>],
              ["Metric two", <Mono>−00%</Mono>],
              ["Metric three", <Mono>00 → 00</Mono>],
              ["Qualitative", "A line on how people reacted to it."],
            ]}
          />

          <P>If the project is still running, say what&apos;s next and what you&apos;d measure.</P>
        </Section>

        <Section id="reflection" title="Reflection">
          <P>
            What you learned, what you&apos;d do differently, and what you&apos;d keep. Be honest. The parts that
            didn&apos;t work often say more about how you think than the parts that did.
          </P>
          <P note="worth the space">
            End with the one idea from this project you&apos;ve carried into everything since.
          </P>
        </Section>

        <Section id="credits" title="Credits">
          <Table
            head={["Role", "People"]}
            rows={[
              ["Design", "Names"],
              ["Engineering", "Names"],
              ["Product", "Names"],
              ["Research", "Names"],
            ]}
          />
          <P>
            <span className={styles.muted}>Next case study:</span> <A href="#">Another project</A>
          </P>
        </Section>

        <Footnotes
          notes={[
            <>
              Product names, logos and interfaces belong to their owners. Some work is shown in simplified form, and
              anything confidential has been left out.
            </>,
            <>Note where your numbers come from, and over what period they were measured.</>,
          ]}
        />
      </article>
    </CaseStudyShell>
  )
}
