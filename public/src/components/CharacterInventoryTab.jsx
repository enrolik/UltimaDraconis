import { useState, useRef, useEffect, useMemo } from 'react';
import {
  ArrowLeftRight,
  Coins,
  Scale,
  Droplets,
  Utensils,
  ChevronsUp,
  Package,
  Minus,
  Plus,
  Trash2,
  EyeOff,
  Shield
} from 'lucide-react';
import RichCharacterTextBlock from './RichCharacterTextBlock.jsx';
import { AdventurerSatchelIcon } from './FantasyIcons.jsx';
import { FantasySelect, FantasyNumberInput } from './FantasyControls.jsx';
import { useI18n } from '../i18n/useI18n.js';

const CARRY_SIZE_OPTIONS = [
  { value: 'Крошечный', labelKey: 'inv.size.tiny', label: 'Крошечный', hint: '×0.5' },
  { value: 'Маленький', labelKey: 'inv.size.small', label: 'Маленький', hint: '×1' },
  { value: 'Средний', labelKey: 'inv.size.medium', label: 'Средний', hint: '×1' },
  { value: 'Большой', labelKey: 'inv.size.large', label: 'Большой', hint: '×2' },
  { value: 'Огромный', labelKey: 'inv.size.huge', label: 'Огромный', hint: '×4' }
];

const COIN_VAULT_META = [
  {
    key: 'pp',
    label: 'ПМ',
    name: 'Платина',
    full: 'Платиновые монеты',
    cpValue: 1000,
    rateHint: '1 ПМ = 10 ЗМ',
    textClass: 'text-slate-100',
    accentColor: '#dce6f2',
    ringGradient: 'linear-gradient(145deg, #ffffff 0%, #c8d4e3 45%, #5b697c 100%)',
    glowColor: 'rgba(200, 218, 240, 0.35)',
    borderActive: 'border-sky-300/65',
    btnActive: 'bg-sky-400/20 border-sky-300 text-sky-100',
    symbol: '✦'
  },
  {
    key: 'gp',
    label: 'ЗМ',
    name: 'Золото',
    full: 'Золотые монеты',
    cpValue: 100,
    rateHint: 'Основная валюта',
    textClass: 'text-amber-300',
    accentColor: '#f2c15b',
    ringGradient: 'linear-gradient(145deg, #fff5c4 0%, #e0a738 46%, #744911 100%)',
    glowColor: 'rgba(240, 190, 82, 0.42)',
    borderActive: 'border-amber-400/70',
    btnActive: 'bg-amber-500/20 border-amber-400 text-amber-200',
    symbol: '◆'
  },
  {
    key: 'sp',
    label: 'СМ',
    name: 'Серебро',
    full: 'Серебряные монеты',
    cpValue: 10,
    rateHint: '10 СМ = 1 ЗМ',
    textClass: 'text-slate-200',
    accentColor: '#bcc6d4',
    ringGradient: 'linear-gradient(145deg, #f3f6fa 0%, #9fa9b8 50%, #434b57 100%)',
    glowColor: 'rgba(176, 188, 206, 0.3)',
    borderActive: 'border-slate-300/60',
    btnActive: 'bg-slate-400/20 border-slate-300 text-white',
    symbol: '◇'
  },
  {
    key: 'cp',
    label: 'ММ',
    name: 'Медь',
    full: 'Медные монеты',
    cpValue: 1,
    rateHint: '100 ММ = 1 ЗМ',
    textClass: 'text-orange-300',
    accentColor: '#d98952',
    ringGradient: 'linear-gradient(145deg, #fae0c8 0%, #c8743c 48%, #5e2e12 100%)',
    glowColor: 'rgba(214, 128, 72, 0.34)',
    borderActive: 'border-orange-400/60',
    btnActive: 'bg-orange-500/20 border-orange-400 text-orange-200',
    symbol: '●'
  }
];

