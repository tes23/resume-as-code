/* eslint-disable @next/next/no-img-element */
import { url } from "@/lib/url";

interface MediaContainerProps {
  src: string;
  alt?: string;
  type?: "image" | "video";
  className?: string;
}

export function MediaContainer({
  src,
  alt = "",
  type = "image",
  className = "",
}: MediaContainerProps) {
  return (
    <div className={`ring-4 ring-muted w-full h-[300px] rounded-lg overflow-hidden flex items-center justify-center ${className}`}>
      {type === "image" ? (
        <img
          src={url(src)}
          alt={alt}
          className="w-full h-full object-cover object-center max-w-full max-h-full"
        />
      ) : (
        <video
          src={url(src)}
          className="w-full h-full object-cover object-center max-w-full max-h-full"
          controls
        />
      )}
    </div>
  );
}

