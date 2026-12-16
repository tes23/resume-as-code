import BlurFade from "@/components/magicui/blur-fade";

// The one heading style of the home page: a left-aligned title with an optional line of text below.
export default function SectionHeading({ title, text, delay = 0 }: { title: string; text?: string; delay?: number }) {
  return (
    <BlurFade delay={delay}>
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
        {text && <p className="max-w-2xl text-pretty text-muted-foreground md:text-lg">{text}</p>}
      </div>
    </BlurFade>
  );
}
