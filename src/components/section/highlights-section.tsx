import type { CSSProperties } from "react";
import { DATA } from "@/data/resume";

// The strip of big numbers below the hero (`highlights` in cv.yaml). Two per row on phones,
// all in one row from md up. The 1px gaps over a border-coloured background draw the dividers.
export default function HighlightsSection() {
  const count = DATA.highlights.length;
  return (
    <div
      className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-[repeat(var(--count),minmax(0,1fr))]"
      style={{ "--count": count } as CSSProperties}
    >
      {DATA.highlights.map((h, i) => (
        <div
          key={h.stat + h.label}
          className={`flex flex-col gap-1.5 bg-muted p-5 sm:p-6 ${count % 2 === 1 && i === count - 1 ? "col-span-2 md:col-span-1" : ""}`}
        >
          <p className="text-3xl font-semibold leading-none tracking-tight tabular-nums sm:text-4xl">{h.stat}</p>
          <p className="text-pretty text-sm leading-snug text-muted-foreground">{h.label}</p>
        </div>
      ))}
    </div>
  );
}
