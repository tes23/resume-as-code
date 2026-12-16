import React from "react";
import BlurFade from "@/components/magicui/blur-fade";
import BlurFadeText from "@/components/magicui/blur-fade-text";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DATA } from "@/data/resume";
import Markdown, { defaultUrlTransform } from "react-markdown";
import { url } from "@/lib/url";
import { cn } from "@/lib/utils";
import ContactSection from "@/components/section/contact-section";
import EngagementsSection from "@/components/section/engagements-section";
import HackathonsSection from "@/components/section/hackathons-section";
import PhotosSection from "@/components/section/photos-section";
import ProjectsSection from "@/components/section/projects-section";
import WorkSection from "@/components/section/work-section";
import LogoMark from "@/components/logo-mark";
import HighlightsSection from "@/components/section/highlights-section";
import WorkedWithSection from "@/components/section/worked-with-section";
import SectionHeading from "@/components/section-heading";
import EmailButton from "@/components/email-button";
import { Icons } from "@/components/icons";
import { ArrowUpRight } from "lucide-react";

const BLUR_FADE_DELAY = 0.04;
// "2021 – 2021" is shown as "2021".
const years = (start: string, end: string) => (start === end ? start : `${start} – ${end}`);
const heroButton = "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-medium transition-colors cursor-pointer";

