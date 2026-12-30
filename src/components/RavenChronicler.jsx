import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { getRavenPools, pickRandomIndex } from '../constants/ravenPhrases.js';
import { useI18n } from '../i18n/useI18n.js';

const FIRST_APPEAR_MIN_MS = 420_000;
const FIRST_APPEAR_MAX_MS = 420_000;
const NEXT_APPEAR_MIN_MS = 420_000;
const NEXT_APPEAR_MAX_MS = 420_000;
const VISIBLE_DURATION_MS = 10_500;
const REACTION_DURATION_MS = 7_500;
const EXIT_TRANSITION_MS = 520;

function randomBetween(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export default function RavenChronicler({
  enabled = true,
  suppressed = false,
  rollReaction = null
}) {
  const { language, t } = useI18n();
  const [visit, setVisit] = useState(null); // { id, index, kind: 'joke' | 'crit' | 'fumble' }
  const [phase, setPhase] = useState('hidden'); // 'hidden' | 'enter' | 'exit'

  const lastJokeIdxRef = useRef(-1);
  const lastCritIdxRef = useRef(-1);
  const lastFumbleIdxRef = useRef(-1);
  const languageRef = useRef(language);
  useEffect(() => {
    languageRef.current = language;
  }, [language]);
  const lastReactionIdRef = useRef(null);
  const ambientTimerRef = useRef(null);
  const hideTimerRef = useRef(null);
  const unmountTimerRef = useRef(null);

  const clearTimers = () => {
    if (ambientTimerRef.current) {
      clearTimeout(ambientTimerRef.current);
      ambientTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (unmountTimerRef.current) {
      clearTimeout(unmountTimerRef.current);
      unmountTimerRef.current = null;
    }
  };

  const dismissNow = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setPhase('exit');
    if (unmountTimerRef.current) clearTimeout(unmountTimerRef.current);
    unmountTimerRef.current = setTimeout(() => {
      setPhase('hidden');
      setVisit(null);
    }, EXIT_TRANSITION_MS);
  };

  const showVisit = (kind, durationMs = VISIBLE_DURATION_MS) => {
    const pools = getRavenPools(languageRef.current);
    let index = 0;
    let text = '';
    if (kind === 'crit') {
      index = pickRandomIndex(pools.nat20.length, lastCritIdxRef.current);
      lastCritIdxRef.current = index;
      text = pools.nat20[index] || '';
    } else if (kind === 'fumble') {
      index = pickRandomIndex(pools.nat1.length, lastFumbleIdxRef.current);
      lastFumbleIdxRef.current = index;
      text = pools.nat1[index] || '';
    } else {
      index = pickRandomIndex(pools.jokes.length, lastJokeIdxRef.current);
      lastJokeIdxRef.current = index;
      text = pools.jokes[index] || '';
    }

    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (unmountTimerRef.current) clearTimeout(unmountTimerRef.current);

    setVisit({ id: Date.now() + Math.random(), index, kind });
    setPhase('enter');

    const effectiveDurationMs =
      kind === 'joke'
        ? Math.max(durationMs, Math.min(18_000, 5_500 + text.length * 65))
        : durationMs;

    hideTimerRef.current = setTimeout(() => {
      hideTimerRef.current = null;
      setPhase('exit');
      unmountTimerRef.current = setTimeout(() => {
        setPhase('hidden');
        setVisit(null);
      }, EXIT_TRANSITION_MS);
    }, effectiveDurationMs);
  };

  // Autonomous rare random visits (never on battle table or when disabled)
  useEffect(() => {
    if (!enabled || suppressed) {
      clearTimers();
      return undefined;
    }

    let cancelled = false;
    const scheduleNext = (isFirst) => {
      if (cancelled) return;
      const delay = isFirst
        ? randomBetween(FIRST_APPEAR_MIN_MS, FIRST_APPEAR_MAX_MS)
        : randomBetween(NEXT_APPEAR_MIN_MS, NEXT_APPEAR_MAX_MS);

      ambientTimerRef.current = setTimeout(() => {
        ambientTimerRef.current = null;
        if (cancelled) return;
        showVisit('joke', VISIBLE_DURATION_MS);
        scheduleNext(false);
      }, delay);
    };

    scheduleNext(true);

    return () => {
      cancelled = true;
      clearTimers();
    };
  }, [enabled, suppressed]);

  // Immediate reactions to Nat 20 / Nat 1 rolls (when enabled and not suppressed)
  useEffect(() => {
    if (!rollReaction?.id || rollReaction.id === lastReactionIdRef.current) return;
    lastReactionIdRef.current = rollReaction.id;
    if (!enabled || suppressed) return;
    if (rollReaction.kind === 'crit' || rollReaction.kind === 'fumble') {
      showVisit(rollReaction.kind, REACTION_DURATION_MS);
    }
  }, [rollReaction, enabled, suppressed]);

  if (!enabled || suppressed || !visit || phase === 'hidden') return null;

  const isCrit = visit.kind === 'crit';
  const isFumble = visit.kind === 'fumble';
  const isExiting = phase === 'exit';

  const bubbleClass = isCrit
    ? 'border-amber-300/80 bg-[#14100a]/95 text-amber-100 shadow-[0_12px_36px_rgba(245,158,11,0.28)]'
    : isFumble
    ? 'border-rose-500/70 bg-[#170c10]/95 text-rose-100 shadow-[0_12px_36px_rgba(190,18,60,0.28)]'
    : 'border-amber-400/55 bg-[#100e13]/95 text-slate-100 shadow-[0_12px_36px_rgba(0,0,0,0.75)]';

  const tagLabel = isCrit
    ? t('raven.tagCrit', 'НАТУРАЛЬНАЯ 20')
    : isFumble
    ? t('raven.tagFumble', 'НАТУРАЛЬНАЯ 1')
    : t('raven.tagDefault', 'ВОРОН-ЛЕТОПИСЕЦ');

  const tagClass = isCrit
    ? 'text-amber-300'
    : isFumble
    ? 'text-rose-300'
    : 'text-amber-300/85';

  const eyeColor = isCrit ? '#fde68a' : isFumble ? '#fb7185' : '#f59e0b';

  return (
    <div
      className="fixed bottom-0 right-2 sm:right-6 z-[86] flex items-end gap-2 sm:gap-3 pointer-events-none select-none font-serif"
      aria-live="polite"
    >
      {/* Speech scroll bubble */}
      <div
        role="status"
        className={`pointer-events-auto relative mb-10 sm:mb-14 max-w-[240px] sm:max-w-[300px] rounded-2xl border px-3.5 py-3 backdrop-blur-md transition-all duration-500 ${bubbleClass} ${
          isExiting
            ? 'opacity-0 translate-y-4 scale-95'
            : 'opacity-100 translate-y-0 scale-100 ud-raven-bubble-in'
        }`}
      >
        <button
          type="button"
          onClick={dismissNow}
          aria-label={t('raven.hide', 'Скрыть ворона')}
          className="absolute top-1.5 right-1.5 p-1 rounded-full text-slate-400 hover:text-amber-200 hover:bg-white/5 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        <div className={`text-[9.5px] font-bold uppercase tracking-[0.18em] pr-5 mb-1 ${tagClass}`}>
          {tagLabel}
        </div>
        <p className="text-xs sm:text-[13px] leading-snug pr-2 whitespace-pre-line">
          {(() => {
            const pools = getRavenPools(language);
            const activePool = isCrit ? pools.nat20 : isFumble ? pools.nat1 : pools.jokes;
            return activePool[visit.index] || activePool[0] || '';
          })()}
        </p>

        {/* Pointer tail toward the raven */}
        <span
          aria-hidden="true"
          className={`absolute -right-2 bottom-4 w-3.5 h-3.5 rotate-45 border-t border-r ${
            isCrit
              ? 'border-amber-300/80 bg-[#14100a]'
              : isFumble
              ? 'border-rose-500/70 bg-[#170c10]'
              : 'border-amber-400/55 bg-[#100e13]'
          }`}
        />
      </div>

      {/* Animated dark-fantasy obsidian raven peeking up from bottom-right edge */}
      <button
        type="button"
        onClick={dismissNow}
        title={t('raven.title', 'Ворон-летописец (нажмите, чтобы скрыть)')}
        aria-label={t('raven.aria', 'Ворон-летописец')}
        className={`pointer-events-auto relative -mb-2 w-[96px] h-[112px] sm:w-[116px] sm:h-[132px] cursor-pointer focus:outline-none transition-transform duration-500 ease-out ${
          isExiting ? 'translate-y-full rotate-6 opacity-0' : 'translate-y-0 rotate-0 opacity-100'
        }`}
      >
        <svg
          viewBox="0 0 120 136"
          className="w-full h-full overflow-visible drop-shadow-[0_10px_22px_rgba(0,0,0,0.85)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ud_raven_body" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#262330" />
              <stop offset="52%" stopColor="#121018" />
              <stop offset="100%" stopColor="#08070b" />
            </linearGradient>
            <linearGradient id="ud_raven_sheen" x1="0" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#635a78" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#252130" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#d97706" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="ud_raven_beak" x1="0" y1="0" x2="1" y2="0.5">
              <stop offset="0%" stopColor="#52525b" />
              <stop offset="65%" stopColor="#27272a" />
              <stop offset="100%" stopColor="#18181b" />
            </linearGradient>
            <radialGradient id="ud_raven_halo" cx="50%" cy="40%" r="50%">
              <stop offset="0%" stopColor={eyeColor} stopOpacity="0.22" />
              <stop offset="100%" stopColor={eyeColor} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle aura glow behind raven */}
          <circle cx="62" cy="54" r="46" fill="url(#ud_raven_halo)" />

          {/* Main bobbing body group */}
          <g className="ud-raven-bob">
            {/* Tail feathers */}
            <path
              d="M78 106 L104 134 L88 134 L72 114 Z"
              fill="#0b0910"
              stroke="rgba(217,169,78,0.22)"
              strokeWidth="0.7"
            />
            <path
              d="M84 102 L114 128 L100 132 L78 108 Z"
              fill="#14111c"
              stroke="rgba(217,169,78,0.18)"
              strokeWidth="0.7"
            />

            {/* Torso */}
            <path
              d="M36 92 C32 66, 48 52, 68 58 C88 64, 96 86, 94 114 C94 122, 86 128, 72 128 L42 128 C34 122, 30 108, 36 92 Z"
              fill="url(#ud_raven_body)"
              stroke="rgba(217,169,78,0.3)"
              strokeWidth="0.9"
            />

            {/* Ruffed neck feathers */}
            <path
              d="M42 64 C38 72, 42 78, 48 76 C45 83, 50 86, 56 82 C55 88, 62 88, 66 82 C70 86, 76 82, 74 74 C66 64, 52 60, 42 64 Z"
              fill="#1c1926"
              stroke="rgba(245,198,105,0.22)"
              strokeWidth="0.7"
            />

            {/* Fluttering wing */}
            <g className="ud-raven-wing">
              <path
                d="M58 68 C78 64, 98 78, 102 104 C90 106, 76 112, 64 118 C54 112, 50 92, 58 68 Z"
                fill="#16131f"
                stroke="rgba(217,169,78,0.32)"
                strokeWidth="0.9"
              />
              <path
                d="M62 72 C76 70, 90 80, 95 96 C85 96, 74 100, 64 104 C59 96, 58 84, 62 72 Z"
                fill="url(#ud_raven_sheen)"
              />
              <path
                d="M64 84 L96 90 M64 94 L98 100 M65 104 L91 107"
                stroke="rgba(245,198,105,0.22)"
                strokeWidth="0.8"
                strokeLinecap="round"
              />
            </g>

            {/* Little antique gold collar charm */}
            <path
              d="M48 64 Q60 72 72 64"
              fill="none"
              stroke="rgba(245,198,105,0.65)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <polygon
              points="60,67 63,72 60,77 57,72"
              fill={eyeColor}
              stroke="#78350f"
              strokeWidth="0.6"
            />

            {/* Expressive head group */}
            <g className="ud-raven-head">
              {/* Head silhouette */}
              <path
                d="M36 46 C36 28, 52 18, 68 24 C80 28, 84 42, 78 56 C72 66, 50 66, 40 58 C36 55, 36 51, 36 46 Z"
                fill="url(#ud_raven_body)"
                stroke="rgba(217,169,78,0.32)"
                strokeWidth="0.9"
              />
              {/* Crown sheen */}
              <path
                d="M44 34 C50 24, 64 24, 72 32 C64 28, 52 29, 44 34 Z"
                fill="url(#ud_raven_sheen)"
              />

              {/* Subtle golden feather tuft */}
              <path
                d="M68 24 Q74 16 79 18 Q74 22 72 28"
                fill="#1f1b2b"
                stroke="rgba(245,198,105,0.35)"
                strokeWidth="0.7"
              />

              {/* Beak upper */}
              <path
                d="M40 42 L8 50 L36 50 Z"
                fill="url(#ud_raven_beak)"
                stroke="rgba(217,169,78,0.3)"
                strokeWidth="0.7"
              />
              {/* Beak lower (moves while speaking) */}
              <path
                className="ud-raven-beak"
                d="M39 50 L16 53 L39 56 Z"
                fill="#1a1822"
                stroke="rgba(217,169,78,0.22)"
                strokeWidth="0.6"
              />

              {/* Blinking gleaming eye */}
              <g className="ud-raven-eye">
                <circle cx="51" cy="40" r="5" fill="#09080c" stroke="rgba(245,198,105,0.45)" strokeWidth="0.8" />
                <circle cx="50.5" cy="40" r="3" fill={eyeColor} />
                <circle cx="49.7" cy="39.2" r="1.2" fill="#09080c" />
                <circle cx="51.6" cy="38.4" r="0.85" fill="#fffbeb" />
              </g>
            </g>

            {/* Claws gripping the bottom ledge */}
            <path
              d="M46 125 L41 132 M49 125 L48 133 M53 125 L55 132 M66 125 L62 132 M69 125 L69 133 M72 125 L75 132"
              stroke="#78716c"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </button>
    </div>
  );
}
