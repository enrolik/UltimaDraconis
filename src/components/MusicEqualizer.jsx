const MINI_BARS = [
  { id: 'b1', delay: '0ms', durationMul: 1.0, baseScale: 0.32, peak: 0.78 },
  { id: 'b2', delay: '180ms', durationMul: 0.84, baseScale: 0.46, peak: 1.0 },
  { id: 'b3', delay: '90ms', durationMul: 1.12, baseScale: 0.38, peak: 0.88 },
  { id: 'b4', delay: '270ms', durationMul: 0.9, baseScale: 0.42, peak: 0.95 },
  { id: 'b5', delay: '140ms', durationMul: 1.06, baseScale: 0.28, peak: 0.72 }
];

const BG_BARS = [
  { id: 'g01', delay: '0ms', dur: 1.15, idle: 0.14 },
  { id: 'g02', delay: '190ms', dur: 0.92, idle: 0.18 },
  { id: 'g03', delay: '80ms', dur: 1.28, idle: 0.22 },
  { id: 'g04', delay: '320ms', dur: 0.85, idle: 0.16 },
  { id: 'g05', delay: '150ms', dur: 1.04, idle: 0.28 },
  { id: 'g06', delay: '410ms', dur: 1.22, idle: 0.24 },
  { id: 'g07', delay: '60ms', dur: 0.88, idle: 0.32 },
  { id: 'g08', delay: '260ms', dur: 1.1, idle: 0.36 },
  { id: 'g09', delay: '120ms', dur: 0.95, idle: 0.3 },
  { id: 'g10', delay: '350ms', dur: 1.18, idle: 0.34 },
  { id: 'g11', delay: '210ms', dur: 0.86, idle: 0.24 },
  { id: 'g12', delay: '40ms', dur: 1.24, idle: 0.26 },
  { id: 'g13', delay: '290ms', dur: 0.98, idle: 0.2 },
  { id: 'g14', delay: '160ms', dur: 1.12, idle: 0.18 },
  { id: 'g15', delay: '380ms', dur: 0.9, idle: 0.15 },
  { id: 'g16', delay: '110ms', dur: 1.2, idle: 0.12 }
];

const VALID_MOODS = new Set(['tavern', 'travel', 'mystery', 'combat', 'boss']);

function normalizeMood(category) {
  return VALID_MOODS.has(category) ? category : 'tavern';
}

export function MiniEqualizer({ active = false, category = 'tavern', tone = 'mood', className = '' }) {
  const mood = normalizeMood(category);
  return (
    <span
      aria-hidden="true"
      data-eq-state={active ? 'playing' : 'paused'}
      data-eq-mood={mood}
      data-eq-tone={tone}
      className={`ud-eq-mini ${className}`}
    >
      {MINI_BARS.map((bar) => (
        <span
          key={bar.id}
          className="ud-eq-mini-bar"
          style={{
            '--ud-eq-delay': bar.delay,
            '--ud-eq-mul': bar.durationMul,
            '--ud-eq-idle': bar.baseScale,
            '--ud-eq-peak': bar.peak
          }}
        />
      ))}
    </span>
  );
}

export function MusicAmbientBackdrop({ active = false, category = 'tavern' }) {
  const mood = normalizeMood(category);
  return (
    <div
      aria-hidden="true"
      data-eq-state={active ? 'playing' : 'paused'}
      data-eq-mood={mood}
      className="ud-eq-backdrop pointer-events-none absolute inset-0 overflow-hidden rounded-2xl z-0"
    >
      {/* Subtle breathing ambient glow behind the now-playing area */}
      <div className="ud-eq-bg-aura" />

      {/* Layered seamless sine waves drifting softly across the player panel */}
      <div className="ud-eq-wave-layer ud-eq-wave-layer-1">
        <svg viewBox="0 0 800 180" preserveAspectRatio="none" className="w-full h-full">
          <defs>
            <linearGradient id="udEqWaveFill1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--ud-eq-c1)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--ud-eq-c1)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0,96 C100,36 100,156 200,96 C300,36 300,156 400,96 C500,36 500,156 600,96 C700,36 700,156 800,96 L800,180 L0,180 Z"
            fill="url(#udEqWaveFill1)"
          />
          <path
            d="M0,96 C100,36 100,156 200,96 C300,36 300,156 400,96 C500,36 500,156 600,96 C700,36 700,156 800,96"
            fill="none"
            stroke="var(--ud-eq-c1)"
            strokeOpacity="0.34"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      <div className="ud-eq-wave-layer ud-eq-wave-layer-2">
        <svg viewBox="0 0 800 180" preserveAspectRatio="none" className="w-full h-full">
          <defs>
            <linearGradient id="udEqWaveFill2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--ud-eq-c2)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--ud-eq-c2)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0,112 C100,158 100,66 200,112 C300,158 300,66 400,112 C500,158 500,66 600,112 C700,158 700,66 800,112 L800,180 L0,180 Z"
            fill="url(#udEqWaveFill2)"
          />
          <path
            d="M0,112 C100,158 100,66 200,112 C300,158 300,66 400,112 C500,158 500,66 600,112 C700,158 700,66 800,112"
            fill="none"
            stroke="var(--ud-eq-c2)"
            strokeOpacity="0.3"
            strokeWidth="1.25"
          />
        </svg>
      </div>

      <div className="ud-eq-wave-layer ud-eq-wave-layer-3">
        <svg viewBox="0 0 800 180" preserveAspectRatio="none" className="w-full h-full">
          <path
            d="M0,126 C66,86 134,162 200,126 C266,86 334,162 400,126 C466,86 534,162 600,126 C666,86 734,162 800,126"
            fill="none"
            stroke="var(--ud-eq-c1)"
            strokeOpacity="0.2"
            strokeWidth="1"
          />
        </svg>
      </div>

      {/* Delicate bottom spectrum shimmer tying the header bars into the panel */}
      <div className="ud-eq-bg-bars">
        {BG_BARS.map((bar) => (
          <span
            key={bar.id}
            className="ud-eq-bg-bar"
            style={{
              '--ud-eq-delay': bar.delay,
              '--ud-eq-mul': bar.dur,
              '--ud-eq-idle': bar.idle
            }}
          />
        ))}
      </div>
    </div>
  );
}
