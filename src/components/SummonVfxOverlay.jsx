import { getSummonVfxMeta } from '../constants/summonVfx.js';

export default function SummonVfxOverlay({
  theme = 'divine',
  isSummoning = false,
  isAttacking = false,
  preview = false
}) {
  if (!isSummoning && !isAttacking && !preview) return null;

  const meta = getSummonVfxMeta(theme);
  const c1 = meta.hex;
  const c2 = meta.secondary;

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-visible">
      {/* Vertical summon beam / portal rise */}
      {isSummoning && (
        <div
          aria-hidden="true"
          className="sw-summon-pillar absolute left-1/2 -translate-x-1/2 bottom-[6%] w-[96%] h-[270%] rounded-full"
          style={{
            background: meta.pillar
              ? `linear-gradient(180deg, transparent 0%, ${c1}26 26%, ${c1}aa 74%, ${c2}ee 95%, transparent 100%)`
              : `radial-gradient(ellipse 50% 65% at 50% 78%, ${c1}bb 0%, ${c2}55 38%, transparent 74%)`,
            filter: 'blur(3px)'
          }}
        />
      )}

      {/* Expanding shockwave / portal ring */}
      {isSummoning && (
        <div
          aria-hidden="true"
          className="sw-summon-shockwave absolute -inset-[12%] rounded-full border-2"
          style={{
            borderColor: c2,
            boxShadow: `0 0 24px ${c1}, inset 0 0 18px ${c1}`
          }}
        />
      )}

      {/* Attack strike pulse */}
      {isAttacking && (
        <div
          aria-hidden="true"
          className="sm-attack-pulse absolute -inset-[16%] rounded-full border-2"
          style={{
            borderColor: c2,
            background: `radial-gradient(circle, ${c2}44 0%, ${c1}33 42%, transparent 72%)`,
            boxShadow: `0 0 22px ${c1}`
          }}
        />
      )}

      {/* Rotating arcane/elemental seal */}
      <svg
        viewBox="0 0 120 120"
        className={`sw-rune-spin absolute -inset-[12%] w-[124%] h-[124%] ${
          isSummoning || preview ? 'opacity-95' : 'opacity-70'
        }`}
        style={{
          filter: `drop-shadow(0 0 6px ${c1})`
        }}
      >
        <circle
          cx="60"
          cy="60"
          r="53"
          fill={isSummoning ? `${c1}1c` : 'none'}
          stroke={c1}
          strokeWidth={isSummoning ? '1.9' : '1.4'}
          strokeDasharray={
            theme === 'fire'
              ? '14 5 4 5'
              : theme === 'necrotic'
              ? '6 6'
              : theme === 'frost'
              ? '16 4'
              : theme === 'fey'
              ? '2 5 8 5'
              : '10 5 3 5'
          }
        />
        <circle
          cx="60"
          cy="60"
          r="45"
          fill="none"
          stroke={c2}
          strokeWidth="0.9"
          strokeOpacity="0.6"
        />
        {theme === 'frost' && (
          <>
            <polygon points="60,8 65,18 60,22 55,18" fill={c2} fillOpacity="0.9" />
            <polygon points="60,112 65,102 60,98 55,102" fill={c2} fillOpacity="0.9" />
            <polygon points="8,60 18,55 22,60 18,65" fill={c2} fillOpacity="0.9" />
            <polygon points="112,60 102,55 98,60 102,65" fill={c2} fillOpacity="0.9" />
          </>
        )}
        {theme === 'necrotic' && (
          <>
            <polygon
              points="60,16 98,82 22,82"
              fill="none"
              stroke={c1}
              strokeWidth="1"
              strokeOpacity="0.55"
            />
            <polygon
              points="60,104 98,38 22,38"
              fill="none"
              stroke={c2}
              strokeWidth="0.9"
              strokeOpacity="0.45"
            />
          </>
        )}
        {theme === 'fey' && (
          <>
            <circle cx="60" cy="7" r="2.6" fill={c2} />
            <circle cx="113" cy="60" r="2.6" fill={c1} />
            <circle cx="60" cy="113" r="2.6" fill={c2} />
            <circle cx="7" cy="60" r="2.6" fill={c1} />
          </>
        )}
      </svg>

      {/* Rising elemental particles on summon */}
      {isSummoning &&
        [
          { x: '16%', delay: '0ms', size: 5, alt: false },
          { x: '30%', delay: '140ms', size: 4, alt: true },
          { x: '48%', delay: '50ms', size: 6, alt: false },
          { x: '66%', delay: '190ms', size: 4.5, alt: true },
          { x: '82%', delay: '90ms', size: 5, alt: false },
          { x: '56%', delay: '260ms', size: 3.5, alt: true }
        ].map((p, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className="sw-summon-spark absolute bottom-[10%] rounded-full"
            style={{
              left: p.x,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.alt ? c2 : c1,
              boxShadow: `0 0 10px ${c1}, 0 0 16px ${p.alt ? c2 : c1}`,
              animationDelay: p.delay
            }}
          />
        ))}
    </div>
  );
}
