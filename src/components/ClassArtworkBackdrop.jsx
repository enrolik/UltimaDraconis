/**
 * Right-edge D&D sourcebook-style class portrait using pure alpha masking
 * directly on the image container — zero opaque color overlays, so there is
 * never a vertical seam or color mismatch against the page's radial gradient.
 */
export default function ClassArtworkBackdrop({ artwork }) {
  if (!artwork?.url) return null;

  const opacity = Math.max(0.25, Math.min(1, Number(artwork.opacity) || 0.92));
  const objectPosition = artwork.objectPosition || '50% 18%';
  const cropLeft = Math.max(0, Math.min(50, Number(artwork.cropLeftPct) || 0));

  // Pure SVG alpha mask rendered as a CSS mask-image data URI for a soft,
  // organic painterly mist dissolve with zero hard geometric teeth.
  // Because it is an alpha mask (white = visible, transparent = hidden),
  // it reveals the EXACT underlying page gradient with zero seam.
  const organicMistMask =
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 1000' preserveAspectRatio='none'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0%25' y1='0%25' x2='100%25' y2='0%25'%3E%3Cstop offset='0%25' stop-color='white' stop-opacity='0'/%3E%3Cstop offset='18%25' stop-color='white' stop-opacity='0.06'/%3E%3Cstop offset='34%25' stop-color='white' stop-opacity='0.34'/%3E%3Cstop offset='50%25' stop-color='white' stop-opacity='0.76'/%3E%3Cstop offset='66%25' stop-color='white' stop-opacity='0.96'/%3E%3Cstop offset='100%25' stop-color='white' stop-opacity='1'/%3E%3C/linearGradient%3E%3CradialGradient id='w1' cx='42%25' cy='22%25' r='26%25'%3E%3Cstop offset='0%25' stop-color='white' stop-opacity='0.6'/%3E%3Cstop offset='100%25' stop-color='white' stop-opacity='0'/%3E%3C/radialGradient%3E%3CradialGradient id='w2' cx='36%25' cy='54%25' r='28%25'%3E%3Cstop offset='0%25' stop-color='white' stop-opacity='0.52'/%3E%3Cstop offset='100%25' stop-color='white' stop-opacity='0'/%3E%3C/radialGradient%3E%3CradialGradient id='w3' cx='44%25' cy='80%25' r='25%25'%3E%3Cstop offset='0%25' stop-color='white' stop-opacity='0.5'/%3E%3Cstop offset='100%25' stop-color='white' stop-opacity='0'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='600' height='1000' fill='url(%23g)'/%3E%3Cellipse cx='252' cy='220' rx='150' ry='180' fill='url(%23w1)'/%3E%3Cellipse cx='216' cy='540' rx='160' ry='210' fill='url(%23w2)'/%3E%3Cellipse cx='264' cy='800' rx='140' ry='170' fill='url(%23w3)'/%3E%3C/svg%3E\")";

  return (
    <div
      className="pointer-events-none select-none absolute inset-y-0 right-0 z-0 w-[76vw] sm:w-[62vw] lg:w-[56vw] max-w-[860px] overflow-hidden opacity-45 sm:opacity-70 lg:opacity-100 translate-x-[10%]"
      aria-hidden="true"
    >
      {/* Horizontal organic mist dissolve — strictly alpha, no dark color paint */}
      <div
        className="w-full h-full"
        style={{
          WebkitMaskImage: organicMistMask,
          maskImage: organicMistMask,
          WebkitMaskSize: '100% 100%',
          maskSize: '100% 100%',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          opacity
        }}
      >
        {/* Subtle bottom-edge dissolve only; top stays crisp behind transparent header */}
        <div
          className="relative w-full h-full overflow-hidden"
          style={{
            WebkitMaskImage:
              'linear-gradient(180deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,1) 6%, rgba(0,0,0,1) 82%, rgba(0,0,0,0.45) 94%, transparent 100%)',
            maskImage:
              'linear-gradient(180deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,1) 6%, rgba(0,0,0,1) 82%, rgba(0,0,0,0.45) 94%, transparent 100%)'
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
              filter: 'contrast(1.03) brightness(0.92)'
            }}
          />
        </div>
      </div>
    </div>
  );
}
