import { useId, memo } from 'react';
import { EyeOff, Skull } from 'lucide-react';

const BUILTIN_PNG_FRAMES = {
  forest_vine: {
    src: '/assets/aistudio/5q3mj5ont5mf1_886ee883.webp',
    basePct: 134,
    compactPct: 128
  },
  celestial_crown: {
    src: '/assets/aistudio/jhdb66ont5mf1_30ccf8ce.webp',
    basePct: 146,
    compactPct: 136
  },
  arcane_crystal: {
    src: '/assets/aistudio/uv7jw4ont5mf1_459b5b86.webp',
    basePct: 144,
    compactPct: 134
  },
  ember_thorn: {
    src: '/assets/aistudio/sbt4fapnt5mf1_f4ff2ff1.webp',
    basePct: 146,
    compactPct: 136
  },
  storm_wings: {
    src: '/assets/aistudio/pdeqe6ont5mf1_d2149df1.webp',
    basePct: 166,
    compactPct: 150
  },
  raven_feathers: {
    src: '/assets/aistudio/fc8au4ont5mf1_1e93532b.webp',
    basePct: 162,
    compactPct: 148
  },
  clockwork_mech: {
    src: '/assets/aistudio/1namo4ont5mf1_35033ea2.webp',
    basePct: 156,
    compactPct: 144
  }
};

