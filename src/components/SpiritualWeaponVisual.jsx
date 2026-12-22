import React from 'react';
import { getSpiritualWeaponColorMeta } from '../constants/spiritualWeapon.js';

function WeaponGlyph({ form = 'halberd', color = '#fbbf24', core = '#fef3c7' }) {
  switch (form) {
    case 'greatsword':
      return (
        <g>
          {/* Blade */}
          <path
            d="M50 8 L58 24 L56 64 L50 67 L44 64 L42 24 Z"
            fill={color}
            fillOpacity="0.42"
            stroke={core}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {/* Fuller */}
          <line x1="50" y1="16" x2="50" y2="59" stroke={core} strokeWidth="1.6" strokeOpacity="0.9" />
          <path d="M50 8 L54 24 L50 61 L46 24 Z" fill={core} fillOpacity="0.32" />
          {/* Crossguard */}
          <path
            d="M28 63 Q40 60 50 65 Q60 60 72 63 L69 68 Q60 66 50 70 Q40 66 31 68 Z"
            fill={color}
            fillOpacity="0.72"
            stroke={core}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Grip */}
          <rect x="47" y="68" width="6" height="17" rx="2" fill={color} fillOpacity="0.6" stroke={core} strokeWidth="1.4" />
          {/* Pommel */}
          <polygon points="50,83 56,89 50,95 44,89" fill={core} stroke={color} strokeWidth="1.4" />
        </g>
      );

    case 'warhammer':
      return (
        <g>
          {/* Shaft */}
          <rect x="46.5" y="18" width="7" height="72" rx="2.5" fill={color} fillOpacity="0.52" stroke={core} strokeWidth="1.6" />
          {/* Top spike */}
          <polygon points="50,6 55,20 45,20" fill={core} fillOpacity="0.82" stroke={color} strokeWidth="1.2" />
          {/* Hammer head */}
          <path
            d="M20 20 L31 16 L69 16 L80 20 L80 40 L69 44 L31 44 L20 40 Z"
            fill={color}
            fillOpacity="0.55"
            stroke={core}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <rect x="25" y="21" width="50" height="18" rx="2" fill={core} fillOpacity="0.22" />
          <line x1="36" y1="16" x2="36" y2="44" stroke={core} strokeWidth="1.8" />
          <line x1="64" y1="16" x2="64" y2="44" stroke={core} strokeWidth="1.8" />
          {/* Side face glow bars */}
          <rect x="17" y="22" width="4" height="16" rx="1.5" fill={core} />
          <rect x="79" y="22" width="4" height="16" rx="1.5" fill={core} />
          {/* Pommel */}
          <polygon points="50,86 55,91 50,96 45,91" fill={core} />
        </g>
      );

    case 'spear':
      return (
        <g>
          {/* Shaft */}
          <rect x="47" y="34" width="6" height="58" rx="2.5" fill={color} fillOpacity="0.5" stroke={core} strokeWidth="1.6" />
          {/* Leaf spearhead */}
          <path
            d="M50 5 C58 18 62 28 57 38 L50 42 L43 38 C38 28 42 18 50 5 Z"
            fill={color}
            fillOpacity="0.48"
            stroke={core}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M50 9 L54 27 L50 38 L46 27 Z" fill={core} fillOpacity="0.4" />
          {/* Collar wings */}
          <path d="M35 38 L50 42 L65 38 L59 44 L50 46 L41 44 Z" fill={core} fillOpacity="0.85" />
          {/* Butt cap */}
          <polygon points="50,88 54,94 50,98 46,94" fill={core} />
        </g>
      );

    case 'battleaxe':
      return (
        <g>
          {/* Shaft */}
          <rect x="46.5" y="14" width="7" height="78" rx="2.5" fill={color} fillOpacity="0.52" stroke={core} strokeWidth="1.6" />
          {/* Top spike */}
          <polygon points="50,6 54.5,18 45.5,18" fill={core} />
          {/* Left curved blade */}
          <path
            d="M46 24 C34 22 25 14 22 10 C12 24 12 48 24 62 C29 56 36 46 46 44 Z"
            fill={color}
            fillOpacity="0.46"
            stroke={core}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Right curved blade */}
          <path
            d="M54 24 C66 22 75 14 78 10 C88 24 88 48 76 62 C71 56 64 46 54 44 Z"
            fill={color}
            fillOpacity="0.46"
            stroke={core}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Inner glow arcs */}
          <path d="M22 16 C16 28 16 44 24 55" fill="none" stroke={core} strokeWidth="1.8" strokeOpacity="0.85" />
          <path d="M78 16 C84 28 84 44 76 55" fill="none" stroke={core} strokeWidth="1.8" strokeOpacity="0.85" />
          {/* Central socket */}
          <rect x="44" y="23" width="12" height="22" rx="2" fill={core} fillOpacity="0.45" stroke={core} strokeWidth="1.5" />
        </g>
      );

    case 'mace':
      return (
        <g>
          {/* Handle */}
          <rect x="47" y="42" width="6" height="46" rx="2.5" fill={color} fillOpacity="0.54" stroke={core} strokeWidth="1.6" />
          {/* Grip ring */}
          <rect x="44.5" y="64" width="11" height="4" rx="1.5" fill={core} fillOpacity="0.8" />
          {/* Flanged head core */}
          <ellipse cx="50" cy="28" rx="14" ry="15" fill={color} fillOpacity="0.48" stroke={core} strokeWidth="1.8" />
          {/* Side flanges */}
          <path d="M50 8 L58 20 L55 40 L50 45 L45 40 L42 20 Z" fill={core} fillOpacity="0.34" stroke={core} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M36 28 L24 22 L28 36 Z" fill={color} fillOpacity="0.62" stroke={core} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M64 28 L76 22 L72 36 Z" fill={color} fillOpacity="0.62" stroke={core} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="50,5 56,15 44,15" fill={core} />
          {/* Pommel */}
          <circle cx="50" cy="90" r="4.5" fill={core} stroke={color} strokeWidth="1.4" />
        </g>
      );

    case 'halberd':
    default:
      return (
        <g>
          {/* Long shaft */}
          <rect x="47" y="20" width="6" height="74" rx="2.5" fill={color} fillOpacity="0.5" stroke={core} strokeWidth="1.5" />
          {/* Tall top spear point */}
          <path
            d="M50 4 L56 20 L50 28 L44 20 Z"
            fill={color}
            fillOpacity="0.55"
            stroke={core}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Main crescent axe blade (left) */}
          <path
            d="M47 22 C35 20 26 14 21 12 C15 26 17 44 28 56 C33 49 38 41 47 39 Z"
            fill={color}
            fillOpacity="0.48"
            stroke={core}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Back fluke hook (right) */}
          <path
            d="M53 26 L75 21 L67 34 L53 35 Z"
            fill={color}
            fillOpacity="0.58"
            stroke={core}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M22 18 C19 29 21 41 28 50" fill="none" stroke={core} strokeWidth="1.8" strokeOpacity="0.88" />
          {/* Collar */}
          <rect x="44" y="22" width="12" height="6" rx="2" fill={core} fillOpacity="0.7" />
        </g>
      );
  }
}

