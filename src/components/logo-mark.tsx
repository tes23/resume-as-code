import { useState } from "react";
import { url } from "@/lib/url";
import { cn } from "@/lib/utils";

// The initials of a name: "Larkspur Logistics" -> "LL", "Riverside University of Technology" -> "RU".
export function initials(name: string): string {
  const words = name.replace(/[,(].*$/, "").split(/\s+/).filter((w) => /^\p{L}/u.test(w));
  return words.slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
}

// A round logo, or the initials when there is no logo (also when website.logos is false or the file fails).
export default function LogoMark({ src, name, className }: { src: string; name: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const base = "flex-none rounded-full border border-border shadow-sm ring-2 ring-border/40";
  if (!src || failed) {
    return (
      <div
        aria-hidden
        className={cn(base, "grid place-items-center bg-muted text-xs font-semibold tracking-wide text-muted-foreground", className)}
      >
        {initials(name)}
      </div>
    );
  }
  return (
    <img
      src={url(src)}
      alt=""
      onError={() => setFailed(true)}
      className={cn(base, "overflow-hidden bg-white object-contain p-1", className)}
    />
  );
}