export const TokenOrnateOverlay = memo(function TokenOrnateOverlay({
  frameId = 'default',
  customFrameUrl = '',
  accentColor = '#38bdf8',
  frameScale = 1,
  compact = false
}) {
  const uid = useId().replace(/:/g, '');

  if (!frameId || frameId === 'default' || frameId === 'none') {
    return null;
  }

  const parsedScale = Math.max(0.6, Math.min(2, Number(frameScale) || 1));
  const centeredStyle = (pct) => ({
    width: `${pct}%`,
    height: `${pct}%`,
    transform: `translate(-50%, -50%) scale(${parsedScale})`
  });

  const builtinPng = BUILTIN_PNG_FRAMES[frameId];
  if (builtinPng) {
    const pct = compact ? builtinPng.compactPct : builtinPng.basePct;
    return (
      <img
        src={builtinPng.src}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        style={centeredStyle(pct)}
        className="absolute left-1/2 top-1/2 max-w-none object-contain pointer-events-none select-none z-10"
      />
    );
  }

  if (frameId === 'custom' && customFrameUrl) {
    const pct = compact ? 128 : 136;
    return (
      <img
        src={customFrameUrl}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        style={centeredStyle(pct)}
        className="absolute left-1/2 top-1/2 max-w-none object-contain pointer-events-none select-none z-10"
      />
    );
  }

  const insetClass = compact ? '-inset-[13%] w-[126%] h-[126%]' : '-inset-[16%] w-[132%] h-[132%]';
  const vectorStyle = parsedScale !== 1 ? { transform: `scale(${parsedScale})` } : undefined;

  if (frameId === 'steampunk') {
    const gradId = `brass_${uid}`;
    const darkGradId = `brassDark_${uid}`;
    const gearAngles = [32, 138, 212, 316];
    const cardinalAngles = [0, 90, 180, 270];
    const rivets = Array.from({ length: 16 }, (_, i) => i * 22.5);

    return (
      <svg
        viewBox="0 0 200 200"
        style={vectorStyle}
        className={`absolute ${insetClass} pointer-events-none select-none z-10 overflow-visible`}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f3d299" />
            <stop offset="38%" stopColor="#b87d3b" />
            <stop offset="72%" stopColor="#7a4c1d" />
            <stop offset="100%" stopColor="#d9a65d" />
          </linearGradient>
          <linearGradient id={darkGradId} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3a2310" />
            <stop offset="50%" stopColor="#8a5a2b" />
            <stop offset="100%" stopColor="#2b190a" />
          </linearGradient>
        </defs>

        {/* Внешние шестерни по контуру */}
        {gearAngles.map((deg, idx) => {
          const rad = (deg * Math.PI) / 180;
          const dist = idx % 2 === 0 ? 84 : 86;
          const cx = 100 + Math.cos(rad) * dist;
          const cy = 100 + Math.sin(rad) * dist;
          const rOuter = idx % 2 === 0 ? 15 : 12;
          const rInner = rOuter - 4;
          const teeth = idx % 2 === 0 ? 8 : 6;
          return (
            <g key={deg} transform={`translate(${cx}, ${cy}) rotate(${deg})`}>
              {Array.from({ length: teeth }, (_, t) => {
                const a = (t * 360) / teeth;
                return (
                  <rect
                    key={t}
                    x="-2.2"
                    y={-rOuter - 1}
                    width="4.4"
                    height="5"
                    rx="1"
                    fill={`url(#${gradId})`}
                    stroke="#2b190a"
                    strokeWidth="0.9"
                    transform={`rotate(${a})`}
                  />
                );
              })}
              <circle
                r={rInner}
                fill={`url(#${darkGradId})`}
                stroke={`url(#${gradId})`}
                strokeWidth="3"
              />
              <circle r="3.5" fill="#1e1208" stroke="#f3d299" strokeWidth="1" />
            </g>
          );
        })}

        {/* Основное латунное кольцо с двойной фаской */}
        <circle cx="100" cy="100" r="82" fill="none" stroke="#241407" strokeWidth="16" />
        <circle cx="100" cy="100" r="82" fill="none" stroke={`url(#${gradId})`} strokeWidth="11.5" />
        <circle cx="100" cy="100" r="76" fill="none" stroke="#3a220e" strokeWidth="1.6" />
        <circle cx="100" cy="100" r="87.5" fill="none" stroke="#f5d9a6" strokeWidth="1.1" opacity="0.65" />

        {/* Заклёпки по кольцу */}
        {rivets.map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x = 100 + Math.cos(rad) * 82;
          const y = 100 + Math.sin(rad) * 82;
          return (
            <circle
              key={deg}
              cx={x}
              cy={y}
              r="1.9"
              fill="#fbe2b4"
              stroke="#4a2c11"
              strokeWidth="0.9"
            />
          );
        })}

        {/* Четыре кардинальных компасных узла */}
        {cardinalAngles.map((deg) => (
          <g key={deg} transform={`translate(100,100) rotate(${deg}) translate(0,-82)`}>
            <polygon
              points="0,-12 5,-3 0,4 -5,-3"
              fill={`url(#${gradId})`}
              stroke="#241407"
              strokeWidth="1.2"
            />
            <circle r="6" fill={`url(#${darkGradId})`} stroke={`url(#${gradId})`} strokeWidth="2.4" />
            <circle r="2" fill="#fde6ba" />
          </g>
        ))}
      </svg>
    );
  }

  if (frameId === 'crimson_thorns') {
    const steelId = `steel_${uid}`;
    const rubyId = `ruby_${uid}`;
    const cardinalAngles = [0, 90, 180, 270];
    const thornAngles = Array.from({ length: 12 }, (_, i) => i * 30).filter((d) => d % 90 !== 0);

    return (
      <svg
        viewBox="0 0 200 200"
        style={vectorStyle}
        className={`absolute ${insetClass} pointer-events-none select-none z-10 overflow-visible`}
      >
        <defs>
          <linearGradient id={steelId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f1e4e4" />
            <stop offset="45%" stopColor="#8f7f82" />
            <stop offset="100%" stopColor="#2d2428" />
          </linearGradient>
          <linearGradient id={rubyId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fb7185" />
            <stop offset="45%" stopColor="#be123c" />
            <stop offset="100%" stopColor="#4c0519" />
          </linearGradient>
        </defs>

        {/* Острые готические шипы по окружности */}
        {thornAngles.map((deg) => (
          <g key={deg} transform={`translate(100,100) rotate(${deg})`}>
            <polygon
              points="0,-99 6,-82 -6,-82"
              fill={`url(#${steelId})`}
              stroke="#14090d"
              strokeWidth="1.3"
            />
            <polygon
              points="0,-71 3,-78 -3,-78"
              fill={`url(#${steelId})`}
              stroke="#14090d"
              strokeWidth="1"
            />
          </g>
        ))}

        {/* Алая эмаль и стальная оправа */}
        <circle cx="100" cy="100" r="82" fill="none" stroke="#16090c" strokeWidth="15" />
        <circle cx="100" cy="100" r="82" fill="none" stroke={`url(#${rubyId})`} strokeWidth="9.5" />
        <circle cx="100" cy="100" r="76.5" fill="none" stroke={`url(#${steelId})`} strokeWidth="2.8" />
        <circle cx="100" cy="100" r="87" fill="none" stroke={`url(#${steelId})`} strokeWidth="2.4" />

        {/* Четыре крупных шипа-короны */}
        {cardinalAngles.map((deg) => (
          <g key={deg} transform={`translate(100,100) rotate(${deg})`}>
            <polygon
              points="0,-105 9,-84 0,-75 -9,-84"
              fill={`url(#${steelId})`}
              stroke="#14090d"
              strokeWidth="1.4"
            />
            <polygon
              points="0,-96 4,-84 0,-78 -4,-84"
              fill={`url(#${rubyId})`}
            />
          </g>
        ))}
      </svg>
    );
  }

  if (frameId === 'golden_crown') {
    const goldId = `gold_${uid}`;
    const cardinalAngles = [0, 90, 180, 270];
    const studs = Array.from({ length: 12 }, (_, i) => i * 30 + 15);

    return (
      <svg
        viewBox="0 0 200 200"
        style={vectorStyle}
        className={`absolute ${insetClass} pointer-events-none select-none z-10 overflow-visible`}
      >
        <defs>
          <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="40%" stopColor="#eab308" />
            <stop offset="75%" stopColor="#a16207" />
            <stop offset="100%" stopColor="#fde047" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="81" fill="none" stroke="#2e1d04" strokeWidth="14" />
        <circle cx="100" cy="100" r="81" fill="none" stroke={`url(#${goldId})`} strokeWidth="10" />
        <circle cx="100" cy="100" r="75.5" fill="none" stroke="#fef9c3" strokeWidth="1.4" opacity="0.8" />
        <circle cx="100" cy="100" r="86.5" fill="none" stroke="#713f12" strokeWidth="1.4" />

        {studs.map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <circle
              key={deg}
              cx={100 + Math.cos(rad) * 81}
              cy={100 + Math.sin(rad) * 81}
              r="2.2"
              fill="#fef9c3"
              stroke="#713f12"
              strokeWidth="0.9"
            />
          );
        })}

        {cardinalAngles.map((deg) => (
          <g key={deg} transform={`translate(100,100) rotate(${deg})`}>
            <polygon
              points="0,-99 8,-83 0,-74 -8,-83"
              fill={`url(#${goldId})`}
              stroke="#3b2305"
              strokeWidth="1.3"
            />
            <circle cx="0" cy="-83" r="3" fill="#fef08a" stroke="#713f12" strokeWidth="0.9" />
          </g>
        ))}
      </svg>
    );
  }

  if (frameId === 'arcane_rune') {
    const arcaneId = `arcane_${uid}`;
    const ringColor = accentColor && accentColor !== 'transparent' ? accentColor : '#a855f7';
    const ticks = Array.from({ length: 24 }, (_, i) => i * 15);
    const cardinalAngles = [0, 90, 180, 270];

    return (
      <svg
        viewBox="0 0 200 200"
        style={vectorStyle}
        className={`absolute ${insetClass} pointer-events-none select-none z-10 overflow-visible`}
      >
        <defs>
          <linearGradient id={arcaneId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="50%" stopColor={ringColor} />
            <stop offset="100%" stopColor="#312e81" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="81.5" fill="none" stroke="#090d16" strokeWidth="14" />
        <circle cx="100" cy="100" r="81.5" fill="none" stroke={`url(#${arcaneId})`} strokeWidth="8.5" />
        <circle
          cx="100"
          cy="100"
          r="87"
          fill="none"
          stroke={ringColor}
          strokeWidth="1.4"
          strokeDasharray="4 4"
          opacity="0.85"
        />
        <circle cx="100" cy="100" r="76" fill="none" stroke="#e2e8f0" strokeWidth="1.3" opacity="0.7" />

        {ticks.map((deg) => (
          <line
            key={deg}
            x1="100"
            y1="15.5"
            x2="100"
            y2={deg % 45 === 0 ? '21.5' : '19'}
            stroke="#f8fafc"
            strokeWidth={deg % 45 === 0 ? '1.8' : '1'}
            opacity={deg % 45 === 0 ? '0.9' : '0.55'}
            transform={`rotate(${deg} 100 100)`}
          />
        ))}

        {cardinalAngles.map((deg) => (
          <g key={deg} transform={`translate(100,100) rotate(${deg})`}>
            <polygon
              points="0,-96 5.5,-82 0,-74 -5.5,-82"
              fill={ringColor}
              stroke="#0f172a"
              strokeWidth="1.2"
            />
            <circle cx="0" cy="-82" r="2.2" fill="#f8fafc" />
          </g>
        ))}
      </svg>
    );
  }

  return null;
});

