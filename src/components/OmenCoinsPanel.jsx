import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowRight, BookOpen, Sparkles, ChevronDown, Clock } from 'lucide-react';
import { useI18n } from '../i18n/useI18n.js';
import { lockBodyScroll } from '../utils/scrollLock.js';

export function InspirationCoinIcon({ className = 'w-5 h-5', active = true }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={`${className} shrink-0 transition-opacity ${active ? 'opacity-100' : 'opacity-28'}`}
      aria-hidden="true"
    >
      <circle
        cx="14"
        cy="14"
        r="11.5"
        fill={active ? '#c98a2c' : '#262328'}
        stroke={active ? '#e8ca86' : '#524b55'}
        strokeWidth="1.8"
      />
      <circle
        cx="14"
        cy="14"
        r="8.2"
        fill="none"
        stroke={active ? '#5c340e' : '#3b363e'}
        strokeWidth="1"
        strokeDasharray="2 1.5"
      />
      <path
        d="M14 7.5l1.7 4.3 4.6.3-3.5 3 1.1 4.5-3.9-2.4-3.9 2.4 1.1-4.5-3.5-3 4.6-.3z"
        fill={active ? '#f9eed0' : '#78717c'}
      />
    </svg>
  );
}

export function MaliceCoinIcon({ className = 'w-5 h-5', active = true }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={`${className} shrink-0 transition-opacity ${active ? 'opacity-100' : 'opacity-28'}`}
      aria-hidden="true"
    >
      <polygon
        points="14,2.8 25.6,23.2 2.4,23.2"
        fill={active ? '#8c2a2e' : '#262328'}
        stroke={active ? '#d89b9d' : '#524b55'}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <polygon
        points="14,7.8 20.6,20.2 7.4,20.2"
        fill="none"
        stroke={active ? '#3e1012' : '#3b363e'}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M8.8,14.4 L12.4,15.7 M19.2,14.4 L15.6,15.7"
        stroke={active ? '#f5dede' : '#78717c'}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="11.1" cy="16.2" r="0.85" fill={active ? '#fca5a5' : '#78717c'} />
      <circle cx="16.9" cy="16.2" r="0.85" fill={active ? '#fca5a5' : '#78717c'} />
      <path
        d="M8.4,18.7 Q14,22.4 19.6,18.7"
        fill="none"
        stroke={active ? '#f5dede' : '#78717c'}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChaosCoinIcon({ className = 'w-5 h-5', active = true }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={`${className} shrink-0 transition-opacity ${active ? 'opacity-100' : 'opacity-28'}`}
      aria-hidden="true"
    >
      <polygon
        points="9.4,2.6 18.6,2.6 25.4,9.4 25.4,18.6 18.6,25.4 9.4,25.4 2.6,18.6 2.6,9.4"
        fill={active ? '#583786' : '#262328'}
        stroke={active ? '#c0a9dd' : '#524b55'}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <polygon
        points="14,7.4 19.6,14 14,20.6 8.4,14"
        fill="none"
        stroke={active ? '#e6dcf3' : '#78717c'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="14" r="2.2" fill={active ? '#e8d7f5' : '#78717c'} />
    </svg>
  );
}

const COIN_SPECS = [
  {
    key: 'inspiration',
    label: 'Вдохновение',
    timing: 'Только до оглашения результата (успех/провал)',
    summary: 'Обычное вдохновение игрока: помощь героям и переброс своего d20.',
    cardClass: 'border-[#6d5939]/45 bg-gradient-to-b from-[#1a1612]/90 to-[#110e0c]/95',
    titleClass: 'text-[#e3c68a]',
    timingClass: 'text-[#d8c190]/85 border-[#6d5939]/35 bg-[#c99b4a]/[0.06]',
    trayClass:
      'border-[#8d7042]/45 bg-[radial-gradient(ellipse_75%_65%_at_50%_50%,rgba(201,155,74,0.12)_0%,rgba(14,11,9,0.92)_75%)] shadow-[inset_0_2px_12px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(227,198,138,0.12)]',
    wellClass: 'border-[#7c643c]/40 bg-[#0c0a08]/85 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]',
    wellActiveClass:
      'border-[#d2ad68]/55 bg-[#231b11]/80 shadow-[0_0_16px_rgba(201,155,74,0.22),inset_0_1px_3px_rgba(249,238,208,0.18)]',
    cornerAccent: 'border-[#b99658]/50',
    dividerClass: 'via-[#b99658]/30',
    Icon: InspirationCoinIcon,
    spends: [
      {
        name: 'Переброс (Reroll)',
        desc: 'Перебросить свой неудачный бросок d20 (нужно принять новый результат).'
      },
      {
        name: 'Помощь союзнику',
        desc: 'Дать преимущество или бонус +1d4 / +1d6 к броску другого персонажа, описав, как именно герой ему помогает.'
      },
      {
        name: 'Сюжетная деталь (Flashback)',
        desc: 'Добавить в сцену логичный элемент окружения («В таверне наверняка висит люстра» или «В рюкзаке завалялся моток верёвки»).'
      },
      {
        name: 'Смягчение удара',
        desc: 'Уменьшить входящий урон или перевести смертельный удар в тяжёлое ранение / потерю сознания.'
      }
    ]
  },
  {
    key: 'malice',
    label: 'Злорадство',
    timing: 'Только до оглашения результата (успех/провал)',
    summary: 'Переброс d20 любого NPC и точечные осложнения в моменте.',
    cardClass: 'border-[#63383b]/48 bg-gradient-to-b from-[#1a1314]/90 to-[#110c0d]/95',
    titleClass: 'text-[#d8a0a2]',
    timingClass: 'text-[#cfa2a4]/85 border-[#63383b]/40 bg-[#9b4448]/[0.06]',
    trayClass:
      'border-[#7b4347]/45 bg-[radial-gradient(ellipse_75%_65%_at_50%_50%,rgba(155,68,72,0.14)_0%,rgba(14,9,10,0.92)_75%)] shadow-[inset_0_2px_12px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(216,160,162,0.12)]',
    wellClass: 'border-[#6d3d41]/40 bg-[#0d0809]/85 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]',
    wellActiveClass:
      'border-[#ba6b6f]/55 bg-[#241315]/80 shadow-[0_0_16px_rgba(155,68,72,0.24),inset_0_1px_3px_rgba(242,222,222,0.16)]',
    cornerAccent: 'border-[#9e5b5f]/50',
    dividerClass: 'via-[#9e5b5f]/30',
    Icon: MaliceCoinIcon,
    spends: [
      {
        name: 'Переброс NPC',
        desc: 'Заставить перебросить кубик d20 у любого NPC, совершающего проверку.'
      },
      {
        name: 'Помеха или осложнение',
        desc: 'Навязать помеху броску игрока из-за внешних факторов (скользкий пол, дым в глаза, порыв ветра).'
      },
      {
        name: 'Усиление врага',
        desc: 'Враг совершает дополнительную атаку, перезаряжает опасную способность или использует особую реакцию.'
      },
      {
        name: 'Поломка / Потеря',
        desc: 'Оружие заклинило, факел погас, зелье выскользнуло из рук или закончились стрелы.'
      },
      {
        name: 'Успех ценой',
        desc: 'Игрок проходит проверку, но с неприятным побочным эффектом (взломал замок, но сломал отмычку; перепрыгнул пропасть, но выронил кошель).'
      }
    ]
  },
  {
    key: 'chaos',
    label: 'Хаос',
    timing: 'Можно даже ПОСЛЕ оглашения результата',
    summary: 'Переброс любого d20 у кого угодно и глобальное изменение сцены.',
    cardClass: 'border-[#4d3f63]/50 bg-gradient-to-b from-[#16131c]/90 to-[#0e0c13]/95',
    titleClass: 'text-[#c2b0da]',
    timingClass: 'text-[#beb0d4]/85 border-[#4d3f63]/42 bg-[#72569b]/[0.07]',
    trayClass:
      'border-[#655084]/48 bg-[radial-gradient(ellipse_75%_65%_at_50%_50%,rgba(114,86,155,0.16)_0%,rgba(11,9,15,0.92)_75%)] shadow-[inset_0_2px_12px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(194,176,218,0.12)]',
    wellClass: 'border-[#564470]/42 bg-[#0a080f]/85 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]',
    wellActiveClass:
      'border-[#9a81bd]/55 bg-[#1d1629]/80 shadow-[0_0_16px_rgba(114,86,155,0.25),inset_0_1px_3px_rgba(230,220,243,0.16)]',
    cornerAccent: 'border-[#866ea8]/50',
    dividerClass: 'via-[#866ea8]/32',
    Icon: ChaosCoinIcon,
    spends: [
      {
        name: 'Переброс любого d20',
        desc: 'Перебросить любой d20 — свой, союзника или NPC — даже после оглашения успеха/провала.'
      },
      {
        name: 'Подкрепление',
        desc: 'В бой вступает новая волна противников или появляется третья сторона конфликта.'
      },
      {
        name: 'Изменение арены',
        desc: 'Обрушивается потолок, начинается пожар, поднимается уровень воды или срабатывает скрытая ловушка.'
      },
      {
        name: 'Поворот сюжета',
        desc: 'Неожиданный предатель раскрывает себя, приходит плохая весть или срабатывает проклятие артефакта.'
      }
    ]
  }
];

function normalizeCoins(raw) {
  const clamp = (v) => Math.max(0, Math.min(3, Number(v) || 0));
  return {
    inspiration: clamp(raw?.inspiration),
    malice: clamp(raw?.malice),
    chaos: clamp(raw?.chaos)
  };
}

export default function OmenCoinsPanel({ omenCoins, onChange, showToast }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [expandedCards, setExpandedCards] = useState({});
  const toggleCardDetails = (key) => {
    setExpandedCards((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const coins = normalizeCoins(omenCoins);
  const coinLabel = (key) => {
    if (key === 'inspiration') return t('sheet.omenInsp', 'Вдохновение');
    if (key === 'malice') return t('sheet.omenMalice', 'Злорадство');
    return t('sheet.omenChaos', 'Хаос');
  };

  useEffect(() => {
    if (!open) return undefined;
    return lockBodyScroll();
  }, [open]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const setCount = (key, value) => {
    const next = { ...coins, [key]: Math.max(0, Math.min(3, value)) };
    onChange?.(next);
  };

  const handleConvert = (fromKey, toKey, fromLabel, toLabel) => {
    if (coins[fromKey] < 3) return;
    if (coins[toKey] >= 3) {
      showToast?.(`${t('sheet.omenMaxToast', 'Нельзя иметь больше 3 монет:')} ${toLabel}`);
      return;
    }
    const next = {
      ...coins,
      [fromKey]: coins[fromKey] - 3,
      [toKey]: coins[toKey] + 1
    };
    onChange?.(next);
    showToast?.(`${t('sheet.omenConvertedToast', 'Конвертация 3 → 1:')} 3× ${fromLabel} → 1× ${toLabel}`);
  };

  const canConvertInsp = coins.inspiration >= 3 && coins.malice < 3;
  const canConvertMalice = coins.malice >= 3 && coins.chaos < 3;

  return (
    <>
      <button
        type="button"
        data-action="omen-coins"
        onClick={() => setOpen(true)}
        title={t('sheet.omenBtnTitle', 'Монеты Знамения (Вдохновение / Злорадство / Хаос) — нажмите, чтобы управлять и смотреть правила')}
        className="ud-subnav-action px-2 py-1 rounded-md bg-slate-900/60 backdrop-blur-sm border border-amber-500/30 flex items-center gap-2 text-xs font-serif font-semibold text-slate-200 hover:text-amber-200 transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-1">
          <InspirationCoinIcon className="w-4 h-4" active={coins.inspiration > 0} />
          <span className="font-mono text-[11px] tabular-nums text-[#e3c68a]">{coins.inspiration}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <MaliceCoinIcon className="w-4 h-4" active={coins.malice > 0} />
          <span className="font-mono text-[11px] tabular-nums text-[#d8a0a2]">{coins.malice}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <ChaosCoinIcon className="w-4 h-4" active={coins.chaos > 0} />
          <span className="font-mono text-[11px] tabular-nums text-[#c2b0da]">{coins.chaos}</span>
        </span>
        <span className="hidden sm:inline text-slate-300 ml-0.5">{t('sheet.omenShort', 'Знамения')}</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9995] bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 font-serif"
            role="dialog"
            aria-modal="true"
            aria-label={t('sheet.omenTitle', 'Монеты Знамения')}
            onMouseDown={() => setOpen(false)}
          >
            <div
              className="ud-ornate ud-modal-polish w-full max-w-5xl max-h-[90dvh] flex flex-col overflow-hidden text-slate-100"
              onMouseDown={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <header className="shrink-0 px-5 sm:px-6 py-4 border-b border-amber-500/20 flex items-center justify-between gap-4">
                <div className="min-w-0 flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-[#dfc282] shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-lg sm:text-xl font-bold text-[#e7cf98] truncate">
                      {t('sheet.omenTitle', 'Монеты Знамения')}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {t('sheet.omenSubtitle', 'Нажимайте на монеты, чтобы добавить или снять · До 3 каждого вида · Конвертация 3 → 1 (обратно нельзя)')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="ud-modal-close w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label={t('common.close', 'Закрыть')}
                >
                  <X className="w-4 h-4" />
                </button>
              </header>

              {/* Scrollable body */}
              <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
                {/* Conversion strip */}
                <div className="flex flex-wrap items-center justify-center gap-3 py-2.5 border-y border-amber-500/15">
                  <button
                    type="button"
                    disabled={!canConvertInsp}
                    onClick={() =>
                      handleConvert('inspiration', 'malice', coinLabel('inspiration'), coinLabel('malice'))
                    }
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all ${
                      canConvertInsp
                        ? 'bg-[#2a1719]/80 border-[#9e5b5f]/55 text-[#e4b3b5] hover:bg-[#381d20] cursor-pointer'
                        : 'bg-[#121014]/60 border-slate-700/50 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <InspirationCoinIcon className="w-4 h-4" active={canConvertInsp} />
                    <span>3 {t('sheet.omenInspShort', 'Вдохн.')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                    <MaliceCoinIcon className="w-4 h-4" active={canConvertInsp} />
                    <span>1 {t('sheet.omenMalice', 'Злорадство')}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!canConvertMalice}
                    onClick={() =>
                      handleConvert('malice', 'chaos', coinLabel('malice'), coinLabel('chaos'))
                    }
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all ${
                      canConvertMalice
                        ? 'bg-[#21192e]/80 border-[#866ea8]/55 text-[#d4c4e8] hover:bg-[#2b203b] cursor-pointer'
                        : 'bg-[#121014]/60 border-slate-700/50 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <MaliceCoinIcon className="w-4 h-4" active={canConvertMalice} />
                    <span>3 {t('sheet.omenMaliceShort', 'Злорад.')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                    <ChaosCoinIcon className="w-4 h-4" active={canConvertMalice} />
                    <span>1 {t('sheet.omenChaos', 'Хаос')}</span>
                  </button>
                </div>

                {/* Round limit note */}
                <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#e3c68a]/90 bg-[#c99b4a]/[0.07] border border-[#b99658]/30 rounded-lg px-3.5 py-2">
                  <Clock className="w-3.5 h-3.5 shrink-0 text-[#dfc282]" />
                  <span>{t('sheet.omenRoundLimit', 'Не больше 1 монеты в один раунд')}</span>
                </div>

                {/* 3 Muted denomination panels */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                  {COIN_SPECS.map((spec) => {
                    const count = coins[spec.key];
                    const Icon = spec.Icon;
                    return (
                      <section
                        key={spec.key}
                        className={`rounded-xl border p-4 sm:p-5 space-y-4 ${spec.cardClass}`}
                      >
                        {/* Title row (no +/- buttons) */}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon className="w-6 h-6" active />
                            <h3 className={`text-base font-bold tracking-wide truncate ${spec.titleClass}`}>
                              {coinLabel(spec.key)}
                            </h3>
                          </div>
                          <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                            {count} / 3
                          </span>
                        </div>

                        {/* Ornate interactive coin tray */}
                        <div className={`relative rounded-xl border px-3 py-4 ${spec.trayClass}`}>
                          <span
                            aria-hidden="true"
                            className={`absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t border-l ${spec.cornerAccent} pointer-events-none`}
                          />
                          <span
                            aria-hidden="true"
                            className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t border-r ${spec.cornerAccent} pointer-events-none`}
                          />
                          <span
                            aria-hidden="true"
                            className={`absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b border-l ${spec.cornerAccent} pointer-events-none`}
                          />
                          <span
                            aria-hidden="true"
                            className={`absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b border-r ${spec.cornerAccent} pointer-events-none`}
                          />

                          <div className="flex items-center justify-center gap-3.5">
                            {[1, 2, 3].map((slot) => {
                              const active = slot <= count;
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  onClick={() => setCount(spec.key, count === slot ? slot - 1 : slot)}
                                  title={active ? t('sheet.omenRemoveTip', 'Нажмите, чтобы снять монету') : t('sheet.omenAddTip', 'Нажмите, чтобы добавить монету')}
                                  aria-label={`${coinLabel(spec.key)} #${slot}`}
                                  aria-pressed={active}
                                  className={`w-13 h-13 rounded-full border flex items-center justify-center transition-[border-color,background-color,box-shadow] duration-150 cursor-pointer ${
                                    active ? spec.wellActiveClass : spec.wellClass
                                  }`}
                                >
                                  <Icon className="w-8 h-8" active={active} />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className={`text-[11px] font-medium px-2.5 py-1.5 rounded-lg border ${spec.timingClass}`}>
                          {t(`omen.${spec.key}.timing`, spec.timing)}
                        </div>

                        {/* Spend options — only Reroll visible by default; rest collapses under arrow button */}
                        <div className="pt-1 space-y-2">
                          <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-wider font-semibold text-slate-400">
                            <BookOpen className="w-3 h-3 shrink-0" />
                            <span>{t('sheet.omenSpendHeading', 'На что тратить')}</span>
                            <span
                              aria-hidden="true"
                              className={`flex-1 h-px bg-gradient-to-r from-transparent ${spec.dividerClass} to-transparent`}
                            />
                          </div>

                          {spec.spends[0] && (
                            <div className="py-1.5 space-y-1">
                              <div className={`text-[12.5px] font-bold ${spec.titleClass}`}>
                                {t(`omen.${spec.key}.s0.name`, spec.spends[0].name)}
                              </div>
                              <p className="text-[11.5px] text-slate-300/80 leading-relaxed">
                                {t(`omen.${spec.key}.s0.desc`, spec.spends[0].desc)}
                              </p>
                            </div>
                          )}

                          <button
                            type="button"
                            aria-expanded={Boolean(expandedCards[spec.key])}
                            onClick={() => toggleCardDetails(spec.key)}
                            className={`w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-transparent hover:border-[#b99658]/25 bg-white/[0.025] hover:bg-white/[0.05] text-[11px] font-medium text-slate-400 hover:text-[#e3c68a] transition-colors cursor-pointer`}
                          >
                            <span>
                              {expandedCards[spec.key]
                                ? t('sheet.omenHideOptions', 'Скрыть подробности')
                                : t('sheet.omenMoreOptions', 'Другие варианты и описание')}
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                                expandedCards[spec.key] ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {expandedCards[spec.key] && (
                            <div className="pt-1 space-y-2">
                              <div
                                aria-hidden="true"
                                className={`h-px w-full bg-gradient-to-r from-transparent ${spec.dividerClass} to-transparent`}
                              />
                              <p className="text-xs text-slate-300/90 leading-relaxed pt-1">
                                {t(`omen.${spec.key}.summary`, spec.summary)}
                              </p>
                              <ul>
                                {spec.spends.slice(1).map((sp, idx) => (
                                  <li key={sp.name}>
                                    {idx > 0 && (
                                      <div
                                        aria-hidden="true"
                                        className={`h-px w-full bg-gradient-to-r from-transparent ${spec.dividerClass} to-transparent`}
                                      />
                                    )}
                                    <div className="py-2.5 space-y-1">
                                      <div className={`text-[12.5px] font-bold ${spec.titleClass}`}>
                                        {t(`omen.${spec.key}.s${idx + 1}.name`, sp.name)}
                                      </div>
                                      <p className="text-[11.5px] text-slate-300/80 leading-relaxed">
                                        {t(`omen.${spec.key}.s${idx + 1}.desc`, sp.desc)}
                                      </p>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </section>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