function EmbossedCoinDisc({ meta, pulseKey }) {
  const idBase = `ud_coin_${meta.key}`;
  return (
    <div
      key={pulseKey}
      className={`relative w-12 h-12 shrink-0 ${pulseKey > 0 ? 'ud-coin-bounce' : ''}`}
      style={{
        filter: `drop-shadow(0 4px 10px ${meta.glowColor})`
      }}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <defs>
          <radialGradient id={`${idBase}_face`} cx="32%" cy="28%" r="72%">
            <stop
              offset="0%"
              stopColor={
                meta.key === 'pp'
                  ? '#ffffff'
                  : meta.key === 'gp'
                  ? '#fff7cc'
                  : meta.key === 'sp'
                  ? '#f8fafc'
                  : '#fce0c4'
              }
            />
            <stop
              offset="48%"
              stopColor={
                meta.key === 'pp'
                  ? '#c6d3e1'
                  : meta.key === 'gp'
                  ? '#dda435'
                  : meta.key === 'sp'
                  ? '#9aa4b2'
                  : '#c6733b'
              }
            />
            <stop
              offset="100%"
              stopColor={
                meta.key === 'pp'
                  ? '#556376'
                  : meta.key === 'gp'
                  ? '#6b420f'
                  : meta.key === 'sp'
                  ? '#3d4551'
                  : '#5a2b10'
              }
            />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="30" fill={`url(#${idBase}_face)`} />
        <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
        <circle
          cx="32"
          cy="32"
          r="22.5"
          fill="none"
          stroke="rgba(0,0,0,0.28)"
          strokeWidth="1.8"
          strokeDasharray="3 2.2"
        />
        <circle cx="32" cy="32" r="20" fill="none" stroke="rgba(255,255,255,0.26)" strokeWidth="0.8" />
        <text
          x="32"
          y="37"
          textAnchor="middle"
          fontSize="14"
          fontWeight="800"
          fill="rgba(28,18,8,0.68)"
          style={{ fontFamily: 'serif', letterSpacing: '0.04em' }}
        >
          {meta.label}
        </text>
        <text
          x="31.5"
          y="36.2"
          textAnchor="middle"
          fontSize="14"
          fontWeight="800"
          fill="rgba(255,252,238,0.88)"
          style={{ fontFamily: 'serif', letterSpacing: '0.04em' }}
        >
          {meta.label}
        </text>
      </svg>
    </div>
  );
}

