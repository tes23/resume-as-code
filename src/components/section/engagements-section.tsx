import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";

type Engagement = (typeof DATA.engagements)[number];

// Card grid. The order follows website.engagements in cv.yaml (or the engagements list); the first card is wide.
// A card shows the stat, its label, the title and the period. "Details" opens the full `text`.
// `cv_text` is never used here: it belongs to the PDFs.
export default function EngagementsSection() {
  return (
    <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {DATA.engagements.map((e, i) => (
        <EngagementCard key={e.id} engagement={e} featured={i === 0} />
      ))}
    </div>
  );
}

function OngoingBadge() {
  return (
    <Badge
      variant="outline"
      className="shrink-0 gap-1.5 border-emerald-600/30 font-medium text-emerald-700 dark:border-emerald-400/30 dark:text-emerald-400"
    >
      <span className="size-1.5 rounded-full bg-current" />
      Ongoing
    </Badge>
  );
}

function EngagementCard({ engagement: e, featured }: { engagement: Engagement; featured: boolean }) {
  const [open, setOpen] = useState(false);
  const textId = useId();
  const ongoing = e.to === "present";

  const stat = (
    <div className="min-w-0">
      <div className={cn("font-semibold leading-none tracking-tight tabular-nums", featured ? "text-5xl" : "text-4xl")}>
        {e.stat}
      </div>
      {e.statLabel && <p className="mt-2 text-pretty text-sm leading-snug text-muted-foreground">{e.statLabel}</p>}
    </div>
  );
  const title = (
    <div className="flex min-w-0 flex-col gap-1">
      <h3 className={cn("text-balance font-semibold leading-snug", featured ? "text-xl sm:text-2xl" : "text-lg")}>{e.name}</h3>
      {(e.org || e.period) && (
        <p className="text-sm tabular-nums text-muted-foreground">
          {e.org}
          {e.org && e.period && " · "}
          {e.period && <span className="whitespace-nowrap">{e.period}</span>}
        </p>
      )}
    </div>
  );
  const details = e.text ? (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={textId}
      onClick={() => setOpen((v) => !v)}
      className="inline-flex w-fit cursor-pointer items-center gap-2 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground"
    >
      {DATA.sections.engagements.detailsLabel}
      <span className="grid size-7 place-items-center rounded-full border border-border bg-background">
        <ChevronDown className={cn("size-3.5 transition-transform duration-200", open && "rotate-180")} />
      </span>
    </button>
  ) : null;
  const text = open ? (
    <p id={textId} className="text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
      {e.text}
    </p>
  ) : null;

  if (featured) {
    return (
      <article className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-muted/40 p-6 text-card-foreground sm:col-span-2 sm:p-8">
        <div className="grid items-center gap-5 md:grid-cols-[minmax(0,20rem)_1fr_auto] md:gap-8">
          {stat}
          <div className="flex min-w-0 flex-col gap-2">
            {ongoing && <OngoingBadge />}
            {title}
          </div>
          {details}
        </div>
        {text}
      </article>
    );
  }

  return (
    <article className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-6 text-card-foreground">
      <div className="flex items-start justify-between gap-3">
        {stat}
        {ongoing && <OngoingBadge />}
      </div>
      {title}
      {text}
      {details}
    </article>
  );
}
