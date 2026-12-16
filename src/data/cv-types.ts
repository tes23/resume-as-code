// Shape of src/data/cv.generated.json, written by scripts/build-cv.cjs (buildSiteData).
// Declared here so type checking does not depend on what a particular cv.yaml contains.

// One company block of the Experience section: neighbouring roles with the same company shown on the website.
export interface CvExperienceRole {
  id: string;
  title: string;
  start: string;
  end: string | null; // null: ongoing
  bullets: string[];
  tech: string[];
}

export interface CvExperience {
  company: string;
  href: string;
  logo: string; // empty: no logo, or website.logos is false
  start: string;
  end: string | null; // null: ongoing
  roles: CvExperienceRole[];
}

export interface CvEngagement {
  id: string;
  name: string;
  org: string;
  period: string;
  text: string;
  stat: string;
  statLabel: string;
  from: string;
  to: string; // "present" marks an ongoing engagement
}

export interface CvEducation {
  school: string;
  href: string;
  degree: string;
  logoUrl: string;
  start: string;
  end: string;
}

export interface CvProject {
  title: string;
  href: string;
  dates: string;
  active: boolean;
  description: string;
  technologies: string[];
  links: { type: string; href: string }[];
  image: string;
  video: string;
}

export interface CvHackathon {
  title: string;
  dates: string;
  location: string;
  description: string;
  image: string;
  win: string;
  links: { title: string; href: string }[];
}

export interface CvSiteData {
  person: {
    name: string;
    headline: string;
    location: string;
    emailCode: string; // the e-mail address, encoded (see encodeEmail in scripts/build-cv.cjs)
    availability: string;
    linkedin: string;
    siteUrl: string;
    heroText: string;
    contactText: string;
    avatar: string;
    avatarStyle: "circle" | "cutout";
    ogImage: string; // link-preview image, empty when the page should use /og_image.png
  };
  summary: string[]; // the paragraphs for the website (without `site: false`)
  highlights: { stat: string; label: string }[];
  engagements: CvEngagement[];
  experience: CvExperience[];
  education: CvEducation[];
  skillBadges: string[];
  skillChips: { label: string; items: string[] }[];
  skillGroups: [string, string][];
  languages: string;
  website: {
    blog: boolean;
    sections: string[]; // home page sections in display order (website.sections)
    workedWith: { name: string; logo: string; logoDark: string; showName: boolean; scale: number }[];
    footer: string; // Markdown line at the bottom of the home page, empty for none
    social: { name: string; url: string; navbar: boolean }[];
    projects: CvProject[];
    hackathons: { heading: string; text: string; items: CvHackathon[] };
    photos: { heading: string; items: { src: string; alt: string }[] };
  };
}