function CarryGauge({ currentWeight, maxCapacity, t }) {
  const safeMax = Math.max(1, maxCapacity);
  const ratio = Math.max(0, currentWeight / safeMax);
  const clamped = Math.min(1, ratio);
  const pct = Math.round(ratio * 100);

  // Semicircle path math
  const r = 64;
  const cx = 80;
  const cy = 78;
  const circumference = Math.PI * r;
  const dashOffset = circumference * (1 - clamped);

  const isOver = currentWeight > safeMax;
  const isHeavy = !isOver && ratio >= 0.66;
  const strokeColor = isOver ? '#f43f5e' : isHeavy ? '#f59e0b' : '#eab308';
  const statusText = isOver
    ? t('inv.carryOver')
    : isHeavy
    ? t('inv.carryHeavy')
    : t('inv.carryLight');
  const statusClass = isOver
    ? 'text-rose-300'
    : isHeavy
    ? 'text-amber-300'
    : 'text-emerald-300';

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-44 h-24">
        <svg viewBox="0 0 160 92" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="udCarryGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={isOver ? '#fb7185' : '#fde68a'} />
              <stop offset="100%" stopColor={strokeColor} />
            </linearGradient>
          </defs>
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="rgba(148,163,184,0.18)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="url(#udCarryGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition: 'stroke-dashoffset 420ms cubic-bezier(0.16, 1, 0.3, 1), stroke 220ms ease',
              filter: `drop-shadow(0 0 8px ${strokeColor}66)`
            }}
          />
        </svg>
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center text-center leading-tight">
          <div className="font-mono tabular-nums text-xl font-bold text-slate-100">
            {Number.isInteger(currentWeight) ? currentWeight : currentWeight.toFixed(1)}
            <span className="text-xs font-normal text-slate-400"> / {maxCapacity}</span>
          </div>
          <div className={`text-[11px] font-semibold mt-0.5 ${statusClass}`}>
            {statusText} · {pct}%
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CharacterInventoryTab({
  activeChar,
  carryCapacity,
  pushDragLift,
  dailyFoodWater,
  creatureSize,
  onUpdateChar,
  onRoll,
  showToast
}) {
  const { language, t } = useI18n();
  const numLocale = language === 'uk' ? 'uk-UA' : language === 'en' ? 'en-US' : 'ru-RU';
  const coinVaultMeta = useMemo(
    () =>
      COIN_VAULT_META.map((c) => ({
        ...c,
        label: t(`inv.coin.${c.key}.label`, c.label),
        name: t(`inv.coin.${c.key}.name`, c.name),
        full: t(`inv.coin.${c.key}.full`, c.full),
        rateHint: t(`inv.coin.${c.key}.rate`, c.rateHint)
      })),
    [t]
  );
  const carrySizeOptions = useMemo(
    () =>
      CARRY_SIZE_OPTIONS.map((opt) => ({
        ...opt,
        label: t(opt.labelKey, opt.label)
      })),
    [t]
  );

  const [converterOpen, setConverterOpen] = useState(false);
  const [coinFrom, setCoinFrom] = useState('cp');
  const [coinTo, setCoinTo] = useState('sp');
  const [coinAmountInput, setCoinAmountInput] = useState('10');
  const [coinPulses, setCoinPulses] = useState({ pp: 0, gp: 0, sp: 0, cp: 0 });
  const [treasuryBurst, setTreasuryBurst] = useState(0);
  const timersRef = useRef([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, []);

  const triggerCoinsPulse = (keys = []) => {
    setCoinPulses((prev) => {
      const next = { ...prev };
      keys.forEach((k) => {
        next[k] = (next[k] || 0) + 1;
      });
      return next;
    });
  };

  const triggerTreasuryBurst = () => {
    setTreasuryBurst((k) => k + 1);
  };

  const wallet = {
    pp: Math.max(0, Number(activeChar.currency?.pp) || 0),
    gp: Math.max(0, Number(activeChar.currency?.gp) || 0),
    sp: Math.max(0, Number(activeChar.currency?.sp) || 0),
    cp: Math.max(0, Number(activeChar.currency?.cp) || 0)
  };

  const totalCp = wallet.pp * 1000 + wallet.gp * 100 + wallet.sp * 10 + wallet.cp;
  const totalGpFormatted = (totalCp / 100).toLocaleString(numLocale, {
    minimumFractionDigits: totalCp % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  });
  const totalCoinsCount = wallet.pp + wallet.gp + wallet.sp + wallet.cp;
  const coinsWeightLb = Math.round((totalCoinsCount / 50) * 10) / 10;
  const gearWeightLb = Math.max(0, Number(activeChar.gearWeight) || 0);

  const backpackItems = useMemo(
    () => (Array.isArray(activeChar.backpackItems) ? activeChar.backpackItems : []),
    [activeChar.backpackItems]
  );

  const compendiumItemsWeightLb = useMemo(
    () =>
      Math.round(
        backpackItems.reduce(
          (sum, it) =>
            sum + Math.max(0, Number(it?.weight) || 0) * Math.max(1, Number(it?.quantity) || 1),
          0
        ) * 10
      ) / 10,
    [backpackItems]
  );

  const totalWeightLb = useMemo(
    () => Math.round((coinsWeightLb + gearWeightLb + compendiumItemsWeightLb) * 10) / 10,
    [coinsWeightLb, gearWeightLb, compendiumItemsWeightLb]
  );

  const trackEncumbrance = activeChar.trackEncumbrance !== false;
  const canConsolidate = wallet.cp >= 10 || wallet.sp >= 10 || wallet.gp >= 10;

  const updateBackpackItem = (instanceId, updater) => {
    const next = backpackItems.map((it) =>
      it.instanceId === instanceId ? updater(it) : it
    );
    onUpdateChar({ backpackItems: next });
  };

  const removeBackpackItem = (instanceId) => {
    const next = backpackItems.filter((it) => it.instanceId !== instanceId);
    onUpdateChar({ backpackItems: next });
  };

  const setCoinDirect = (key, rawVal) => {
    const cleaned = String(rawVal).replace(/\D/g, '');
    onUpdateChar({
      currency: {
        ...activeChar.currency,
        [key]: cleaned === '' ? '' : parseInt(cleaned, 10)
      }
    });
  };

  const normalizeCoinBlur = (key) => {
    if (activeChar.currency?.[key] === '') {
      onUpdateChar({ currency: { ...activeChar.currency, [key]: 0 } });
    }
  };

  const adjustCoin = (key, delta) => {
    const current = Math.max(0, Number(activeChar.currency?.[key]) || 0);
    const nextVal = Math.max(0, current + delta);
    if (nextVal === current) return;
    onUpdateChar({
      currency: {
        ...activeChar.currency,
        [key]: nextVal
      }
    });
    triggerCoinsPulse([key]);
  };

  const handleConsolidateAll = () => {
    if (!canConsolidate) return;
    const nextPp = Math.floor(totalCp / 1000);
    const remPp = totalCp % 1000;
    const nextGp = Math.floor(remPp / 100);
    const remGp = remPp % 100;
    const nextSp = Math.floor(remGp / 10);
    const nextCp = remGp % 10;
    onUpdateChar({
      currency: {
        ...activeChar.currency,
        pp: nextPp,
        gp: nextGp,
        sp: nextSp,
        cp: nextCp
      }
    });
    triggerCoinsPulse(['pp', 'gp', 'sp', 'cp']);
    triggerTreasuryBurst();
    showToast?.(
      `${t('inv.consolidatedToast')} ${nextPp} ${t('inv.coin.pp.label')}, ${nextGp} ${t('inv.coin.gp.label')}, ${nextSp} ${t('inv.coin.sp.label')}, ${nextCp} ${t('inv.coin.cp.label')}`
    );
  };

  // Exchange math
  const fromMeta = coinVaultMeta.find((c) => c.key === coinFrom) || coinVaultMeta[3];
  const toMeta = coinVaultMeta.find((c) => c.key === coinTo) || coinVaultMeta[2];
  const availFrom = wallet[fromMeta.key];
  const rawAmount = Math.max(0, parseInt(String(coinAmountInput || '0').replace(/\D/g, ''), 10) || 0);
  const isSame = fromMeta.key === toMeta.key;
  const isBreakingDown = !isSame && fromMeta.cpValue > toMeta.cpValue;
  const rate = isSame
    ? 1
    : isBreakingDown
    ? fromMeta.cpValue / toMeta.cpValue
    : toMeta.cpValue / fromMeta.cpValue;
  const stepUnit = isBreakingDown ? 1 : rate;
  const maxConvertible = isSame
    ? 0
    : isBreakingDown
    ? availFrom
    : Math.floor(availFrom / rate) * rate;
  const usable = Math.min(availFrom, rawAmount);
  const gained = isSame ? 0 : isBreakingDown ? usable * rate : Math.floor(usable / rate);
  const spent = isSame ? 0 : isBreakingDown ? usable : gained * rate;

  const pickOtherKey = (k) => {
    if (k === 'cp') return 'sp';
    if (k === 'sp') return 'gp';
    if (k === 'gp') return 'sp';
    return 'gp';
  };

  const getDefaultUnit = (fKey, tKey) => {
    const f = COIN_VAULT_META.find((c) => c.key === fKey);
    const t = COIN_VAULT_META.find((c) => c.key === tKey);
    if (!f || !t || f.cpValue >= t.cpValue) return '1';
    return String(t.cpValue / f.cpValue);
  };

  const handleSelectFrom = (nextFromKey) => {
    const nextToKey = nextFromKey === coinTo ? pickOtherKey(nextFromKey) : coinTo;
    setCoinFrom(nextFromKey);
    if (nextToKey !== coinTo) setCoinTo(nextToKey);
    setCoinAmountInput(getDefaultUnit(nextFromKey, nextToKey));
  };

  const handleSelectTo = (nextToKey) => {
    const nextFromKey = nextToKey === coinFrom ? pickOtherKey(nextToKey) : coinFrom;
    setCoinTo(nextToKey);
    if (nextFromKey !== coinFrom) setCoinFrom(nextFromKey);
    setCoinAmountInput(getDefaultUnit(nextFromKey, nextToKey));
  };

  const handleSwapCoins = () => {
    const nextFrom = toMeta.key;
    const nextTo = fromMeta.key;
    setCoinFrom(nextFrom);
    setCoinTo(nextTo);
    setCoinAmountInput(getDefaultUnit(nextFrom, nextTo));
  };

  const handleExecuteExchange = () => {
    if (spent <= 0 || gained <= 0 || isSame) return;
    onUpdateChar({
      currency: {
        ...activeChar.currency,
        pp: wallet.pp,
        gp: wallet.gp,
        sp: wallet.sp,
        cp: wallet.cp,
        [fromMeta.key]: wallet[fromMeta.key] - spent,
        [toMeta.key]: wallet[toMeta.key] + gained
      }
    });
    triggerCoinsPulse([fromMeta.key, toMeta.key]);
    triggerTreasuryBurst();
    showToast?.(`${t('inv.exchangeToast')} ${spent} ${fromMeta.label} → ${gained} ${toMeta.label}`);
  };

  return (
    <div className="ud-backpack-scope ud-tab-reveal space-y-5 font-serif">
      {/* TREASURY & COIN VAULT */}
      <section className="ud-ornate relative bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 sm:p-6 overflow-hidden">
        {treasuryBurst > 0 && (
          <div
            key={treasuryBurst}
            className="ud-treasury-burst pointer-events-none absolute inset-0 rounded-2xl"
            style={{
              background:
                'radial-gradient(circle at 50% 40%, rgba(250, 210, 110, 0.28) 0%, rgba(250, 210, 110, 0.05) 45%, transparent 72%)'
            }}
          />
        )}

        <div className="relative z-10 space-y-5">
          {/* Header summary */}
          <div className="ud-bp-panel-header flex flex-col items-center text-center gap-2.5">
            <h3 className="ud-bp-panel-title ud-section-title text-lg sm:text-xl font-bold text-amber-300 tracking-wide flex items-center justify-center gap-2.5 w-full">
              <Coins className="w-5 h-5 shrink-0" />
              <span>{t('inv.title')}</span>
            </h3>
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400 tabular-nums">
              <span>
                {t('inv.total')}{' '}
                <strong className="text-amber-300 font-mono">
                  {totalGpFormatted} {t('inv.coin.gp.label')}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t('inv.coinsCount')} {totalCoinsCount.toLocaleString(numLocale)} {t('inv.pcs')}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t('inv.purseWeight')} {coinsWeightLb} {t('inv.lbShort')}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
              {canConsolidate && (
                <button
                  type="button"
                  onClick={handleConsolidateAll}
                  className="px-3.5 py-2 rounded-xl bg-slate-950/70 hover:bg-slate-900 border border-amber-400/45 hover:border-amber-300 text-amber-200 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  title={t('inv.consolidateTitle')}
                >
                  <ChevronsUp className="w-4 h-4 text-amber-300" />
                  <span>{t('inv.consolidate')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setConverterOpen((prev) => !prev)}
                aria-expanded={converterOpen}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  converterOpen
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-950/70 border-slate-700/80 text-slate-200 hover:border-amber-400/60 hover:text-amber-200'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{t('inv.exchange')}</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateChar({ trackEncumbrance: !trackEncumbrance })}
                aria-pressed={trackEncumbrance}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  trackEncumbrance
                    ? 'bg-emerald-500/15 border-emerald-400/55 text-emerald-200 hover:bg-emerald-500/25'
                    : 'bg-slate-950/70 border-amber-500/45 text-amber-200 hover:border-amber-400 hover:bg-amber-500/15'
                }`}
                title={trackEncumbrance ? t('inv.encHideTitle') : t('inv.encShowTitle')}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>{trackEncumbrance ? t('inv.encOn') : t('inv.encOff')}</span>
              </button>
            </div>
          </div>

          {/* 4 sculpted metallic coin medallion cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {coinVaultMeta.map((meta, idx) => {
              const pulseKey = coinPulses[meta.key] || 0;
              const value = activeChar.currency?.[meta.key] ?? '';
              return (
                <div
                  key={meta.key}
                  data-coin={meta.key}
                  style={{ animationDelay: `${idx * 50}ms` }}
                  className="ud-card-enter ud-coin-vault-card relative rounded-2xl bg-slate-950/70 border border-slate-800/90 hover:border-amber-400/45 p-4 overflow-hidden transition-colors"
                >
                  {/* Hover metallic sheen */}
                  <div
                    className="ud-coin-hover-sheen pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 opacity-0"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(255, 248, 224, 0.22) 50%, transparent 100%)'
                    }}
                  />
                  {/* Change shimmer burst */}
                  {pulseKey > 0 && (
                    <div
                      key={pulseKey}
                      className="ud-coin-shimmer-layer pointer-events-none absolute inset-y-0 -left-1/3 w-1/2 opacity-0"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 0%, rgba(255, 246, 204, 0.36) 50%, transparent 100%)'
                      }}
                    />
                  )}

                  <div className="relative z-10 flex items-center gap-3.5">
                    <EmbossedCoinDisc meta={meta} pulseKey={pulseKey} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className={`text-xs font-bold ${meta.textClass}`}>{meta.name}</span>
                        <span className="text-[11px] text-slate-400 tabular-nums">{meta.rateHint}</span>
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={value}
                        aria-label={meta.full}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => setCoinDirect(meta.key, e.target.value)}
                        onBlur={() => normalizeCoinBlur(meta.key)}
                        className="mt-1 w-full bg-slate-950/60 border border-slate-700/70 rounded-xl px-2.5 py-1.5 font-mono tabular-nums text-xl font-bold text-slate-100 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  {/* Quick tactile adjustment buttons */}
                  <div className="relative z-10 mt-3 grid grid-cols-4 gap-1.5 font-mono tabular-nums text-xs">
                    {[-10, -1, 1, 10].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => adjustCoin(meta.key, delta)}
                        disabled={delta < 0 && wallet[meta.key] <= 0}
                        className={`py-1.5 rounded-lg border font-bold transition-colors disabled:opacity-30 ${
                          delta > 0
                            ? 'bg-slate-950/65 border-slate-700/80 text-amber-200 hover:border-amber-400/70 hover:bg-slate-900'
                            : 'bg-slate-950/45 border-slate-800 text-slate-300 hover:border-rose-400/55 hover:text-rose-200'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Exchange drawer */}
          {converterOpen && (
            <div className="ud-card-enter pt-4 border-t border-slate-800/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 mr-1">{t('inv.give')}</span>
                    {coinVaultMeta.map((c) => (
                      <button
                        key={`from_${c.key}`}
                        type="button"
                        onClick={() => handleSelectFrom(c.key)}
                        className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold transition-colors whitespace-nowrap ${
                          coinFrom === c.key
                            ? c.btnActive
                            : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleSwapCoins}
                    className="p-2 rounded-lg bg-slate-950/70 border border-slate-800 text-slate-300 hover:text-amber-300 hover:border-amber-400/60 transition-colors"
                    title={t('inv.swapTitle')}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 mr-1">{t('inv.receive')}</span>
                    {coinVaultMeta.map((c) => (
                      <button
                        key={`to_${c.key}`}
                        type="button"
                        onClick={() => handleSelectTo(c.key)}
                        className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold transition-colors whitespace-nowrap ${
                          coinTo === c.key
                            ? c.btnActive
                            : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-xs text-slate-400 tabular-nums">
                  {t('inv.rate')}{' '}
                  <span className="font-mono text-slate-200">
                    {isBreakingDown
                      ? `1 ${fromMeta.label} = ${rate} ${toMeta.label}`
                      : `${rate} ${fromMeta.label} = 1 ${toMeta.label}`}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/70 border border-slate-800/80 rounded-xl px-4 py-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setCoinAmountInput(String(Math.max(0, rawAmount - stepUnit)))}
                      disabled={rawAmount <= 0}
                      className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 font-mono font-bold text-slate-200 hover:border-amber-400 disabled:opacity-35"
                    >
                      −
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={coinAmountInput}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setCoinAmountInput(e.target.value.replace(/\D/g, ''))}
                      onBlur={() => {
                        if (coinAmountInput === '') setCoinAmountInput('0');
                      }}
                      className="w-20 h-8 px-2 rounded-lg bg-slate-900 border border-slate-700 font-mono tabular-nums text-sm text-center text-slate-100 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCoinAmountInput(String(Math.min(availFrom, rawAmount + stepUnit)))
                      }
                      disabled={rawAmount >= availFrom}
                      className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 font-mono font-bold text-slate-200 hover:border-amber-400 disabled:opacity-35"
                    >
                      +
                    </button>
                    <span className={`text-xs font-mono font-bold ml-1 ${fromMeta.textClass}`}>
                      {fromMeta.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {[1, 5, 10].map((mult) => {
                      const presetAmt = mult * stepUnit;
                      return (
                        <button
                          key={mult}
                          type="button"
                          disabled={availFrom < presetAmt}
                          onClick={() => setCoinAmountInput(String(presetAmt))}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-600 text-xs font-mono tabular-nums text-slate-300 disabled:opacity-35"
                        >
                          {presetAmt}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      disabled={maxConvertible <= 0}
                      onClick={() => setCoinAmountInput(String(maxConvertible))}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-amber-400/60 text-xs font-semibold text-amber-300 disabled:opacity-35"
                    >
                      {t('inv.max')}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-xs font-mono tabular-nums text-slate-300">
                    {spent > 0 && gained > 0 ? (
                      <>
                        <span className={fromMeta.textClass}>
                          −{spent} {fromMeta.label}
                        </span>
                        <span className="mx-1.5 text-slate-500">→</span>
                        <span className={`font-bold ${toMeta.textClass}`}>
                          +{gained} {toMeta.label}
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-500">{t('inv.notEnoughCoins')}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleExecuteExchange}
                    disabled={spent <= 0 || gained <= 0}
                    className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 disabled:bg-slate-800 disabled:border-slate-700 disabled:text-slate-500 text-amber-200 font-bold text-xs transition-colors whitespace-nowrap"
                  >
                    {t('inv.doExchange')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* GEAR & CARRY CAPACITY SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Equipment rich chronicle + compendium items */}
        <div
          className={`${
            trackEncumbrance ? 'lg:col-span-8' : 'lg:col-span-12'
          } ud-ornate bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 sm:p-6 flex flex-col space-y-4`}
        >
          <div className="ud-bp-panel-header flex flex-col items-center text-center gap-1.5">
            <h3 className="ud-bp-panel-title ud-section-title text-base sm:text-lg font-bold text-amber-300 flex items-center justify-center gap-2 w-full">
              <AdventurerSatchelIcon className="w-5 h-5 shrink-0" />
              <span>{t('inv.gearTitle')}</span>
            </h3>
            <p className="text-xs text-slate-400">{t('inv.gearSubtitle')}</p>
            {!trackEncumbrance && (
              <button
                type="button"
                onClick={() => onUpdateChar({ trackEncumbrance: true })}
                className="mt-1 px-3 py-1 rounded-xl bg-slate-950/75 hover:bg-slate-900 border border-amber-500/35 hover:border-amber-400/70 text-[11px] font-semibold text-amber-200/90 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title={t('inv.enableEncTitle')}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>{t('inv.enableEnc')}</span>
              </button>
            )}
          </div>

          {backpackItems.length > 0 && (
            <div className="ud-bp-items-block space-y-2 pb-3 border-b border-slate-800/70">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="font-bold uppercase tracking-wider text-amber-300/90 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" />
                  {t('inv.compendiumItems')} ({backpackItems.length})
                </span>
                {trackEncumbrance && (
                  <span className="font-mono tabular-nums text-slate-300">
                    {t('inv.listWeight')}{' '}
                    <strong className="text-amber-300">{compendiumItemsWeightLb}</strong>{' '}
                    {t('inv.lbShort')}
                  </span>
                )}
              </div>

              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5 ud-homm-scroll">
                {backpackItems.map((it) => {
                  const qty = Math.max(1, Number(it.quantity) || 1);
                  const unitW = Math.max(0, Number(it.weight) || 0);
                  const subW = Math.round(unitW * qty * 10) / 10;
                  const canEquip = Boolean(it.equippable);
                  return (
                    <div
                      key={it.instanceId || it.id}
                      data-equipped={it.equipped ? 'true' : 'false'}
                      className="ud-bp-item-row flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-100 truncate">
                            {it.name}
                          </span>
                          {it.category && (
                            <span className="text-[10px] text-slate-400">{it.category}</span>
                          )}
                          {it.rarity && (
                            <span className="text-[10px] text-amber-300/90 font-semibold">
                              · {it.rarity}
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] font-mono text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                          {it.damage && <span className="text-rose-300">{it.damage}</span>}
                          {it.ac && (
                            <span className="text-sky-300">
                              {t('inv.acShort')} {it.ac}
                            </span>
                          )}
                          <span>
                            {subW} {t('inv.lbShort')}
                            {qty > 1 ? ` (${unitW} × ${qty})` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {canEquip && (
                          <button
                            type="button"
                            onClick={() =>
                              updateBackpackItem(it.instanceId, (prev) => ({
                                ...prev,
                                equipped: !prev.equipped
                              }))
                            }
                            data-active={it.equipped ? 'true' : 'false'}
                            className="ud-bp-equip-btn px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            title={t('inv.equipTitle')}
                          >
                            <Shield className="w-3 h-3" />
                            <span>{it.equipped ? t('inv.equipped') : t('inv.equip')}</span>
                          </button>
                        )}

                        <div className="inline-flex items-center rounded-lg border border-slate-700/80 bg-slate-950/75 overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              qty <= 1
                                ? removeBackpackItem(it.instanceId)
                                : updateBackpackItem(it.instanceId, (prev) => ({
                                    ...prev,
                                    quantity: Math.max(1, (Number(prev.quantity) || 1) - 1)
                                  }))
                            }
                            className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                            aria-label={t('inv.qtyDec')}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-1.5 text-[11px] font-mono font-bold text-amber-200 tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateBackpackItem(it.instanceId, (prev) => ({
                                ...prev,
                                quantity: (Number(prev.quantity) || 1) + 1
                              }))
                            }
                            className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                            aria-label={t('inv.qtyInc')}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeBackpackItem(it.instanceId)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/50 transition-colors cursor-pointer"
                          title={t('inv.removeItemTitle')}
                          aria-label={t('inv.removeItemAria')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex-1">
            <RichCharacterTextBlock
              key={`${activeChar.id}_equipment`}
              value={activeChar.equipment || ''}
              onChange={(val) => onUpdateChar({ equipment: val })}
              placeholder={t('inv.gearPlaceholder')}
              minHeight={260}
              onRoll={onRoll}
              rollLabel={t('inv.gearTitle')}
            />
          </div>
        </div>

        {/* Carrying Capacity & Supplies panel (Optional per character!) */}
        {trackEncumbrance && (
          <div className="lg:col-span-4 ud-ornate bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <h3 className="ud-bp-panel-title ud-section-title text-base font-bold text-amber-300 flex items-center justify-center gap-2 w-full text-center">
                  <Scale className="w-4 h-4 shrink-0" />
                  <span>{t('inv.encTitle')}</span>
                </h3>
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => onUpdateChar({ trackEncumbrance: false })}
                    className="text-[10.5px] text-slate-500 hover:text-amber-300 inline-flex items-center gap-1 transition-colors cursor-pointer"
                    title={t('inv.disableEncTitle')}
                  >
                    <EyeOff className="w-3 h-3" />
                    <span>{t('inv.disableEnc')}</span>
                  </button>
                </div>
              </div>

              <CarryGauge currentWeight={totalWeightLb} maxCapacity={carryCapacity} t={t} />

              {/* Weight breakdown */}
              <div className="space-y-2.5 pt-2 border-t border-slate-800/70 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5 text-amber-300/80" /> {t('inv.coinsWeight')}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-100">
                    {coinsWeightLb} {t('inv.lbShort')}
                  </span>
                </div>

                {backpackItems.length > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-amber-300/80" /> {t('inv.itemsWeight')}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-amber-200">
                      {compendiumItemsWeightLb} {t('inv.lbShort')}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-sky-300/80" /> {t('inv.otherWeight')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <FantasyNumberInput
                      accent="gold"
                      compact
                      stepper
                      step={0.5}
                      min={0}
                      max={9999}
                      value={activeChar.gearWeight ?? 0}
                      onChange={(val) => onUpdateChar({ gearWeight: Math.max(0, Number(val) || 0) })}
                      className="w-24"
                      inputClassName="text-xs py-1"
                      title={t('inv.otherWeightTitle')}
                    />
                    <span className="text-slate-500">{t('inv.lbShort')}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/60">
                  <span className="text-slate-400">{t('inv.pushDragLift')}</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-200">
                    {t('inv.upTo')} {pushDragLift} {t('inv.lbShort')}
                  </span>
                </div>
              </div>

              {/* Creature size */}
              <div className="space-y-1.5 pt-2 border-t border-slate-800/70">
                <label className="text-xs font-semibold text-slate-400 block">
                  {t('inv.creatureSize')}
                </label>
                <FantasySelect
                  accent="gold"
                  value={creatureSize}
                  options={carrySizeOptions}
                  onChange={(val) => onUpdateChar({ size: val })}
                  triggerClassName="py-2 rounded-xl"
                  title={t('inv.creatureSizeTitle')}
                />
              </div>
            </div>

            {/* Daily rations */}
            <div className="pt-3 border-t border-slate-800/70 space-y-2">
              <div className="text-xs font-semibold text-slate-400">{t('inv.rations')}</div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-slate-950/55 border border-slate-800/80 px-3 py-2 flex items-center gap-2">
                  <Utensils className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400">{t('inv.food')}</div>
                    <div className="font-semibold text-slate-100 truncate">{dailyFoodWater.food}</div>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/55 border border-slate-800/80 px-3 py-2 flex items-center gap-2">
                  <Droplets className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400">{t('inv.water')}</div>
                    <div className="font-semibold text-slate-100 truncate">{dailyFoodWater.water}</div>
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 pt-1">{t('inv.weightNote')}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
