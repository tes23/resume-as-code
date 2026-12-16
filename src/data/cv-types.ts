// Shape of src/data/cv.generated.json, written by scripts/build-cv.cjs (buildSiteData).
// Declared here so type checking does not depend on what a particular cv.yaml contains.

export interface CvWork {
  company: string;
  href: string;
  badges: string[];
  location: string;
  title: string;
  logoUrl: string;
  start: string;
  end: string | null;
  description: string[];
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
  work: CvWork[];
  education: CvEducation[];
  skillBadges: string[];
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
