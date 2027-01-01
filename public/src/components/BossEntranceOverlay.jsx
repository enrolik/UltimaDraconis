import { useMemo } from 'react';
import {
  DEFAULT_BOSS_ENTRANCE_CONFIG,
  hexToRgba,
  normalizeBossEntranceConfig
} from '../utils/bossEntrance.js';

const BASE_EMBERS = [
  { x: '6%', delay: 180, size: 5, primary: true, dur: 4.1 },
  { x: '13%', delay: 980, size: 4, primary: false, dur: 3.9 },
  { x: '19%', delay: 540, size: 6, primary: true, dur: 4.3 },
  { x: '26%', delay: 1620, size: 4.5, primary: false, dur: 3.8 },
  { x: '33%', delay: 260, size: 5.5, primary: true, dur: 4.5 },
  { x: '40%', delay: 1280, size: 4, primary: false, dur: 4.0 },
  { x: '47%', delay: 720, size: 6, primary: true, dur: 4.4 },
  { x: '53%', delay: 1860, size: 4.5, primary: false, dur: 3.9 },
  { x: '60%', delay: 380, size: 5, primary: true, dur: 4.2 },
  { x: '67%', delay: 1460, size: 4, primary: false, dur: 4.1 },
  { x: '74%', delay: 840, size: 5.5, primary: true, dur: 4.3 },
  { x: '81%', delay: 2040, size: 4.5, primary: false, dur: 3.8 },
  { x: '88%', delay: 460, size: 5, primary: true, dur: 4.2 },
  { x: '94%', delay: 1180, size: 4, primary: false, dur: 4.0 },
  { x: '23%', delay: 2450, size: 5, primary: true, dur: 3.7 },
  { x: '37%', delay: 2780, size: 4.5, primary: false, dur: 3.6 },
  { x: '50%', delay: 2220, size: 6, primary: true, dur: 3.9 },
  { x: '63%', delay: 2940, size: 4.5, primary: false, dur: 3.7 },
  { x: '77%', delay: 2560, size: 5, primary: true, dur: 3.8 },
  { x: '44%', delay: 3260, size: 4, primary: false, dur: 3.4 },
  { x: '57%', delay: 3120, size: 5, primary: true, dur: 3.5 },
  { x: '15%', delay: 2880, size: 4.5, primary: false, dur: 3.5 },
  { x: '85%', delay: 2680, size: 5, primary: true, dur: 3.6 },
  { x: '30%', delay: 3420, size: 4, primary: true, dur: 3.3 },
  { x: '70%', delay: 3360, size: 4.5, primary: false, dur: 3.3 }
];