const sectionComponents: Record<string, React.ReactNode> = {
  highlights: (
    <section id="highlights">
      <BlurFade delay={BLUR_FADE_DELAY * 2.5}>
        <HighlightsSection />
      </BlurFade>
    </section>
  ),
  about: (
    <section id="about">
      <div className="flex min-h-0 flex-col gap-y-6">
        <SectionHeading title={DATA.sections.about.heading} delay={BLUR_FADE_DELAY * 3} />
        <BlurFade delay={BLUR_FADE_DELAY * 4}>
          <div className="flex flex-col gap-5">
            {DATA.summary.map((paragraph, i) => (
              <div
                key={i}
                className={
                  i === 0
                    ? "prose max-w-4xl text-pretty font-sans dark:prose-invert prose-p:text-xl prose-p:leading-normal prose-p:text-foreground sm:prose-p:text-2xl"
                    : "prose max-w-3xl text-pretty font-sans leading-relaxed text-muted-foreground dark:prose-invert sm:prose-p:text-lg"
                }
              >
                <Markdown urlTransform={(href) => url(defaultUrlTransform(href))}>{paragraph}</Markdown>
              </div>
            ))}
          </div>
        </BlurFade>
      </div>
    </section>
  ),
  // Visually part of About, so it moves up into the gap between the sections.
  worked_with: (
    <section id="worked-with" className="-mt-6 sm:-mt-8">
      <BlurFade delay={BLUR_FADE_DELAY * 4.5}>
        <WorkedWithSection />
      </BlurFade>
    </section>
  ),
  engagements: (
    <section id="engagements">
      <div className="flex min-h-0 flex-col gap-y-6">
        <SectionHeading title={DATA.sections.engagements.heading} delay={BLUR_FADE_DELAY * 4.5} />
        <BlurFade delay={BLUR_FADE_DELAY * 5}>
          <EngagementsSection />
        </BlurFade>
      </div>
    </section>
  ),
  experience: (
    <section id="work">
      <div className="flex min-h-0 flex-col gap-y-6">
        <SectionHeading title={DATA.sections.experience.heading} delay={BLUR_FADE_DELAY * 5} />
        <BlurFade delay={BLUR_FADE_DELAY * 6}>
          <WorkSection />
        </BlurFade>
      </div>
    </section>
  ),
  education: (
    <section id="education">
      <div className="flex min-h-0 flex-col gap-y-6">
        <SectionHeading title={DATA.sections.education.heading} delay={BLUR_FADE_DELAY * 7} />
        <div className="flex flex-col gap-6">
          {DATA.education.map((education, index) => (
            <BlurFade key={education.school} delay={BLUR_FADE_DELAY * 8 + index * 0.05}>
              <a
                href={education.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-x-3 justify-between group"
              >
                <div className="flex items-center gap-x-3 flex-1 min-w-0">
                  <LogoMark src={education.logoUrl} name={education.school} className="size-8 text-[10px] md:size-10 md:text-xs" />
                  <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                    <div className="font-semibold leading-snug flex items-center gap-2">
                      {education.school}
                      <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" aria-hidden />
                    </div>
                    <div className="font-sans text-sm text-muted-foreground">{education.degree}</div>
                    <div className="text-sm tabular-nums text-muted-foreground sm:hidden">{years(education.start, education.end)}</div>
                  </div>
                </div>
                <div className="hidden flex-none items-center gap-1 text-right text-sm tabular-nums text-muted-foreground sm:flex">
                  <span>{years(education.start, education.end)}</span>
                </div>
              </a>
            </BlurFade>
          ))}
        </div>
      </div>
    </section>
  ),
  skills: (
    <section id="skills">
      <div className="flex min-h-0 flex-col gap-y-6">
        <SectionHeading title={DATA.sections.skills.heading} delay={BLUR_FADE_DELAY * 9} />
        {DATA.skills.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {DATA.skills.map((skill, id) => (
            <BlurFade key={skill.name} delay={BLUR_FADE_DELAY * 10 + id * 0.05}>
              <div className="border bg-background border-border ring-2 ring-border/20 rounded-xl h-8 w-fit px-4 flex items-center gap-2">
                {skill.icon && <skill.icon className="size-4 rounded overflow-hidden object-contain" />}
                <span className="text-foreground text-sm font-medium">{skill.name}</span>
              </div>
            </BlurFade>
          ))}
        </div>
        )}
        {DATA.skillChips.map((group, g) => (
          <BlurFade key={group.label} delay={BLUR_FADE_DELAY * 10 + g * 0.05}>
            <div className="flex flex-col gap-2.5">
              <h3 className="text-sm font-semibold">{group.label}</h3>
              <ul className="flex flex-wrap gap-2">
                {group.items.map((item) => (
                  <li
                    key={item.name}
                    className={cn(
                      "flex items-center gap-2 rounded-full border border-border px-3.5 py-1.5 text-sm",
                      g === 0 ? "bg-muted" : "bg-background"
                    )}
                  >
                    {item.icon && <item.icon className="size-4 overflow-hidden rounded object-contain" />}
                    {item.name.charAt(0).toUpperCase() + item.name.slice(1)}
                  </li>
                ))}
              </ul>
            </div>
          </BlurFade>
        ))}
        {DATA.skillGroups.length > 0 && (
          <dl className="grid gap-2 text-sm leading-relaxed">
            {DATA.skillGroups.map(([k, v]) => (
              <div key={k}>
                <dt className="inline font-semibold">{k}: </dt>
                <dd className="inline text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  ),
  projects: (
    <section id="projects">
      <BlurFade delay={BLUR_FADE_DELAY * 11}>
        <ProjectsSection />
      </BlurFade>
    </section>
  ),
  hackathons: (
    <section id="hackathons">
      <BlurFade delay={BLUR_FADE_DELAY * 13}>
        <HackathonsSection />
      </BlurFade>
    </section>
  ),
  photos: <PhotosSection />,
  contact: (
    <section id="contact">
      <BlurFade delay={BLUR_FADE_DELAY * 16}>
        <ContactSection />
      </BlurFade>
    </section>
  ),
};

// Sections that share one row on wide screens when website.sections lists them next to each other.
const SIDE_BY_SIDE: [string, string][] = [["skills", "education"]];

function pairSections(keys: string[]): string[][] {
  const rows: string[][] = [];
  for (let i = 0; i < keys.length; i++) {
    const [a, b] = [keys[i], keys[i + 1]];
    if (b && SIDE_BY_SIDE.some(([x, y]) => (a === x && b === y) || (a === y && b === x))) {
      rows.push([a, b]);
      i++;
    } else rows.push([a]);
  }
  return rows;
}

export default function HomePage() {
  const orderedSections = Object.entries(DATA.sections)
    .filter(([, s]) => s.enabled)
    .sort(([, a], [, b]) => a.order - b.order)
    .map(([key]) => key);

  return (
    <main className="min-h-dvh flex flex-col gap-16 sm:gap-20 relative">
      <section id="hero">
        <div className="w-full space-y-8">
          <div className="gap-2 gap-y-6 flex flex-col md:flex-row md:items-center justify-between">
            <div className="gap-2 flex flex-col order-2 md:order-1">
              {DATA.availability && (
                <BlurFade delay={BLUR_FADE_DELAY}>
                  <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-600/30 bg-emerald-600/10 px-3 py-1 text-sm font-medium text-emerald-700 dark:border-emerald-400/30 dark:text-emerald-400">
                    <span className="size-2 rounded-full bg-current shadow-[0_0_0_3px] shadow-emerald-600/20" />
                    {DATA.availability}
                  </span>
                </BlurFade>
              )}
              <BlurFadeText
                delay={BLUR_FADE_DELAY}
                className="text-3xl font-semibold tracking-tighter sm:text-4xl lg:text-5xl"
                yOffset={8}
                text={`Hi, I'm ${DATA.name.split(" ")[0]}`}
              />
              <BlurFadeText
                className="text-muted-foreground max-w-[600px] md:text-lg lg:text-xl whitespace-pre-line"
                delay={BLUR_FADE_DELAY}
                text={DATA.description}
              />
              <BlurFade delay={BLUR_FADE_DELAY * 2}>
                <div className="mt-5 flex flex-wrap gap-3">
                  <EmailButton className={heroButton + " bg-primary text-primary-foreground hover:bg-primary/90"}>
                    <Icons.email className="size-4" />
                    {DATA.hero.emailLabel}
                  </EmailButton>
                  {DATA.contact.linkedin && (
                    <a
                      className={heroButton + " border border-border bg-background hover:bg-muted"}
                      href={DATA.contact.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Icons.linkedin className="size-4" />
                      LinkedIn
                    </a>
                  )}
                </div>
              </BlurFade>
            </div>
            <BlurFade delay={BLUR_FADE_DELAY} className="order-1 md:order-2">
              {DATA.avatarStyle === "cutout" && DATA.avatarUrl ? (
                // Transparent cut-out: no overflow clipping, so the hair can pop out of the circle.
                <div className="relative size-24 shrink-0 md:size-36 lg:size-44">
                  <img
                    alt={DATA.name}
                    src={url(DATA.avatarUrl)}
                    className="absolute bottom-0 left-1/2 h-auto w-[104%] max-w-none -translate-x-1/2 drop-shadow-lg"
                  />
                </div>
              ) : (
                <Avatar className="size-24 md:size-36 lg:size-44 border rounded-full shadow-lg ring-4 ring-muted">
                  {DATA.avatarUrl && <AvatarImage alt={DATA.name} src={url(DATA.avatarUrl)} />}
                  <AvatarFallback>{DATA.initials}</AvatarFallback>
                </Avatar>
              )}
            </BlurFade>
          </div>
        </div>
      </section>
      {pairSections(orderedSections).map((row) =>
        row.length === 2 ? (
          // Two short sections next to each other on wide screens; the first one gets a little more room.
          <div key={row.join("+")} className="grid gap-16 sm:gap-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
            {sectionComponents[row[0]]}
            {sectionComponents[row[1]]}
          </div>
        ) : (
          <React.Fragment key={row[0]}>{sectionComponents[row[0]]}</React.Fragment>
        )
      )}
      {DATA.footer && (
        <footer className="-mt-6 text-center text-sm text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:decoration-border [&_a]:underline-offset-4 hover:[&_a]:decoration-foreground">
          <Markdown
            urlTransform={(href) => url(defaultUrlTransform(href))}
            components={{
              p: ({ children }) => <p>{children}</p>,
              a: ({ href, children }) => (
                <a href={href} target={href?.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
                  {children}
                </a>
              ),
            }}
          >
            {DATA.footer}
          </Markdown>
        </footer>
      )}
    </main>
  );
}
