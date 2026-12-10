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
import { LeftRail } from "../../components/portfolio-page/left-rail"
import { SectionPill } from "../../components/portfolio-page/section-pill"
import { SteppedFigure } from "../../components/portfolio-page/stepped-figure"
import styles from "../../components/portfolio-page/portfolio-page.module.css"

export const metadata: Metadata = {
  title: "Portfolio — Derrick Ho",
  description: "Selected work by Derrick Ho, 2018 to now.",
}

export const viewport: Viewport = {
  themeColor: "#fcfcfb",
  colorScheme: "light",
}

const HOME = "/"

export default function PortfolioPage() {
  return (
    <div className={styles.root}>
      <LeftRail name="Derrick Ho" href={HOME} />

      <main className={styles.main}>
        <a href={HOME} className={styles.mobileName}>
          Derrick Ho
        </a>

        <article>
          <ArticleHeader title="Portfolio" date="December, 2026" />

          <P>
            This is where I keep the work I&apos;ve made over the last eight or so years: products I helped ship, the
            systems underneath them, and a few things I made just for fun.
            <FootnoteRef n={1} /> Most of it starts with the problem, because the pixels only make sense next to the
            reason for them.
          </P>

          <BentoFigure caption="A few things from the last eight years." />

          <P>
            I&apos;ve worked across legal, climate, community, finance and productivity. The products are very
            different, but the job has mostly been the same: find the one thing a person is trying to get done, and
            take everything else out of the way.
          </P>

          <Section id="currently" title="Currently">
            <P>
              I lead design for the Core Assistant and Agent experience at <A href="https://harvey.ai">Harvey</A> in San
              Francisco. Most days that means working out how much a lawyer should see of what an agent is doing, and
              when it should stop and ask.
            </P>

            <Brief label="The question I keep coming back to">
              How do you make an agent&apos;s work easy to trust without making the person read all of it?
            </Brief>

            <P note="still very much in progress">
              It&apos;s the first time the thing I&apos;m designing can surprise me. A lot of the work below is about
              making that feel like a good surprise.
            </P>
          </Section>

          <Section id="whats-in-here" title="What's in here">
            <Figure ratio="16 / 10" caption="Everything on this page, grouped by kind." />

            <DefinitionList
              items={[
                {
                  term: <Mono>product/</Mono>,
                  body: "End-to-end product work: research, flows, interface and the details that ship with it. Each one starts with the brief as it was given to me.",
                },
                {
                  term: <Mono>systems/</Mono>,
                  body: "Design systems, components and the rules that hold them together, mostly so a team can move fast without everything drifting apart.",
                },
                {
                  term: <Mono>prototypes/</Mono>,
                  body: "Code prototypes for interactions that a static mock can't explain, like motion, streaming text or anything that responds to a cursor.",
                },
                {
                  term: <Mono>side-projects/</Mono>,
                  body: "Things I made on my own time: a card game for learning Cantonese, a small open-source library and a lot of doodles.",
                },
                {
                  term: <Mono>notes/</Mono>,
                  body: "Short write-ups on what I learned along the way, including the parts that didn't work.",
                },
              ]}
            />
          </Section>

          <Section id="how-i-work" title="How I work">
            <P>
              Every project is different, but most of mine move through the same five stages. Here&apos;s one feature
              going from the first conversation to the version that shipped.
            </P>

            <SteppedFigure
              steps={[
                { label: "Listen", caption: "Sitting with the people who'll use it. What they say, and what they do instead." },
                { label: "Frame", caption: "One sentence for the problem, and one for what success looks like." },
                { label: "Sketch", caption: "Lots of rough options, quickly. Most of them are wrong, which is the point." },
                { label: "Prototype", caption: "The best two or three, built for real, so the motion and timing can be felt." },
                { label: "Ship", caption: "Polish, edge cases, and watching what happens once it's out." },
              ]}
            />

            <P>
              Left to myself, I drift toward the prototype too early. The stages are there to keep me honest about
              whether I actually understand the problem yet.
            </P>

            <Table
              head={["Stage", "What gets decided"]}
              rows={[
                ["1. Listen", "Who it's for, what they're trying to get done, and what they do today."],
                ["2. Frame", "The problem in one sentence, the constraints and how we'll know it worked."],
                ["3. Sketch", "The shape of the solution. Breadth first, then a few directions worth pushing on."],
                ["4. Prototype", "How it feels: the motion, the timing and the states a static mock hides."],
                ["5. Ship", "The details, the edge cases and the follow-ups once real people use it."],
              ]}
            />
          </Section>

          <Section id="harvey" title="Harvey" meta="2025 – Present">
            <P>
              Leading the Core Assistant and Agent team, and learning a lot about the law. Harvey is used by lawyers at
              firms and in-house teams, so every answer has to show its work.
            </P>

            <Figure ratio="16 / 10" caption="The assistant, mid-task. The plan sits beside the answer, not above it." />

            <Subheading>Assistant</Subheading>
            <P>
              The assistant is where most people start. The work here was about making long, careful answers easy to
              scan and easy to check against their sources.
            </P>
            <Figure ratio="16 / 9" caption="Citations open in place, so checking a source never loses your spot." />

            <Subheading>Agents</Subheading>
            <P>
              Agents take on longer work and come back with something finished. The hard part is the middle: showing
              enough progress to trust it, without asking anyone to watch.
            </P>
            <Grid>
              <Placeholder ratio="4 / 5" />
              <Placeholder ratio="4 / 5" strong />
            </Grid>
            <Figure caption="Left, the plan an agent proposes. Right, what it hands back.">
              <Placeholder ratio="16 / 7" />
            </Figure>
          </Section>

          <Section id="watershed" title="Watershed" meta="2023 – 2025">
            <P>
              Did some things to reduce the world&apos;s carbon emissions, and learned a lot about science, regulation
              and AI along the way.
            </P>

            <Pair
              title="Measuring a footprint"
              brief="Make it possible for a sustainability team to see where their emissions come from, and trust the number enough to act on it."
              before={[
                { at: 22, text: "every category shouting" },
                { at: 58, text: "a number with no source" },
                { at: 82, text: "three filters nobody used" },
              ]}
              after={[
                { at: 30, text: "one number, then the why" },
                { at: 70, text: "sources one click away" },
              ]}
            />

            <P>
              The first version answered every question at once. The one that shipped answers one, then lets you pull
              on the thread.
            </P>
          </Section>

          <Section id="common-room" title="Common Room" meta="2021 – 2023">
            <P>
              Reunited with some Dropboxers and worked on a little bit of everything. Launched a product from zero to GA,
              and learned a lot about B2B and the art of customer obsession. Common Room was later acquired by Zoom.
            </P>

            <Figure ratio="16 / 10" caption="The community overview, from launch day." />

            <CardGrid>
              <Card caption="Member profiles pull in activity from every channel." />
              <Card caption="Segments you build once and keep up to date on their own." />
              <Card caption="Signals that surface the people worth reaching out to." />
              <Card caption="The onboarding flow that took a new team from zero to first insight." />
            </CardGrid>
          </Section>

          <Section id="robinhood" title="Robinhood" meta="2020 – 2021">
            <P>
              Built out the Growth team as we scaled through GameStop and an IPO. It was a strange, fast time, and most
              of the work was about helping millions of new people feel at home quickly.
            </P>

            <Figure ratio="16 / 10" caption="Onboarding, rebuilt for a much bigger and much newer audience." />

            <Subheading>Phones</Subheading>
            <P>Almost everything at Robinhood happened on a phone, so most of the work did too.</P>
            <Grid columns={3}>
              <Placeholder ratio="9 / 19" />
              <Placeholder ratio="9 / 19" strong />
              <Placeholder ratio="9 / 19" />
            </Grid>
            <Figure caption="Referrals, from the invite to the first stock landing in a new account.">
              <Placeholder ratio="16 / 6" />
            </Figure>
          </Section>

          <Section id="dropbox" title="Dropbox" meta="2018 – 2020">
            <P>
              Designed Dropbox Paper. Learned a lot, and made a lot of lifelong friends.
              <FootnoteRef n={2} />
            </P>

            <Figure ratio="16 / 10" caption="A Paper doc, with comments, tasks and a teammate typing." />

            <CardGrid>
              <Card caption="Templates that start a doc with just enough structure." />
              <Card caption="Comments that stay attached to the words they're about." />
            </CardGrid>
          </Section>

          <Section id="side-projects" title="Side projects">
            <P>Some things I make for no reason other than wanting them to exist.</P>

            <Subheading>AiYa!</Subheading>
            <P>
              A Cantonese taboo game for learning the language with friends. My first time dabbling in print. It&apos;s
              stocked at <A href="https://www.abacusrow.com/products/derrick-ho-game-card-aiya">Abacus Row</A> and{" "}
              <A href="https://www.onwaverly.com/products/aiya-card-game">On Waverly</A>.
            </P>
            <Grid columns={3}>
              <Placeholder ratio="1 / 1" />
              <Placeholder ratio="1 / 1" strong />
              <Placeholder ratio="1 / 1" />
            </Grid>
            <Figure caption="The box, the open box and the cards.">
              <Placeholder ratio="16 / 7" />
            </Figure>

            <Subheading>Linecove</Subheading>
            <P>
              A small library that rounds the corners of the highlight when you select text, like the ones on <A href={HOME}>deho.design</A>.
              Try it at <A href="https://linecove.deho.design">linecove.deho.design</A>, or read the source on{" "}
              <A href="https://github.com/Derrickhho/linecove">GitHub</A>.
            </P>
            <Figure ratio="16 / 7" caption="Selection, before and after Linecove." />

            <Subheading>Derrick.Doodles</Subheading>
            <P note="just for fun">
              Sometimes I like to draw. Some of them are for sale at{" "}
              <A href="https://derrickdoodles.com">derrickdoodles.com</A>, and the rest end up on{" "}
              <A href="https://instagram.com/derrick.doodles">Instagram</A>.
            </P>
            <CardGrid>
              <Card ratio="1 / 1" caption="A forest." />
              <Card ratio="1 / 1" caption="A cake." />
            </CardGrid>
          </Section>

          <Section id="timeline" title="Timeline">
            <Table
              head={["Years", "Where"]}
              rows={[
                ["2025 – Present", <>Harvey. Core Assistant and Agent.</>],
                ["2023 – 2025", <>Watershed. Climate, measurement and AI.</>],
                ["2021 – 2023", <>Common Room. Zero to GA; acquired by Zoom.</>],
                ["2020 – 2021", <>Robinhood. Growth, through GameStop and an IPO.</>],
                ["2018 – 2020", <>Dropbox. Dropbox Paper.</>],
              ]}
            />
          </Section>

          <Section id="for-now" title="For now">
            <P>
              This page is a work in progress, like most of the things on it. I&apos;ll keep adding to it as projects
              ship and as I find the time to write about the older ones.
            </P>
            <P>
              If something here is interesting, or you&apos;re working on something you think I&apos;d like, I&apos;d
              love to hear about it. Email me at <A href="mailto:derrickhho@gmail.com">derrickhho@gmail.com</A>, or find
              me on <A href="https://linkedin.com/in/derrickhho">LinkedIn</A> and <A href="https://x.com/derrickhho">X</A>.
            </P>
          </Section>

          <Footnotes
            notes={[
              <>
                Product names, logos and interfaces belong to their owners. Some work is shown in simplified form, and
                anything confidential has been left out.
              </>,
              <>Draft footnote. Use these for asides that would interrupt the main text.</>,
            ]}
          />
        </article>
      </main>

      <SectionPill />
    </div>
  )
}
