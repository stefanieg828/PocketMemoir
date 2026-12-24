import { effectivePhotoFilterId, photoFilterById } from "@/lib/memoir/photo-filters";
import { previewNowMs } from "@/lib/memoir/preview-clock";
import { cn } from "@/lib/utils";

type FilteredPhotoProps = {
  src: string;
  filterId?: string;
  unlocked?: boolean;
  alt?: string;
  className?: string;
  imgClassName?: string;
  now?: number;
};

/**
 * Shows a scrap photo with its pack filter, or the original if the filter
 * is not currently usable. The stored photo is never rewritten.
 */
export function FilteredPhoto({
  src,
  filterId,
  unlocked = false,
  alt = "",
  className,
  imgClassName,
  now = previewNowMs(),
}: FilteredPhotoProps) {
  const usable = effectivePhotoFilterId(filterId, now, unlocked);
  const filter = photoFilterById(usable);
  return (
    <span className={cn("filtered-photo", className)}>
      <img
        src={src}
        alt={alt}
        className={cn("filtered-photo-img", imgClassName)}
        style={filter?.css ? { filter: filter.css } : undefined}
        draggable={false}
      />
      {filter?.overlay ? (
        <span
          className="filtered-photo-overlay"
          aria-hidden="true"
          style={{
            background: filter.overlay.color,
            opacity: filter.overlay.opacity,
            mixBlendMode: (filter.overlay.blend ?? "soft-light") as React.CSSProperties["mixBlendMode"],
          }}
        />
      ) : null}
      {filter?.vignette ? (
        <span
          className="filtered-photo-vignette"
          aria-hidden="true"
          style={{ opacity: filter.vignette }}
        />
      ) : null}
    </span>
  );
}
