import { useState, type CSSProperties } from "react";
import { DATA } from "@/data/resume";
import { url } from "@/lib/url";
import { cn } from "@/lib/utils";

type Item = (typeof DATA.workedWith)[number];

// Logos keep their own colours and proportions. Their height follows their shape, so a wide wordmark
// and a square mark look about the same size: the area stays near AREA, within MIN and MAX.
const AREA = 4400;
const MIN = 26;
const MAX = 44;
const SECONDS_PER_ITEM = 4;
// Each track repeats the list until it has at least this many items, so a short list still fills the strip.
const MIN_ITEMS = 8;

function Logo({ item, hidden, repeat }: { item: Item; hidden?: boolean; repeat?: boolean }) {
  const [height, setHeight] = useState(36);
  const fit = (img: HTMLImageElement) => {
    const ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
    setHeight(Math.min(MAX, Math.max(MIN, Math.sqrt(AREA / ratio))) * item.scale);
  };
  const alt = hidden || item.showName ? "" : item.name;
  return (
    <li className="flex shrink-0 items-center gap-3" title={item.name} data-repeat={repeat || undefined}>
      {item.logo && (
        // Without a dark-mode logo, the logo sits on a light plate in dark mode so dark marks stay visible.
        <span className={cn("flex items-center", !item.logoDark && "dark:rounded-lg dark:bg-white dark:px-2.5 dark:py-1.5")}>
          <img
            src={url(item.logo)}
            alt={alt}
            onLoad={(e) => fit(e.currentTarget)}
            style={{ height }}
            className={cn("block w-auto max-w-[200px] object-contain", item.logoDark && "dark:hidden")}
          />
          {item.logoDark && (
            <img src={url(item.logoDark)} alt={alt} style={{ height }} className="hidden w-auto max-w-[200px] object-contain dark:block" />
          )}
        </span>
      )}
      {item.showName && <span className="whitespace-nowrap text-base font-semibold tracking-tight">{item.name}</span>}
    </li>
  );
}

function Track({ items, hidden }: { items: Item[]; hidden?: boolean }) {
  return (
    <ul className="marquee-track flex shrink-0 items-center gap-14 pr-14 sm:gap-18 sm:pr-18" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <Logo key={item.name + i} item={item} hidden={hidden || i >= DATA.workedWith.length} repeat={i >= DATA.workedWith.length} />
      ))}
    </ul>
  );
}

export default function WorkedWithSection() {
  const list = DATA.workedWith;
  const repeat = Math.max(1, Math.ceil(MIN_ITEMS / list.length));
  const items = Array.from({ length: repeat }, () => list).flat();
  const fade = "linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)";
  return (
    <div className="flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:gap-8">
      <h2 className="shrink-0 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {DATA.sections.worked_with.heading}
      </h2>
      <div
        className="marquee -mx-6 flex min-w-0 flex-1 overflow-hidden sm:mx-0"
        style={{ maskImage: fade, WebkitMaskImage: fade, "--marquee-duration": `${items.length * SECONDS_PER_ITEM}s` } as CSSProperties}
      >
        <Track items={items} />
        <Track items={items} hidden />
      </div>
    </div>
  );
}
