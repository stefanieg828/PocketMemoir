import { useEffect, useRef, useState } from "react";
import { FilteredPhoto } from "@/components/filtered-photo";
import {
  isPhotoFilterUsable,
  photoFiltersForPack,
  releasedFilterPacks,
} from "@/lib/memoir/photo-filters";
import { previewNowMs } from "@/lib/memoir/preview-clock";
import { PLAN_PAID_NAME } from "@/lib/memoir/unlock";
import { useUnlockUi } from "@/lib/memoir/unlock-ui";
import { cn } from "@/lib/utils";

type PhotoFilterPickerProps = {
  photo: string;
  value?: string;
  onChange: (id: string | undefined) => void;
  unlocked: boolean;
  now?: number;
  className?: string;
};

/**
 * Simple pack-tabbed picker. "original" is always available. Paid pack
 * filters that have dropped but aren't unlocked open the paywall instead
 * of applying. Unreleased packs are hidden, same as the sticker tray.
 */
export function PhotoFilterPicker({
  photo,
  value,
  onChange,
  unlocked,
  now = previewNowMs(),
  className,
}: PhotoFilterPickerProps) {
  const packs = releasedFilterPacks(now);
  const [packId, setPackId] = useState(packs[0]?.id ?? "free-starter");
  const pack = packs.find((p) => p.id === packId) ?? packs[0];
  const filters = pack ? photoFiltersForPack(pack.id) : [];
  const openUnlock = useUnlockUi((s) => s.setOpen);
  const current = value;
  const tabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const active = tabsRef.current?.querySelector<HTMLElement>(".is-active");
    active?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [packId]);

  if (!photo) return null;

  return (
    <div className={cn("photo-filter-picker", className)}>
      <p className="photo-filter-lede">photo look</p>
      <div className="photo-filter-row" role="listbox" aria-label="photo look">
        <button
          type="button"
          role="option"
          aria-selected={!current}
          className={cn("photo-filter-chip", !current && "is-active")}
          onClick={() => onChange(undefined)}
        >
          <span className="photo-filter-thumb">
            <img src={photo} alt="" draggable={false} />
          </span>
          <span className="photo-filter-name">original</span>
        </button>
        {filters.map((filter) => {
          const usable = isPhotoFilterUsable(filter, now, unlocked);
          const selected = current === filter.id && usable;
          return (
            <button
              key={filter.id}
              type="button"
              role="option"
              aria-selected={selected}
              aria-label={
                usable
                  ? filter.name
                  : `${filter.name}, locked, unlock ${PLAN_PAID_NAME} to use`
              }
              className={cn("photo-filter-chip", selected && "is-active", !usable && "is-locked")}
              onClick={() => {
                if (!usable) {
                  openUnlock(true);
                  return;
                }
                onChange(filter.id);
              }}
            >
              <span className="photo-filter-thumb">
                <FilteredPhoto
                  src={photo}
                  filterId={filter.id}
                  unlocked={usable}
                  now={now}
                  imgClassName="photo-filter-thumb-img"
                />
                {!usable ? <span className="photo-filter-lock" aria-hidden="true">🔒</span> : null}
              </span>
              <span className="photo-filter-name">{filter.name}</span>
            </button>
          );
        })}
      </div>
      {packs.length > 1 ? (
        <div className="photo-filter-tabs" role="tablist" aria-label="filter packs" ref={tabsRef}>
          {packs.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={p.id === pack?.id}
              className={cn("photo-filter-tab", p.id === pack?.id && "is-active")}
              onClick={() => setPackId(p.id)}
            >
              {p.name}
              {!p.free && !unlocked ? <span aria-hidden="true"> 🔒</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
