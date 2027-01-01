/**
 * Right-edge D&D sourcebook-style portrait with a clean, smooth edge-only fade.
 * The majority of the artwork remains bright and unobstructed while only the
 * left and bottom borders blend gently into the page gradient.
 */
export default function ClassArtworkBackdrop({ artwork, containerClassName }) {
  if (!artwork?.url) return null;

  const opacity = Math.max(0.5, Math.min(1, (Number(artwork.opacity) || 0.92) + 0.08));
  const objectPosition = artwork.objectPosition || '50% 18%';
  const cropLeft = Math.max(0, Math.min(50, Number(artwork.cropLeftPct) || 0));

  const leftEdgeFade =
    'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.32) 10%, rgba(0,0,0,0.82) 21%, rgba(0,0,0,1) 30%, rgba(0,0,0,1) 100%)';

  const bottomEdgeFade =
    'linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 88%, rgba(0,0,0,0.45) 96%, transparent 100%)';

  const boxClasses =
    containerClassName ||
    'w-[76vw] sm:w-[62vw] lg:w-[56vw] max-w-[860px] translate-x-[14%]';

  return (
    <div
      className={`pointer-events-none select-none absolute inset-y-0 right-0 z-0 overflow-hidden opacity-60 sm:opacity-80 lg:opacity-100 ${boxClasses}`}
      aria-hidden="true"
    >
      {/* Smooth edge-only left dissolve */}
      <div
        className="w-full h-full"
        style={{
          WebkitMaskImage: leftEdgeFade,
          maskImage: leftEdgeFade,
          WebkitMaskSize: '100% 100%',
          maskSize: '100% 100%',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          opacity
        }}
      >
        {/* Minimal bottom fade only */}
        <div
          className="relative w-full h-full overflow-hidden"
          style={{
            WebkitMaskImage: bottomEdgeFade,
            maskImage: bottomEdgeFade
          }}
        >
          <img
            src={artwork.url}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="h-full w-full object-cover"
            style={{
              objectPosition,
              transform:
                cropLeft > 0
                  ? `scale(${100 / (100 - cropLeft)}) translateX(-${cropLeft / 2}%)`
                  : undefined,
              filter: 'contrast(1.04) brightness(1.02)'
            }}
          />
        </div>
      </div>
    </div>
  );
}