function TokenFrameVisual({
  avatar = '',
  name = '',
  color = '#38bdf8',
  tokenFrame = 'default',
  customFrameUrl = '',
  frameScale = 1,
  imageScale = 1,
  imageX = 0,
  imageY = 0,
  imageFit = 'contain',
  imagePosition = '50% 50%',
  disableImageTransition = false,
  allowBorderOnNone = false,
  isActiveTurn = false,
  isBlinded = false,
  isInvisible = false,
  isProne = false,
  isDefeated = false,
  isDimmed = false,
  showHpBar = false,
  hpPct = 100,
  compact = false,
  sizeClass = 'w-full h-full',
  initialsClass = 'text-xs'
}) {
  const effectiveFrame = tokenFrame || 'default';
  const hasOrnateFrame =
    effectiveFrame !== 'default' &&
    effectiveFrame !== 'none' &&
    (effectiveFrame !== 'custom' || Boolean(customFrameUrl));
  const showSolidBorder =
    !hasOrnateFrame &&
    (effectiveFrame !== 'none' || allowBorderOnNone) &&
    color !== 'transparent' &&
    color !== 'none';
  const resolvedBorderColor = showSolidBorder ? color || '#38bdf8' : 'transparent';
  const clampedHpPct = Math.max(0, Math.min(100, Number(hpPct) || 0));
  const hpArcColor =
    clampedHpPct > 50 ? '#34d399' : clampedHpPct > 25 ? '#fbbf24' : '#f43f5e';

  return (
    <div
      className={`relative ${sizeClass} flex items-center justify-center ${
        isDimmed ? 'opacity-50' : isInvisible ? 'opacity-45' : ''
      } ${isProne ? 'rotate-90 scale-90' : ''} transition-transform duration-200`}
    >
      <div
        style={{
          borderColor: resolvedBorderColor,
          borderStyle: isInvisible && showSolidBorder ? 'dashed' : 'solid'
        }}
        className={`w-full h-full rounded-full bg-slate-900 overflow-hidden shadow-lg flex items-center justify-center relative ${
          showSolidBorder ? 'border-2' : 'border-0'
        } ${isActiveTurn ? 'ring-2 ring-amber-400' : ''} ${
          isDefeated ? 'grayscale opacity-75' : ''
        }`}
      >
        {avatar ? (
          <img
            src={avatar}
            alt={name}
            loading="lazy"
            decoding="async"
            draggable={false}
            style={{
              objectPosition: imagePosition,
              transform: `translate(${Number(imageX) || 0}%, ${Number(imageY) || 0}%) scale(${
                Number(imageScale) || 1
              })`
            }}
            className={`w-full h-full ${
              imageFit === 'contain' ? 'object-contain' : 'object-cover'
            } pointer-events-none select-none ${
              disableImageTransition ? '' : 'transition-transform duration-150'
            } ${
              isBlinded ? 'grayscale brightness-75' : ''
            }`}
          />
        ) : (
          <span
            style={{
              color:
                color && color !== 'transparent' && color !== 'none' ? color : '#e2e8f0'
            }}
            className={`font-extrabold uppercase select-none ${initialsClass}`}
          >
            {name?.slice(0, 2) || '?'}
          </span>
        )}

        {isBlinded && !isDefeated && (
          <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center pointer-events-none">
            <EyeOff className="w-4 h-4 text-slate-200" />
          </div>
        )}

        {isDefeated && (
          <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center pointer-events-none z-[5]">
            <Skull
              className={`${
                compact ? 'w-5 h-5' : 'w-[52%] h-[52%]'
              } text-slate-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]`}
            />
          </div>
        )}
      </div>

      <TokenOrnateOverlay
        frameId={effectiveFrame}
        customFrameUrl={customFrameUrl}
        accentColor={color}
        frameScale={frameScale}
        compact={compact}
      />

      {/* Полукруглая полоска здоровья вдоль нижнего края токена, не перекрывающая соседние клетки */}
      {showHpBar && (
        <svg
          viewBox="0 0 100 100"
          className="absolute -inset-[5%] w-[110%] h-[110%] pointer-events-none z-20 overflow-visible opacity-85 group-hover:opacity-100 transition-opacity duration-150"
        >
          <path
            d="M 6.75 77.02 A 51 51 0 0 0 93.25 77.02"
            fill="none"
            stroke="rgba(2, 6, 23, 0.8)"
            strokeWidth={compact ? '6' : '5.2'}
            strokeLinecap="round"
          />
          {clampedHpPct > 0 && (
            <path
              d="M 6.75 77.02 A 51 51 0 0 0 93.25 77.02"
              fill="none"
              stroke={hpArcColor}
              strokeWidth={compact ? '3.8' : '3.2'}
              strokeLinecap="round"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 - clampedHpPct}
              className="transition-all duration-300"
            />
          )}
        </svg>
      )}
    </div>
  );
}

export default memo(TokenFrameVisual);