export default function SpiritualWeaponVisual({
  form = 'halberd',
  color = '#fbbf24',
  isSummoning = false,
  isAttacking = false,
  preview = false,
  className = 'w-full h-full'
}) {
  const colorMeta = getSpiritualWeaponColorMeta(color);
  const glowColor = colorMeta.hex;
  const coreColor = colorMeta.core;

  return (
    <div
      className={`relative ${className} flex items-center justify-center pointer-events-none select-none`}
    >
      {/* Vertical BG3 summoning pillar of light */}
      {isSummoning && (
        <div
          aria-hidden="true"
          className="sw-summon-pillar absolute left-[4%] right-[4%] bottom-[8%] h-[270%] rounded-full pointer-events-none"
          style={{
            transformOrigin: '50% 100%',
            background: `linear-gradient(180deg, transparent 0%, ${glowColor}22 25%, ${glowColor}99 72%, ${coreColor}ee 96%, transparent 100%)`,
            filter: 'blur(3px)'
          }}
        />
      )}

      {/* Expanding arcane burst ring on summon */}
      {isSummoning && (
        <div
          aria-hidden="true"
          className="sw-summon-shockwave absolute -inset-[10%] rounded-full border-2 pointer-events-none"
          style={{
            borderColor: coreColor,
            boxShadow: `0 0 22px ${glowColor}, inset 0 0 18px ${glowColor}`
          }}
        />
      )}

      {/* Rotating astral rune halo underneath */}
      <svg
        viewBox="0 0 120 120"
        className={`sw-rune-spin absolute ${
          preview ? '-inset-[4%] w-[108%] h-[108%]' : '-inset-[10%] w-[120%] h-[120%]'
        } pointer-events-none`}
        style={{
          filter: `drop-shadow(0 0 6px ${glowColor})`
        }}
      >
        <circle
          cx="60"
          cy="60"
          r="52"
          fill={glowColor}
          fillOpacity={preview ? '0.09' : '0.12'}
          stroke={glowColor}
          strokeWidth="1.4"
          strokeOpacity="0.82"
          strokeDasharray="10 5 3 5"
        />
        <circle
          cx="60"
          cy="60"
          r="43"
          fill="none"
          stroke={coreColor}
          strokeWidth="0.9"
          strokeOpacity="0.58"
        />
        {/* 4 cardinal diamond glyphs */}
        <polygon points="60,4 63,8 60,12 57,8" fill={coreColor} fillOpacity="0.9" />
        <polygon points="60,108 63,112 60,116 57,112" fill={coreColor} fillOpacity="0.9" />
        <polygon points="4,60 8,63 12,60 8,57" fill={coreColor} fillOpacity="0.9" />
        <polygon points="108,60 112,63 116,60 112,57" fill={coreColor} fillOpacity="0.9" />
        {/* Faint inner arcane star */}
        <polygon
          points="60,19 88,78 32,78"
          fill="none"
          stroke={glowColor}
          strokeWidth="0.8"
          strokeOpacity="0.32"
        />
        <polygon
          points="60,101 88,42 32,42"
          fill="none"
          stroke={glowColor}
          strokeWidth="0.8"
          strokeOpacity="0.32"
        />
      </svg>

      {/* Soft spectral aura backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-[8%] rounded-full pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${glowColor}55 0%, ${glowColor}22 48%, transparent 74%)`
        }}
      />

      {/* Rising sparks during summon */}
      {isSummoning &&
        [
          { x: '18%', delay: '0ms', size: 5 },
          { x: '34%', delay: '120ms', size: 4 },
          { x: '50%', delay: '60ms', size: 6 },
          { x: '68%', delay: '180ms', size: 4 },
          { x: '82%', delay: '90ms', size: 5 }
        ].map((sp, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="sw-summon-spark absolute bottom-[12%] rounded-full pointer-events-none"
            style={{
              left: sp.x,
              width: `${sp.size}px`,
              height: `${sp.size}px`,
              backgroundColor: coreColor,
              boxShadow: `0 0 10px ${glowColor}, 0 0 18px ${glowColor}`,
              animationDelay: sp.delay
            }}
          />
        ))}

      {/* Levitating spectral weapon silhouette */}
      <div
        className={`relative w-[92%] h-[92%] flex items-center justify-center ${
          isSummoning ? 'sw-weapon-materialize' : isAttacking ? 'sw-weapon-slash' : 'sw-weapon-float'
        }`}
      >
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full overflow-visible"
          style={{
            filter: `drop-shadow(0 0 6px ${glowColor}) drop-shadow(0 0 12px ${glowColor}bb)`
          }}
        >
          <WeaponGlyph form={form} color={glowColor} core={coreColor} />
        </svg>
      </div>
    </div>
  );
}
