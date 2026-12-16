import BlurFade from "@/components/magicui/blur-fade";
import { DATA } from "@/data/resume";
import SectionHeading from "@/components/section-heading";
import { url } from "@/lib/url";

const BLUR_FADE_DELAY = 0.04;

// Aspect ratios per column: outer cols are square, middle col is portrait
const colAspects = [
  ["aspect-square", "aspect-square", "aspect-square"],
  ["aspect-[3/4]", "aspect-[4/3]", "aspect-[3/4]"],
  ["aspect-square", "aspect-square", "aspect-square"],
];

export default function PhotosSection() {
  const photos = DATA.photos;
  const col1 = photos.filter((_, i) => i % 3 === 0);
  const col2 = photos.filter((_, i) => i % 3 === 1);
  const col3 = photos.filter((_, i) => i % 3 === 2);

  return (
    <section id="photos">
      <div className="flex min-h-0 flex-col gap-y-6">
        <SectionHeading title={DATA.sections.photos.heading} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 items-start">
          {[col1, col2, col3].map((col, colIdx) => (
            <div key={colIdx} className="flex flex-col gap-2">
              {col.map((photo, idx) => (
                <BlurFade key={photo.src} delay={BLUR_FADE_DELAY * 14 + (colIdx * col.length + idx) * 0.05}>
                  <img
                    src={url(photo.src)}
                    alt={photo.alt}
                    className={`w-full rounded-xl object-cover ${colAspects[colIdx][idx] ?? "aspect-square"}`}
                  />
                </BlurFade>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
