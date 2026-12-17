import { StickerMark } from "@/components/sticker-mark";
import { packPeek } from "@/lib/memoir/pack-peek";
import { useIsPeeking } from "@/lib/memoir/peek-session";
import { previewNowMs } from "@/lib/memoir/preview-clock";
import { useMemoir } from "@/lib/memoir/store";

/**
 * A few teaser stickers from the next pack. They cannot be placed early;
 * there is no use button, only a look.
 */
export function ComingMondayPeek() {
  const hasHydrated = useMemoir((s) => s.hasHydrated);
  const tourSeen = useMemoir((s) => s.tourSeen);
  const peeking = useIsPeeking();
  const now = previewNowMs();
  const peek = packPeek(now);

  if (peeking || !hasHydrated || !tourSeen || !peek) return null;

  return (
    <div className="pack-peek on-cork" role="status" aria-labelledby="pack-peek-title">
      <p className="a2hs-tip-kicker" id="pack-peek-title">
        {peek.heading}
      </p>
      <ul className="pack-peek-stickers" aria-label={`a peek at ${peek.pack.name}`}>
        {peek.stickers.map((s) => (
          <li key={s.id}>
            <span className="pack-peek-sticker">
              <StickerMark mark={s.mark} title={s.name} />
            </span>
            <span className="pack-peek-name">{s.name}</span>
          </li>
        ))}
        <li className="pack-peek-more">
          <span className="pack-peek-name pack-peek-more-text">plus more 🧡</span>
        </li>
      </ul>
    </div>
  );
}