function OuterSealSvg({ shape, primary, secondary }) {
  const p80 = hexToRgba(primary, 0.85);
  const p55 = hexToRgba(primary, 0.55);
  const s75 = hexToRgba(secondary, 0.78);

  if (shape === 'runes') {
    return (
      <svg viewBox="0 0 160 160" className="ud-boss-seal-outer absolute -inset-[32%] w-[164%] h-[164%]">
        <circle cx="80" cy="80" r="71" fill="none" stroke={p80} strokeWidth="1.6" />
        <circle cx="80" cy="80" r="61" fill="none" stroke={s75} strokeWidth="1.2" strokeDasharray="6 4" />
        <circle cx="80" cy="80" r="52" fill="none" stroke={p55} strokeWidth="0.9" />
        {Array.from({ length: 12 }).map((_, i) => {
          const deg = i * 30;
          return (
            <g key={deg} transform={`rotate(${deg} 80 80)`}>
              <line x1="80" y1="11" x2="80" y2="21" stroke={i % 2 === 0 ? primary : secondary} strokeWidth="1.8" />
              <path
                d="M76 14 L80 18 L84 14"
                fill="none"
                stroke={i % 2 === 0 ? secondary : primary}
                strokeWidth="1.1"
              />
            </g>
          );
        })}
      </svg>
    );
  }

  if (shape === 'wings') {
    return (
      <svg viewBox="0 0 160 160" className="ud-boss-seal-outer absolute -inset-[34%] w-[168%] h-[168%]">
        <circle cx="80" cy="80" r="66" fill="none" stroke={s75} strokeWidth="1.5" strokeDasharray="18 5" />
        {[0, 180].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 80 80)`}>
            <path
              d="M80 6 C54 14 26 30 8 56 C24 50 38 42 52 38 C36 52 24 64 16 76 C36 68 54 60 72 56"
              fill="none"
              stroke={p80}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M80 6 C106 14 134 30 152 56 C136 50 122 42 108 38 C124 52 136 64 144 76 C124 68 106 60 88 56"
              fill="none"
              stroke={p80}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </g>
        ))}
        {[45, 135, 225, 315].map((deg) => (
          <polygon
            key={deg}
            points="80,8 85,22 80,26 75,22"
            fill={primary}
            fillOpacity="0.88"
            transform={`rotate(${deg} 80 80)`}
          />
        ))}
      </svg>
    );
  }

  if (shape === 'abyss') {
    return (
      <svg viewBox="0 0 160 160" className="ud-boss-seal-outer absolute -inset-[34%] w-[168%] h-[168%]">
        <circle cx="80" cy="80" r="64" fill="none" stroke={s75} strokeWidth="1.4" strokeDasharray="4 6" />
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <path
            key={deg}
            d="M80 18 Q106 28 118 52 Q128 72 146 66 Q128 84 108 82"
            fill="none"
            stroke={deg % 120 === 0 ? p80 : s75}
            strokeWidth={deg % 120 === 0 ? '2' : '1.4'}
            strokeLinecap="round"
            transform={`rotate(${deg} 80 80)`}
          />
        ))}
      </svg>
    );
  }

  if (shape === 'crown') {
    return (
      <svg viewBox="0 0 160 160" className="ud-boss-seal-outer absolute -inset-[35%] w-[170%] h-[170%]">
        <circle cx="80" cy="80" r="58" fill="none" stroke={p80} strokeWidth="1.5" />
        <circle cx="80" cy="80" r="66" fill="none" stroke={s75} strokeWidth="1" strokeDasharray="3 5" />
        {Array.from({ length: 16 }).map((_, i) => {
          const deg = i * 22.5;
          const long = i % 2 === 0;
          return (
            <polygon
              key={deg}
              points={long ? '80,3 84,26 80,30 76,26' : '80,14 82.5,28 80,30 77.5,28'}
              fill={long ? primary : secondary}
              fillOpacity={long ? 0.92 : 0.72}
              transform={`rotate(${deg} 80 80)`}
            />
          );
        })}
      </svg>
    );
  }

  if (shape === 'shards') {
    return (
      <svg viewBox="0 0 160 160" className="ud-boss-seal-outer absolute -inset-[34%] w-[168%] h-[168%]">
        <polygon
          points="80,8 128,32 152,80 128,128 80,152 32,128 8,80 32,32"
          fill="none"
          stroke={p80}
          strokeWidth="1.5"
        />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <polygon
            key={deg}
            points="80,2 88,24 80,34 72,24"
            fill={deg % 90 === 0 ? hexToRgba(primary, 0.35) : hexToRgba(secondary, 0.25)}
            stroke={deg % 90 === 0 ? primary : secondary}
            strokeWidth="1.3"
            transform={`rotate(${deg} 80 80)`}
          />
        ))}
      </svg>
    );
  }

  if (shape === 'sand') {
    return (
      <svg viewBox="0 0 160 160" className="ud-boss-seal-outer absolute -inset-[32%] w-[164%] h-[164%]">
        <rect x="30" y="30" width="100" height="100" fill="none" stroke={p80} strokeWidth="1.6" />
        <rect
          x="30"
          y="30"
          width="100"
          height="100"
          fill="none"
          stroke={s75}
          strokeWidth="1.5"
          transform="rotate(45 80 80)"
        />
        <circle cx="80" cy="80" r="71" fill="none" stroke={p55} strokeWidth="1.2" strokeDasharray="10 4 2 4" />
        {[0, 90, 180, 270].map((deg) => (
          <path
            key={deg}
            d="M72 16 Q80 6 88 16 Q80 24 72 16 Z"
            fill={primary}
            fillOpacity="0.88"
            transform={`rotate(${deg} 80 80)`}
          />
        ))}
      </svg>
    );
  }

  if (shape === 'quake') {
    return (
      <svg viewBox="0 0 160 160" className="ud-boss-seal-outer absolute -inset-[34%] w-[168%] h-[168%]">
        <polygon
          points="80,6 96,24 126,18 124,44 152,60 134,84 148,112 120,120 112,148 84,136 58,150 48,122 18,124 28,94 6,72 34,58 28,28 56,34"
          fill="none"
          stroke={p80}
          strokeWidth="1.7"
          strokeLinejoin="miter"
        />
        {[0, 72, 144, 216, 288].map((deg) => (
          <polyline
            key={deg}
            points="80,14 73,28 84,38 77,50"
            fill="none"
            stroke={secondary}
            strokeWidth="1.8"
            transform={`rotate(${deg} 80 80)`}
          />
        ))}
      </svg>
    );
  }

  // Default: 'star'
  return (
    <svg viewBox="0 0 160 160" className="ud-boss-seal-outer absolute -inset-[32%] w-[164%] h-[164%]">
      <circle cx="80" cy="80" r="70" fill="none" stroke={p80} strokeWidth="1.8" strokeDasharray="16 6 4 6" />
      <circle cx="80" cy="80" r="62" fill="none" stroke={s75} strokeWidth="1.1" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <polygon
          key={deg}
          points="80,2 84,13 80,18 76,13"
          fill={deg % 90 === 0 ? primary : secondary}
          fillOpacity={deg % 90 === 0 ? 0.95 : 0.78}
          transform={`rotate(${deg} 80 80)`}
        />
      ))}
    </svg>
  );
}

function InnerSealSvg({ shape, primary, secondary }) {
  const p70 = hexToRgba(primary, 0.72);
  const s75 = hexToRgba(secondary, 0.75);

  if (shape === 'runes' || shape === 'sand') {
    return (
      <svg viewBox="0 0 120 120" className="ud-boss-seal-inner absolute -inset-[16%] w-[132%] h-[132%]">
        <polygon points="60,8 112,60 60,112 8,60" fill="none" stroke={p70} strokeWidth="1.4" />
        <circle cx="60" cy="60" r="38" fill="none" stroke={s75} strokeWidth="1.2" strokeDasharray="4 4" />
      </svg>
    );
  }

  if (shape === 'wings') {
    return (
      <svg viewBox="0 0 120 120" className="ud-boss-seal-inner absolute -inset-[18%] w-[136%] h-[136%]">
        <circle cx="60" cy="60" r="46" fill="none" stroke={p70} strokeWidth="1.2" strokeDasharray="10 4" />
        <polygon points="60,6 98,94 60,76 22,94" fill="none" stroke={s75} strokeWidth="1.4" />
      </svg>
    );
  }

  if (shape === 'abyss') {
    return (
      <svg viewBox="0 0 120 120" className="ud-boss-seal-inner absolute -inset-[18%] w-[136%] h-[136%]">
        {[0, 90, 180, 270].map((deg) => (
          <path
            key={deg}
            d="M60 12 A48 48 0 0 1 104 42"
            fill="none"
            stroke={deg % 180 === 0 ? p70 : s75}
            strokeWidth="2"
            strokeLinecap="round"
            transform={`rotate(${deg} 60 60)`}
          />
        ))}
      </svg>
    );
  }

  if (shape === 'crown') {
    return (
      <svg viewBox="0 0 120 120" className="ud-boss-seal-inner absolute -inset-[17%] w-[134%] h-[134%]">
        <polygon points="60,4 72,44 116,60 72,76 60,116 48,76 4,60 48,44" fill="none" stroke={p70} strokeWidth="1.4" />
        <circle cx="60" cy="60" r="34" fill="none" stroke={s75} strokeWidth="1.1" />
      </svg>
    );
  }

  if (shape === 'shards') {
    return (
      <svg viewBox="0 0 120 120" className="ud-boss-seal-inner absolute -inset-[17%] w-[134%] h-[134%]">
        <polygon points="60,6 106,33 106,87 60,114 14,87 14,33" fill="none" stroke={p70} strokeWidth="1.5" />
        <polygon points="60,16 94,84 26,84" fill="none" stroke={s75} strokeWidth="1.2" />
      </svg>
    );
  }

  if (shape === 'quake') {
    return (
      <svg viewBox="0 0 120 120" className="ud-boss-seal-inner absolute -inset-[17%] w-[134%] h-[134%]">
        <polyline points="20,26 48,54 36,68 72,96" fill="none" stroke={p70} strokeWidth="2" />
        <polyline points="98,22 66,52 78,66 44,98" fill="none" stroke={s75} strokeWidth="1.8" />
        <polygon points="60,10 108,60 60,110 12,60" fill="none" stroke={p70} strokeWidth="1.1" strokeDasharray="8 6" />
      </svg>
    );
  }

  // Default: 'star'
  return (
    <svg viewBox="0 0 120 120" className="ud-boss-seal-inner absolute -inset-[16%] w-[132%] h-[132%]">
      <polygon points="60,8 105,86 15,86" fill="none" stroke={s75} strokeWidth="1.3" />
      <polygon points="60,112 105,34 15,34" fill="none" stroke={p70} strokeWidth="1.3" />
    </svg>
  );
}

export default function BossEntranceOverlay({
  name = '',
  active = false,
  config = DEFAULT_BOSS_ENTRANCE_CONFIG
}) {
  const cfg = useMemo(() => normalizeBossEntranceConfig(config), [config]);

  if (!active) return null;

  const { primaryColor, secondaryColor, shape, effectCount, subtitle } = cfg;
  const waveCount = Math.max(1, Math.min(5, effectCount));
  const waveSpacing = waveCount > 1 ? Math.round(2800 / waveCount) : 0;
  const emberCount = Math.min(BASE_EMBERS.length, 7 + waveCount * 4);
  const embers = BASE_EMBERS.slice(0, emberCount);

  return (
    <div
      className="absolute inset-0 pointer-events-none select-none overflow-visible"
      aria-hidden="true"
    >
      {/* Expanding themed ground aura */}
      <div
        className="ud-boss-aura absolute -inset-[58%] rounded-full"
        style={{
          background: `radial-gradient(circle, ${hexToRgba(secondaryColor, 0.45)} 0%, rgba(12, 6, 12, 0.72) 44%, ${hexToRgba(primaryColor, 0.2)} 64%, transparent 76%)`
        }}
      />

      {/* Towering slow imperial pillar of light */}
      <div
        className="ud-boss-pillar absolute left-[-12%] right-[-12%] bottom-[8%] h-[360%] rounded-full"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${hexToRgba(secondaryColor, 0.16)} 22%, ${hexToRgba(secondaryColor, 0.54)} 64%, ${hexToRgba(primaryColor, 0.8)} 90%, transparent 100%)`
        }}
      />

      {/* Configurable expanding shockwave rings (1 to 5) */}
      {Array.from({ length: waveCount }).map((_, idx) => {
        const usePrimary = idx % 2 === 0;
        const ringColor = usePrimary ? primaryColor : secondaryColor;
        const glowColor = usePrimary ? secondaryColor : primaryColor;
        const insetClass =
          shape === 'shards' || shape === 'sand'
            ? '-inset-[18%] rotate-45 rounded-lg'
            : shape === 'quake'
            ? '-inset-[18%] rounded-xl'
            : '-inset-[18%] rounded-full';
        return (
          <div
            key={`wave_${idx}`}
            className={`ud-boss-shockwave absolute ${insetClass}`}
            style={{
              borderWidth: idx === 0 ? '2px' : idx === 1 ? '1.6px' : '1.2px',
              borderStyle: 'solid',
              borderColor: hexToRgba(ringColor, Math.max(0.65, 0.94 - idx * 0.06)),
              animationDelay: `${idx * waveSpacing}ms`,
              boxShadow: `0 0 ${26 - idx * 2}px ${hexToRgba(glowColor, 0.65)}, inset 0 0 ${18 - idx * 2}px ${hexToRgba(ringColor, 0.4)}`
            }}
          />
        );
      })}

      {/* Outer themed rotating seal */}
      <div
        className="absolute inset-0"
        style={{ filter: `drop-shadow(0 0 11px ${hexToRgba(primaryColor, 0.58)})` }}
      >
        <OuterSealSvg shape={shape} primary={primaryColor} secondary={secondaryColor} />
      </div>

      {/* Inner counter-rotating themed seal (visible when effectCount >= 2) */}
      {waveCount >= 2 && (
        <div
          className="absolute inset-0"
          style={{ filter: `drop-shadow(0 0 9px ${hexToRgba(secondaryColor, 0.62)})` }}
        >
          <InnerSealSvg shape={shape} primary={primaryColor} secondary={secondaryColor} />
        </div>
      )}

      {/* Extra mid ring echo for high intensity (effectCount >= 4) */}
      {waveCount >= 4 && (
        <svg
          viewBox="0 0 180 180"
          className="ud-boss-seal-inner absolute -inset-[44%] w-[188%] h-[188%] opacity-70"
          style={{ animationDuration: '6600ms' }}
        >
          <circle
            cx="90"
            cy="90"
            r="84"
            fill="none"
            stroke={hexToRgba(primaryColor, 0.42)}
            strokeWidth="1"
            strokeDasharray="3 8 18 8"
          />
        </svg>
      )}

      {/* Rising themed embers / sparks */}
      {embers.map((e, idx) => (
        <span
          key={idx}
          className="ud-boss-ember absolute bottom-[6%] rounded-full"
          style={{
            left: e.x,
            width: `${e.size}px`,
            height: `${e.size}px`,
            marginLeft: `-${e.size / 2}px`,
            backgroundColor: e.primary ? primaryColor : secondaryColor,
            boxShadow: e.primary
              ? `0 0 10px ${hexToRgba(primaryColor, 0.95)}, 0 0 18px ${hexToRgba(primaryColor, 0.72)}`
              : `0 0 10px ${hexToRgba(secondaryColor, 0.95)}, 0 0 18px ${hexToRgba(secondaryColor, 0.72)}`,
            animationDelay: `${e.delay}ms`,
            animationDuration: `${e.dur}s`
          }}
        />
      ))}

      {/* Ornate individual epic title banner below boss */}
      {name && (
        <div
          className="ud-boss-banner absolute -bottom-13 left-1/2 -translate-x-1/2 whitespace-nowrap px-6 py-1.5 flex flex-col items-center"
          style={{
            background: `linear-gradient(90deg, transparent 0%, rgba(12, 7, 13, 0.9) 18%, rgba(12, 7, 13, 0.94) 50%, rgba(12, 7, 13, 0.9) 82%, transparent 100%)`
          }}
        >
          <span
            className="w-full h-px mb-1"
            style={{
              background: `linear-gradient(90deg, transparent, ${hexToRgba(primaryColor, 0.7)}, ${hexToRgba(secondaryColor, 0.85)}, ${hexToRgba(primaryColor, 0.7)}, transparent)`
            }}
          />
          <div className="flex items-center gap-2">
            <span
              className="w-6 h-px"
              style={{
                background: `linear-gradient(90deg, transparent, ${hexToRgba(primaryColor, 0.9)})`
              }}
            />
            <span
              className="text-[9px] font-bold uppercase tracking-[0.28em] drop-shadow-[0_1px_4px_rgba(0,0,0,0.98)]"
              style={{
                color:
                  secondaryColor === '#1e293b' ||
                  secondaryColor === '#0f172a' ||
                  secondaryColor === '#1f2937' ||
                  secondaryColor === '#0f4c5c' ||
                  secondaryColor === '#14532d' ||
                  secondaryColor === '#064e3b'
                    ? primaryColor
                    : secondaryColor
              }}
            >
              {subtitle || 'Появление'}
            </span>
            <span
              className="w-6 h-px"
              style={{
                background: `linear-gradient(270deg, transparent, ${hexToRgba(primaryColor, 0.9)})`
              }}
            />
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span
              className="w-1.5 h-1.5 rotate-45 shrink-0"
              style={{
                backgroundColor: primaryColor,
                boxShadow: `0 0 8px ${hexToRgba(primaryColor, 0.95)}`
              }}
            />
            <span
              className="text-sm sm:text-base font-serif font-extrabold uppercase tracking-[0.16em]"
              style={{
                color: primaryColor,
                textShadow: `0 2px 8px rgba(0,0,0,1), 0 0 14px ${hexToRgba(secondaryColor, 0.75)}`
              }}
            >
              {name}
            </span>
            <span
              className="w-1.5 h-1.5 rotate-45 shrink-0"
              style={{
                backgroundColor: primaryColor,
                boxShadow: `0 0 8px ${hexToRgba(primaryColor, 0.95)}`
              }}
            />
          </div>
          <span
            className="w-3/4 h-px mt-1"
            style={{
              background: `linear-gradient(90deg, transparent, ${hexToRgba(primaryColor, 0.65)}, transparent)`
            }}
          />
        </div>
      )}
    </div>
  );
}
