import { useId, useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import LogoMark from "@/components/logo-mark";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";

type Block = (typeof DATA.experience)[number];
type Role = Block["roles"][number];

const range = (start: string, end: string | null) => `${start} – ${end ?? DATA.sections.experience.presentLabel}`;

// Experience grouped by company. Each role opens to show its bullets and tech.
export default function WorkSection() {
  return (
    <div className="flex flex-col border-t border-border">
      {DATA.experience.map((block, i) => (
        <Company key={block.company + i} block={block} />
      ))}
    </div>
  );
}

function Company({ block }: { block: Block }) {
  const name = (
    <span className="text-lg font-semibold leading-snug tracking-tight">
      {block.company}
    </span>
  );
  return (
    <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 border-b border-border py-6 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:gap-x-5">
      <LogoMark src={block.logo} name={block.company} className="row-span-2 size-10 text-[11px] sm:size-12 sm:text-xs" />
      <div className="min-w-0 self-center">
        {block.href ? (
          <a href={block.href} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-1.5">
            {name}
            <ArrowUpRight className="size-4 -translate-x-1 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
          </a>
        ) : (
          name
        )}
      </div>
      <p className="col-start-2 text-sm tabular-nums text-muted-foreground sm:col-start-3 sm:row-start-1 sm:self-center sm:whitespace-nowrap sm:text-right">
        {range(block.start, block.end)}
      </p>
      <ul className="col-span-2 col-start-1 mt-4 -mx-2 flex flex-col gap-1 sm:col-start-2 sm:mx-0 sm:mt-3 sm:-ml-2">
        {block.roles.map((role) => (
          <RoleItem key={role.id} role={role} />
        ))}
      </ul>
    </div>
  );
}

function RoleItem({ role }: { role: Role }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const hasDetails = role.bullets.length > 0 || role.tech.length > 0;
  return (
    <li className={cn("rounded-xl border border-transparent transition-colors", open && "border-border bg-muted/40")}>
      <button
        type="button"
        disabled={!hasDetails}
        aria-expanded={hasDetails ? open : undefined}
        aria-controls={hasDetails ? panelId : undefined}
        onClick={() => setOpen((v) => !v)}
        className="grid w-full grid-cols-[1rem_minmax(0,1fr)_1.5rem] items-center gap-x-3 gap-y-0.5 rounded-xl px-2 py-2 text-left transition-colors enabled:cursor-pointer enabled:hover:bg-muted/60 sm:grid-cols-[1rem_minmax(0,1fr)_auto_1.5rem]"
      >
        <span
          className={cn(
            "size-2 justify-self-center rounded-full bg-muted-foreground/40 transition-all",
            open && "bg-foreground ring-4 ring-border"
          )}
        />
        <span className={cn("text-pretty text-sm sm:text-base", open ? "font-semibold text-foreground" : "text-foreground/85")}>
          {role.title}
        </span>
        <span className="col-start-2 row-start-2 whitespace-nowrap text-xs tabular-nums text-muted-foreground sm:col-start-3 sm:row-start-1 sm:text-sm">
          {range(role.start, role.end)}
        </span>
        {hasDetails && (
          <ChevronDown
            aria-hidden
            className={cn(
              "col-start-3 row-start-1 size-4 justify-self-center text-muted-foreground transition-transform duration-200 sm:col-start-4",
              open && "rotate-180 text-foreground"
            )}
          />
        )}
      </button>
      {hasDetails && open && (
        <div id={panelId} className="px-4 pb-5 pt-1 sm:pl-9 sm:pr-6">
          {role.bullets.length > 0 && (
            <ul className="flex flex-col gap-2.5">
              {role.bullets.map((b, i) => (
                <li
                  key={i}
                  className="relative text-pretty pl-4 text-sm leading-relaxed text-muted-foreground before:absolute before:left-0 before:top-[0.7em] before:h-px before:w-2 before:bg-muted-foreground/70 sm:text-[15px]"
                >
                  {b}
                </li>
              ))}
            </ul>
          )}
          {role.tech.length > 0 && (
            <div className={cn("flex flex-wrap items-center gap-2", role.bullets.length > 0 && "mt-4 border-t border-dashed border-border pt-4")}>
              <span className="mr-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {DATA.sections.experience.techLabel}
              </span>
              {role.tech.map((t) => (
                <span key={t} className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
