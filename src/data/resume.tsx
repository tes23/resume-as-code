// All personal content comes from cv.yaml (cv/private/, or the example in cv/example/).
// `pnpm cv --site` writes it to cv.generated.json, `pnpm dev` and `pnpm build` run that first.
// Edit cv.yaml, not this file. This file only maps the data to what the components expect.
import type React from "react";
import { Icons } from "@/components/icons";
import { House, Library } from "lucide-react";
import { Astro } from "@/components/ui/svgs/astro";
import { Csharp } from "@/components/ui/svgs/csharp";
import { Docker } from "@/components/ui/svgs/docker";
import { Golang } from "@/components/ui/svgs/golang";
import { Java } from "@/components/ui/svgs/java";
import { Kubernetes } from "@/components/ui/svgs/kubernetes";
import { NextjsIconDark } from "@/components/ui/svgs/nextjsIconDark";
import { Nodejs } from "@/components/ui/svgs/nodejs";
import { Postgresql } from "@/components/ui/svgs/postgresql";
import { Python } from "@/components/ui/svgs/python";
import { ReactLight } from "@/components/ui/svgs/reactLight";
import { Typescript } from "@/components/ui/svgs/typescript";
import generated from "./cv.generated.json";
import type { CvSiteData } from "./cv-types";

const cv = generated as unknown as CvSiteData;

type Icon = React.ComponentType<React.SVGProps<SVGSVGElement>>;

// Skill name (in skill_badges or a skill_chips group) to icon. Names without an entry show only the text.
const SKILL_ICONS: Record<string, Icon> = {
  Astro,
  "C#": Csharp,
  Docker,
  Go: Golang,
  Java,
  Kubernetes,
  "Next.js": NextjsIconDark,
  "Node.js": Nodejs,
  PostgreSQL: Postgresql,
  Python,
  React: ReactLight,
  TypeScript: Typescript,
};

// Social link name (website.social in cv.yaml) to icon. Unknown names get a globe.
const SOCIAL_ICONS: Record<string, Icon> = {
  GitHub: Icons.github,
  LinkedIn: Icons.linkedin,
  X: Icons.x,
  YouTube: Icons.youtube,
};

const linkIcon = (type: string) =>
  type === "Source" ? <Icons.github className="size-3" /> : <Icons.globe className="size-3" />;

const P = cv.person;
const W = cv.website;

// Position of a section in website.sections, and whether it is listed and has content.
const order = (key: string) => W.sections.indexOf(key);
const shown = (key: string, hasContent: boolean) => order(key) >= 0 && hasContent;

const social: Record<string, { name: string; url: string; icon: Icon; navbar: boolean }> = {};
for (const s of W.social) social[s.name] = { ...s, icon: SOCIAL_ICONS[s.name] ?? Icons.globe };
if (P.linkedin) social.LinkedIn = { name: "LinkedIn", url: P.linkedin, icon: Icons.linkedin, navbar: true };

export const DATA = {
  name: P.headline ? `${P.name} - ${P.headline}` : P.name,
  initials: P.name.split(" ").map((p) => p[0]).join(""),
  url: P.siteUrl,
  location: P.location,
  locationLink: `https://www.google.com/maps/place/${encodeURIComponent(P.location)}`,
  description: P.heroText,
  // Badge above the name, from person.availability. Empty: no badge.
  availability: P.availability,
  // Website paragraphs of the summary; the first one is shown larger.
  summary: cv.summary,
  highlights: cv.highlights,
  workedWith: W.workedWith,
  avatarUrl: P.avatar,
  avatarStyle: P.avatarStyle,
  // The card drawn by the build (or person.og_image), else the generic image in public/.
  ogImage: cv.person.ogImage || "/og_image.png",
  blog: W.blog,
  // Order and choice come from website.sections in cv.yaml (see SITE_SECTIONS in scripts/build-cv.cjs).
  // A listed section is shown only when it has content.
  sections: {
    // The strip of big numbers below the hero (`highlights` in cv.yaml).
    highlights: { order: order("highlights"), enabled: shown("highlights", cv.highlights.length > 0) },
    about: { order: order("about"), enabled: shown("about", cv.summary.length > 0), heading: "About" },
    // The moving logo strip (website.worked_with, or the companies of `experience`).
    worked_with: { order: order("worked_with"), enabled: shown("worked_with", W.workedWith.length > 0), heading: "Worked with" },
    // Engagement cards need `site.stat` in cv.yaml; website.engagements picks and orders them.
    engagements: {
      order: order("engagements"),
      enabled: shown("engagements", cv.engagements.length > 0),
      heading: "Selected engagements",
      detailsLabel: "Details",
    },
    experience: {
      order: order("experience"),
      enabled: shown("experience", cv.experience.length > 0),
      heading: "Experience",
      presentLabel: "Present",
      techLabel: "Tech",
    },
    education: { order: order("education"), enabled: shown("education", cv.education.length > 0), heading: "Education & certifications" },
    skills: { order: order("skills"), enabled: shown("skills", cv.skillBadges.length + cv.skillChips.length + cv.skillGroups.length > 0), heading: "Skills" },
    projects: {
      order: order("projects"),
      enabled: shown("projects", W.projects.length > 0),
      heading: "Check out my latest work",
      text: "A few things I have built outside my day job.",
    },
    photos: { order: order("photos"), enabled: shown("photos", W.photos.items.length > 0), heading: W.photos.heading || "Photos" },
    hackathons: {
      order: order("hackathons"),
      enabled: shown("hackathons", W.hackathons.items.length > 0),
      heading: W.hackathons.heading || "Hackathons",
      text: W.hackathons.text,
    },
    contact: {
      order: order("contact"),
      enabled: shown("contact", Boolean(P.contactText || P.emailCode || P.linkedin)),
      heading: "Get in touch",
      text: P.contactText,
      emailLabel: "Email me",
      // A mailto with this subject instead of a CV download: the PDFs hold contact details the site does not show.
      cvRequestLabel: "Need my CV? Request it by e-mail",
      cvRequestSubject: "CV request",
    },
  },
  photos: W.photos.items,
  skills: cv.skillBadges.map((name) => ({ name, icon: SKILL_ICONS[name] })),
  // Chip groups from website.skill_chips. A chip with a known name (see SKILL_ICONS) gets its icon.
  skillChips: cv.skillChips.map((g) => ({ label: g.label, items: g.items.map((name) => ({ name, icon: SKILL_ICONS[name] })) })),
  skillGroups: cv.skillGroups,
  navbar: [
    { href: "/", icon: House, label: "Home" },
    ...(W.blog ? [{ href: "/blog", icon: Library, label: "Blog" }] : []),
  ],
  // Buttons in the hero. The e-mail button is shown only when person.email is set.
  hero: { emailLabel: "Get in touch" },
  // emailCode is the encoded address, decoded only on click (src/lib/email.ts).
  contact: { emailCode: P.emailCode, linkedin: P.linkedin, social },
  // Markdown line at the bottom of the home page (website.footer). Empty: no footer.
  footer: W.footer,
  experience: cv.experience,
  engagements: cv.engagements,
  education: cv.education,
  projects: W.projects.map((p) => ({
    ...p,
    links: p.links.map((l) => ({ type: l.type, href: l.href, icon: linkIcon(l.type) })),
  })),
  hackathons: W.hackathons.items.map((h) => ({
    ...h,
    links: h.links.map((l) => ({ title: l.title, href: l.href, icon: <Icons.globe className="h-4 w-4" /> })),
  })),
};
