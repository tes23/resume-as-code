import { Icons } from "@/components/icons";
import EmailButton from "@/components/email-button";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";

// Inverted card (dark in light mode, light in dark mode) with the ways to get in touch.
// Two buttons (e-mail, LinkedIn) and a text link for the CV. There is no CV download: the PDFs hold
// contact details the website does not show, so the link opens a mail with a ready subject instead.
const button = "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-medium transition-colors cursor-pointer";
const primary = cn(button, "bg-background text-foreground hover:bg-background/90");
const secondary = cn(button, "border border-background/20 text-background hover:bg-background/10");

export default function ContactSection() {
  const { heading, text, emailLabel, cvRequestLabel, cvRequestSubject } = DATA.sections.contact;
  return (
    <div className="flex flex-col gap-8 rounded-3xl bg-foreground p-8 text-background sm:p-12 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-col gap-3">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{heading}</h2>
        {text && <p className="max-w-md text-pretty text-background/70 md:text-lg">{text}</p>}
        <EmailButton
          subject={cvRequestSubject}
          className="mt-1 w-fit cursor-pointer text-left text-sm font-medium text-background underline decoration-background/30 underline-offset-4 transition-colors hover:decoration-background"
        >
          {cvRequestLabel} →
        </EmailButton>
      </div>
      <div className="flex flex-wrap gap-3 md:shrink-0 md:flex-nowrap">
        <EmailButton className={primary}>
          <Icons.email className="size-4" />
          {emailLabel}
        </EmailButton>
        {DATA.contact.linkedin && (
          <a className={secondary} href={DATA.contact.linkedin} target="_blank" rel="noopener noreferrer">
            <Icons.linkedin className="size-4" />
            LinkedIn
          </a>
        )}
      </div>
    </div>
  );
}
