import { Badge } from "@/components/ui/badge";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";

// Card grid. The order follows `engagements` in cv/cv.yaml; the first card is shown full width.
export default function EngagementsSection() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {DATA.engagements.map((e, i) => (
        <article
          key={e.id}
          className={cn(
            "flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground",
            i === 0 && "sm:col-span-2"
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div
                className={cn(
                  "font-semibold leading-none tracking-tight tabular-nums",
                  i === 0 ? "text-4xl" : "text-3xl"
                )}
              >
                {e.stat}
              </div>
              <div className="mt-1.5 text-xs leading-snug text-muted-foreground">
                {e.statLabel}
              </div>
            </div>
            {e.to === "present" && (
              <Badge
                variant="outline"
                className="shrink-0 gap-1.5 border-emerald-600/30 font-medium text-emerald-700 dark:border-emerald-400/30 dark:text-emerald-400"
              >
                <span className="size-1.5 rounded-full bg-current" />
                Ongoing
              </Badge>
            )}
          </div>
          <hr className="border-border" />
          <div className="flex flex-col gap-1">
            <h3 className="text-balance font-semibold leading-snug">{e.name}</h3>
            <p className="text-xs tabular-nums text-muted-foreground">
              {[e.org, e.period].filter(Boolean).join(" · ")}
            </p>
          </div>
          <p className="text-pretty text-xs text-muted-foreground sm:text-sm">
            {e.text}
          </p>
        </article>
      ))}
    </div>
  );
}
