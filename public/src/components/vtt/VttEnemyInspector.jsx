import { useState } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import {
  Skull,
  Eye,
  EyeOff,
  Trash2,
  X,
  Crown,
  SlidersHorizontal,
  RotateCcw,
  Wand2,
  ChevronDown,
  FlaskConical,
  ArrowDownToLine,
  Sparkles,
  Shield,
  Ghost,
  CircleDot
} from 'lucide-react';
import { db, appId } from '../../firebase.js';
import { ABILITIES, TOKEN_CONDITIONS } from '../../constants/dnd.js';
import { getModifier, formatMod, getNowTimestamp } from '../../utils/dndHelpers.js';
import DiceFormulaText from '../DiceFormulaText.jsx';
import BossEntranceConfigEditor from '../BossEntranceConfigEditor.jsx';
import {
  resolveBossEntranceConfig,
  shouldUseBossEntrance
} from '../../utils/bossEntrance.js';
import { getBestiaryArtwork, getBestiaryCardImage } from '../../constants/bestiaryArt.js';
import { useI18n } from '../../i18n/useI18n.js';

export function TokenConditionIcon({ id, className = 'w-3 h-3' }) {
  switch (id) {
    case 'blinded':
      return <EyeOff className={className} aria-hidden="true" />;
    case 'poisoned':
      return <FlaskConical className={className} aria-hidden="true" />;
    case 'prone':
      return <ArrowDownToLine className={className} aria-hidden="true" />;
    case 'concentration':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'cover':
      return <Shield className={className} aria-hidden="true" />;
    case 'invisible':
      return <Ghost className={className} aria-hidden="true" />;
    default:
      return <CircleDot className={className} aria-hidden="true" />;
  }
}

export default function VttEnemyInspector({
  et,
  sb,
  bestiaryEntries,
  isCombatActive,
  roomCode,
  expandedEnemySpellId,
  setExpandedEnemySpellId,
  updateToken,
  deleteToken,
  setSelectedMapTokenId,
  buildMonsterStatblockSnapshot,
  showToast,
  onRoll
}) {
  const { t } = useI18n();
  const [bossConfigOpen, setBossConfigOpen] = useState(false);

  if (!et) return null;

  const condList = Array.isArray(et.conditions) ? et.conditions : [];
  const hpCur = Number(et.hpCurrent ?? 0);
  const hpMax = Math.max(1, Number(et.hpMax ?? 1));
  const hpPct = Math.max(0, Math.min(100, (hpCur / hpMax) * 100));
  const hpBarClass =
    hpPct > 50 ? 'bg-emerald-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500';
  const isHidden = Boolean(et.hiddenForPlayers);

  return (
    <div
      data-vtt-ui="true"
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className={`absolute top-14 xl:top-3 right-3 ${
        isCombatActive ? 'bottom-[120px]' : 'bottom-3'
      } z-30 w-[calc(100vw-24px)] max-w-[336px] pointer-events-auto`}
    >
      <aside className="ud-ornate relative w-full h-full flex flex-col bg-slate-950/95 backdrop-blur-xl border border-rose-500/40 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.82)] text-slate-100 overflow-hidden">
        {/* Шапка существа */}
        <div className="flex items-start gap-3 p-3 border-b border-slate-800/90 bg-slate-900/70 shrink-0">
          <div className="w-14 h-14 rounded-xl bg-slate-950 border border-rose-500/50 overflow-hidden flex items-center justify-center shrink-0">
            {(() => {
              const artMeta = et.monsterId ? getBestiaryArtwork(et.monsterId) : null;
              const imgUrl = et.avatar || (et.monsterId ? getBestiaryCardImage({ id: et.monsterId }) : '');
              const isBestiaryArt = Boolean(
                artMeta && (!et.avatar || et.avatar === artMeta.thumbUrl || et.avatar === artMeta.url)
              );
              return imgUrl ? (
                <img
                  src={imgUrl}
                  alt={et.name}
                  loading="lazy"
                  decoding="async"
                  style={isBestiaryArt ? { objectPosition: artMeta.objectPosition || '50% 22%' } : undefined}
                  className={`w-full h-full ${
                    isBestiaryArt || et.tokenImageFit === 'cover' ? 'object-cover' : 'object-contain'
                  }`}
                />
              ) : (
                <Skull className="w-7 h-7 text-rose-400/60" />
              );
            })()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-sm font-extrabold text-amber-300 leading-tight truncate">
                {et.name}
              </h3>
              {sb?.cr && (
                <span className="px-1.5 py-0.5 rounded bg-rose-950/80 border border-rose-500/40 text-rose-300 font-mono text-[10px] font-bold shrink-0">
                  {t('enemyInsp.crShort')} {sb.cr}
                </span>
              )}
            </div>
            <p className="text-[11px] italic text-slate-400 mt-0.5 truncate">
              {sb
                ? `${sb.size} ${sb.creatureType}`
                : t('enemyInsp.noTemplate')}
            </p>
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const nextHidden = !isHidden;
                  const useBoss = shouldUseBossEntrance(et);
                  updateToken(et.id, {
                    hiddenForPlayers: nextHidden,
                    ...(useBoss
                      ? { bossRevealAt: nextHidden ? 0 : getNowTimestamp() }
                      : {})
                  });
                  showToast(
                    nextHidden
                      ? t('enemyInsp.toastHidden').replace('{name}', et.name)
                      : t('enemyInsp.toastVisible').replace('{name}', et.name)
                  );
                }}
                className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  isHidden
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-amber-300'
                }`}
                title={isHidden ? t('enemyInsp.showPlayers') : t('enemyInsp.hidePlayers')}
              >
                {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>{isHidden ? t('enemyInsp.hidden') : t('enemyInsp.visible')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextBoss = !shouldUseBossEntrance(et);
                  updateToken(et.id, {
                    bossEntrance: nextBoss,
                    ...(nextBoss ? {} : { bossRevealAt: 0 })
                  });
                  if (nextBoss) setBossConfigOpen(true);
                  else setBossConfigOpen(false);
                  showToast(
                    nextBoss
                      ? t('enemyInsp.bossOnToast').replace('{name}', et.name)
                      : t('enemyInsp.bossOffToast').replace('{name}', et.name)
                  );
                }}
                className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  shouldUseBossEntrance(et)
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-amber-300'
                }`}
                title={t('enemyInsp.bossTitle')}
              >
                <Crown className="w-3 h-3" />
                <span>{t('enemyInsp.boss')}</span>
              </button>
              {shouldUseBossEntrance(et) && (
                <button
                  type="button"
                  onClick={() => setBossConfigOpen((v) => !v)}
                  className={`p-1 rounded-lg border transition-colors cursor-pointer ${
                    bossConfigOpen
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-amber-300'
                  }`}
                  title={t('enemyInsp.bossCfgTitle')}
                  aria-label={t('enemyInsp.bossCfgAria')}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const removedName = et.name;
                  deleteToken(et.id);
                  setSelectedMapTokenId(null);
                  showToast(t('enemyInsp.removedToast').replace('{name}', removedName));
                }}
                className="px-2 py-0.5 rounded-lg border border-rose-500/40 bg-rose-950/60 hover:bg-rose-900/75 text-rose-300 text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                title={t('enemyInsp.removeTitle')}
              >
                <Trash2 className="w-3 h-3" />
                <span>{t('common.delete')}</span>
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedMapTokenId(null)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors shrink-0"
            title={t('enemyInsp.closeTitle')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Прокручиваемое тело статблока */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
          {bossConfigOpen && shouldUseBossEntrance(et) && (
            <div className="pb-1">
              <BossEntranceConfigEditor
                compact
                value={resolveBossEntranceConfig(et)}
                onChange={(nextCfg) => updateToken(et.id, { bossEntranceConfig: nextCfg })}
                previewName={et.name || t('vttAdd.defaultBoss')}
              />
              <div className="h-px bg-gradient-to-r from-transparent via-amber-500/25 to-transparent mt-3" />
            </div>
          )}
          {/* КД, Инициатива, Скорость */}
          <div className="grid grid-cols-3 gap-1.5">
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2 text-center">
              <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{t('enemyInsp.ac')}</div>
              <input
                type="text"
                inputMode="numeric"
                value={et.ac ?? 10}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9]/g, '');
                  updateToken(et.id, { ac: raw === '' ? 0 : parseInt(raw, 10) });
                }}
                className="w-full bg-transparent text-center font-mono text-sm font-extrabold text-sky-300 focus:outline-none focus:text-sky-200"
              />
            </div>
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2 text-center">
              <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{t('enemyInsp.init')}</div>
              <input
                type="text"
                inputMode="numeric"
                value={et.initiative ?? 0}
                onChange={(e) => {
                  const raw = e.target.value.replace(/(?!^)-|[^0-9-]/g, '');
                  updateToken(et.id, {
                    initiative: raw === '' || raw === '-' ? 0 : parseInt(raw, 10)
                  });
                }}
                className="w-full bg-transparent text-center font-mono text-sm font-extrabold text-amber-300 focus:outline-none focus:text-amber-200"
              />
            </div>
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2 text-center">
              <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{t('enemyInsp.speed')}</div>
              <div className="font-semibold text-[11px] text-emerald-300 leading-5 truncate">
                {sb?.speed || t('enemyInsp.speedFallback')}
              </div>
            </div>
          </div>

          {/* Хиты с быстрыми кнопками */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-rose-300 inline-flex items-center gap-1 flex-wrap">
                <span>{t('enemyInsp.hp')}</span>
                {sb?.hpFormula && (
                  <span className="text-[10px] font-normal text-slate-400">
                    (
                    <DiceFormulaText
                      text={sb.hpFormula}
                      onRoll={onRoll}
                      rollLabel={`${et.name}: ${t('enemyInsp.hp')}`}
                    />
                    )
                  </span>
                )}
              </span>
              <div className="flex items-center gap-1 font-mono tabular-nums">
                <input
                  type="text"
                  inputMode="numeric"
                  value={hpCur}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^0-9]/g, '');
                    updateToken(et.id, {
                      hpCurrent: raw === '' ? 0 : Math.min(9999, parseInt(raw, 10))
                    });
                  }}
                  className="w-11 px-1 py-0.5 rounded bg-slate-950 border border-slate-700 text-center text-xs font-extrabold text-rose-300 focus:outline-none focus:border-rose-400"
                />
                <span className="text-slate-500">/</span>
                <span className="text-xs font-bold text-slate-300">{hpMax}</span>
              </div>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${hpBarClass}`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[-5, -1, 1, 5].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() =>
                    updateToken(et.id, {
                      hpCurrent: Math.max(0, Math.min(hpMax, hpCur + delta))
                    })
                  }
                  className={`py-1 rounded-lg border font-mono text-[11px] font-bold transition-colors ${
                    delta < 0
                      ? 'bg-rose-950/75 hover:bg-rose-900 border-rose-500/40 text-rose-200'
                      : 'bg-emerald-950/75 hover:bg-emerald-900 border-emerald-500/40 text-emerald-200'
                  }`}
                >
                  {delta > 0 ? `+${delta}` : delta}
                </button>
              ))}
            </div>
          </div>

          {/* Состояния */}
          <div className="flex flex-wrap gap-1">
            {TOKEN_CONDITIONS.map((cond) => {
              const active = condList.includes(cond.id);
              return (
                <button
                  key={cond.id}
                  type="button"
                  onClick={() => {
                    const nextConds = active
                      ? condList.filter((id) => id !== cond.id)
                      : [...condList, cond.id];
                    updateToken(et.id, { conditions: nextConds });
                  }}
                  title={t(`condition.${cond.id}.label`, cond.label)}
                  className={`px-1.5 py-0.5 rounded-lg border text-[10px] font-semibold flex items-center gap-1 transition-all ${
                    active
                      ? cond.badgeClass
                      : 'bg-slate-900/70 border-slate-800 text-slate-500 hover:text-slate-200 hover:border-slate-600'
                  }`}
                >
                  <TokenConditionIcon id={cond.id} className="w-2.5 h-2.5" />
                  <span>{t(`condition.${cond.id}.label`, cond.label)}</span>
                </button>
              );
            })}
          </div>

          {sb ? (
            <>
              {/* Характеристики */}
              <div className="grid grid-cols-3 gap-1.5">
                {ABILITIES.map((ab) => {
                  const score = Number(sb.stats?.[ab.key] ?? 10);
                  const mod = getModifier(score);
                  const abLabel = t(`ability.${ab.key}`, ab.label);
                  return (
                    <button
                      key={ab.key}
                      type="button"
                      onClick={() =>
                        onRoll?.(`${et.name} — ${abLabel}`, `1d20${formatMod(mod)}`)
                      }
                      className="bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 rounded-xl py-1.5 px-1 text-center transition-colors"
                      title={t('enemyInsp.abilityRollTitle').replace('{label}', abLabel)}
                    >
                      <span className="text-[9px] font-bold text-slate-400 block">
                        {abLabel.slice(0, 3).toUpperCase()}
                      </span>
                      <span className="text-sm font-extrabold text-amber-400 font-mono block leading-tight">
                        {formatMod(mod)}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">{score}</span>
                    </button>
                  );
                })}
              </div>

              {/* Навыки / Сопротивления / Чувства / Языки */}
              {(sb.skills || sb.resistances || sb.senses || sb.languages) && (
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-2.5 space-y-1 text-[11px] text-slate-300 leading-snug">
                  {sb.skills && (
                    <div>
                      <span className="font-bold text-amber-400">{t('enemyInsp.skills')}</span>{' '}
                      {sb.skills}
                    </div>
                  )}
                  {sb.resistances && (
                    <div>
                      <span className="font-bold text-amber-400">{t('enemyInsp.resistances')}</span>{' '}
                      {sb.resistances}
                    </div>
                  )}
                  {sb.senses && (
                    <div>
                      <span className="font-bold text-amber-400">{t('enemyInsp.senses')}</span>{' '}
                      {sb.senses}
                    </div>
                  )}
                  {sb.languages && (
                    <div>
                      <span className="font-bold text-amber-400">{t('enemyInsp.languages')}</span>{' '}
                      {sb.languages}
                    </div>
                  )}
                </div>
              )}

              {/* Особенности */}
              {sb.traits && (
                <div className="space-y-1">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-amber-400 border-b border-slate-800 pb-1">
                    {t('enemyInsp.traits')}
                  </h4>
                  <p className="text-[11px] text-slate-300 leading-relaxed whitespace-pre-line">
                    <DiceFormulaText
                      text={sb.traits}
                      onRoll={onRoll}
                      rollLabel={`${et.name} — ${t('enemyInsp.traitRollLabel')}`}
                    />
                  </p>
                </div>
              )}

              {/* Действия */}
              <div className="space-y-1.5">
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-rose-400 border-b border-slate-800 pb-1">
                  {t('enemyInsp.actions')}
                </h4>
                {(sb.actions || []).length === 0 ? (
                  <p className="text-[11px] text-slate-500">{t('enemyInsp.noActions')}</p>
                ) : (
                  <div className="space-y-1.5">
                    {sb.actions.map((act, idx) => (
                      <div
                        key={act.id || idx}
                        className="bg-slate-900/90 border border-slate-800 rounded-xl p-2 space-y-1.5"
                      >
                        <div className="text-xs font-bold text-slate-100">{act.name}</div>
                        {act.desc && (
                          <p className="text-[11px] text-slate-400 leading-snug">
                            <DiceFormulaText
                              text={act.desc}
                              onRoll={onRoll}
                              rollLabel={`${et.name}: ${act.name}`}
                            />
                          </p>
                        )}
                        {(act.bonus || act.damage) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {act.bonus && (
                              <button
                                type="button"
                                onClick={() =>
                                  onRoll?.(
                                    `${et.name}: ${act.name} (${t('enemyInsp.toHitTag')})`,
                                    `1d20${String(act.bonus).startsWith('+') || String(act.bonus).startsWith('-') ? act.bonus : `+${act.bonus}`}`
                                  )
                                }
                                className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 font-mono text-[11px] font-bold transition-colors"
                              >
                                {t('enemyInsp.toHitTag')} {act.bonus}
                              </button>
                            )}
                            {act.damage && (
                              <button
                                type="button"
                                onClick={() =>
                                  onRoll?.(`${et.name}: ${act.name} (${t('enemyInsp.damageTag')})`, act.damage)
                                }
                                className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 font-mono text-[11px] font-bold transition-colors"
                              >
                                {t('enemyInsp.damageTag')} {act.damage}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Легендарные действия (живой учёт по правилам D&D 5e) */}
              {Number(sb.legendaryActionsMax) > 0 && (() => {
                const maxLA = Math.max(1, Number(sb.legendaryActionsMax) || 3);
                const remLA = Math.max(
                  0,
                  Math.min(maxLA, Number(et.legendaryActionsRemaining ?? maxLA))
                );
                const legActions = Array.isArray(sb.legendaryActions) ? sb.legendaryActions : [];
                return (
                  <div className="ud-statblock-leg space-y-1.5 pt-1">
                    <div className="ud-statblock-leg-header flex items-center justify-between gap-2 border-b border-amber-500/35 pb-1">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1 ud-bestiary-leg-title">
                        <Crown className="w-3 h-3 ud-bestiary-leg-icon" /> {t('enemyInsp.legActions')}
                      </h4>
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center gap-1" title={t('enemyInsp.legPipHint')}>
                          {Array.from({ length: maxLA }).map((_, i) => {
                            const filled = i < remLA;
                            return (
                              <button
                                key={i}
                                type="button"
                                onClick={() => {
                                  const nextVal = filled ? i : i + 1;
                                  updateToken(et.id, { legendaryActionsRemaining: nextVal });
                                }}
                                className="w-3.5 h-3.5 flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                                title={`${filled ? t('enemyInsp.spend') : t('enemyInsp.restore')} (${i + 1}/${maxLA})`}
                              >
                                <span
                                  className={`ud-bestiary-leg-pip ${filled ? 'is-active' : ''}`}
                                />
                              </button>
                            );
                          })}
                        </div>
                        <span className="font-mono text-[10px] text-amber-300 font-bold">
                          {remLA}/{maxLA}
                        </span>
                        {remLA < maxLA && (
                          <button
                            type="button"
                            onClick={() =>
                              updateToken(et.id, { legendaryActionsRemaining: maxLA })
                            }
                            className="p-0.5 text-slate-400 hover:text-amber-300"
                            title={t('enemyInsp.restoreAllLeg')}
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-snug">
                      {sb.legendaryActionsNote || t('enemyInsp.legDefaultNote')}
                    </p>
                    <div className="space-y-1.5">
                      {legActions.map((act, idx) => {
                        const cost = Math.max(1, Number(act.cost) || 1);
                        const canSpend = remLA >= cost;
                        return (
                          <div
                            key={act.id || idx}
                            className={`ud-bestiary-leg-card bg-slate-900/90 border rounded-xl p-2 space-y-1.5 ${
                              canSpend ? 'border-amber-500/30' : 'border-slate-800/80 opacity-60'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-amber-200">{act.name}</span>
                              <span className="font-mono text-[10px] text-amber-400/90 shrink-0">
                                {t('enemyInsp.cost')} {cost}
                              </span>
                            </div>
                            {act.desc && (
                              <p className="text-[11px] text-slate-400 leading-snug">
                                <DiceFormulaText
                                  text={act.desc}
                                  onRoll={onRoll}
                                  rollLabel={`${et.name}: ${act.name}`}
                                />
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={!canSpend}
                                onClick={async () => {
                                  if (!canSpend) {
                                    showToast(
                                      t('enemyInsp.notEnoughLeg')
                                        .replace('{rem}', String(remLA))
                                        .replace('{max}', String(maxLA))
                                    );
                                    return;
                                  }
                                  const nextRem = Math.max(0, remLA - cost);
                                  await updateToken(et.id, { legendaryActionsRemaining: nextRem });
                                  if (act.bonus) {
                                    onRoll?.(
                                      `${et.name}: ${act.name} [${t('enemyInsp.legActions')}] (${t('enemyInsp.toHitTag')})`,
                                      `1d20${String(act.bonus).startsWith('+') || String(act.bonus).startsWith('-') ? act.bonus : `+${act.bonus}`}`
                                    );
                                  }
                                  if (act.damage) {
                                    onRoll?.(
                                      `${et.name}: ${act.name} [${t('enemyInsp.legActions')}] (${t('enemyInsp.damageTag')})`,
                                      act.damage
                                    );
                                  }
                                  try {
                                    await addDoc(
                                      collection(db, 'artifacts', appId, 'public', 'data', `vtt_logs_${roomCode}`),
                                      {
                                        type: 'system',
                                        senderName: et.name,
                                        text: t('enemyInsp.legLogText')
                                          .replace('{act}', act.name)
                                          .replace('{cost}', String(cost))
                                          .replace('{rem}', String(nextRem))
                                          .replace('{max}', String(maxLA)),
                                        createdAt: getNowTimestamp()
                                      }
                                    );
                                  } catch {}
                                }}
                                className="ud-bestiary-add-btn px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/55 disabled:opacity-40 text-amber-200 font-bold text-[10px] transition-colors cursor-pointer"
                              >
                                {t('enemyInsp.useCost').replace('{cost}', String(cost))}
                              </button>
                              {act.damage && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRoll?.(`${et.name}: ${act.name} (${t('enemyInsp.damageTag')})`, act.damage)
                                  }
                                  className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 font-mono text-[10px] font-bold transition-colors"
                                >
                                  {act.damage}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Заклинания монстра */}
              {Array.isArray(sb.spells) && sb.spells.length > 0 && (() => {
                const sc = sb.spellcasting || {};
                const slotsUsed = et.monsterSpellSlotsUsed || {};
                const innateUsed = et.monsterInnateUsesUsed || {};
                const activeSlots = [1, 2, 3, 4, 5, 6, 7, 8, 9]
                  .map((lvl) => ({
                    lvl,
                    max: Number(sc.slots?.[lvl]) || 0,
                    used: Math.max(0, Number(slotsUsed[lvl]) || 0)
                  }))
                  .filter((x) => x.max > 0);
                const hasSpentAny =
                  activeSlots.some((x) => x.used > 0) ||
                  Object.values(innateUsed).some((v) => Number(v) > 0);

                return (
                  <div className="ud-statblock-spells space-y-1.5 pt-1">
                    <div className="ud-statblock-spells-header flex items-center justify-between gap-2 border-b border-purple-500/35 pb-1">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1 ud-bestiary-spells-title">
                        <Wand2 className="w-3 h-3 ud-bestiary-spells-icon" /> {t('enemyInsp.spells')}
                      </h4>
                      <div className="flex items-center gap-1.5 text-[10px] font-mono">
                        <span className="text-purple-200 ud-bestiary-spells-accent">{t('enemyInsp.dcShort')} {sc.saveDc ?? 13}</span>
                        {sc.attackBonus && <span className="text-amber-300">{sc.attackBonus}</span>}
                        {hasSpentAny && (
                          <button
                            type="button"
                            onClick={() =>
                              updateToken(et.id, {
                                monsterSpellSlotsUsed: {},
                                monsterInnateUsesUsed: {}
                              })
                            }
                            className="p-0.5 text-slate-400 hover:text-purple-200"
                            title={t('enemyInsp.resetSlotsTitle')}
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {activeSlots.length > 0 && (
                      <div className="space-y-1 bg-slate-900/60 border border-slate-800 rounded-xl p-2">
                        {activeSlots.map((slot) => (
                          <div key={slot.lvl} className="flex items-center justify-between gap-2 text-[10px]">
                            <span className="font-mono text-slate-400">{slot.lvl} {t('enemyInsp.circle')}</span>
                            <div className="flex items-center gap-1">
                              {Array.from({ length: slot.max }).map((_, i) => {
                                const rem = slot.max - slot.used;
                                const available = i < rem;
                                return (
                                  <button
                                    key={i}
                                    type="button"
                                    onClick={() => {
                                      const nextUsed = available
                                        ? Math.min(slot.max, slot.used + 1)
                                        : Math.max(0, slot.used - 1);
                                      updateToken(et.id, {
                                        monsterSpellSlotsUsed: {
                                          ...slotsUsed,
                                          [slot.lvl]: nextUsed
                                        }
                                      });
                                    }}
                                    className={`ud-statblock-slot-pip w-3 h-3 border transition-all cursor-pointer ${
                                      available ? 'is-active' : ''
                                    }`}
                                    title={`${slot.lvl} ${t('enemyInsp.circle')}: ${available ? t('enemyInsp.slotSpend') : t('enemyInsp.slotRefund')}`}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {sb.spells.map((sp, idx) => {
                        const spellKey = sp.id || `sp_${idx}`;
                        const lvl = Number(sp.level) || 0;
                        const isExpanded = expandedEnemySpellId === spellKey;
                        const isPerDay = sp.usageType === 'perDay';
                        const isAtWill = sp.usageType === 'atWill' || lvl === 0;
                        const maxUses = Number(sp.usesPerDay) || 1;
                        const usedCount = Number(innateUsed[spellKey]) || 0;
                        const slotMax = Number(sc.slots?.[lvl]) || 0;
                        const slotUsed = Number(slotsUsed[lvl]) || 0;
                        const canCast = isAtWill
                          ? true
                          : isPerDay
                          ? usedCount < maxUses
                          : slotMax === 0 || slotUsed < slotMax;

                        return (
                          <div
                            key={spellKey}
                            className={`ud-bestiary-spell-card bg-slate-900/90 border rounded-xl p-2 space-y-1.5 ${
                              canCast ? 'border-purple-500/25' : 'border-slate-800/80 opacity-60'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedEnemySpellId((prev) =>
                                  prev === spellKey ? null : spellKey
                                )
                              }
                              className="w-full text-left flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-100 truncate">
                                  {sp.name}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  {lvl === 0 ? t('enemyInsp.cantrip') : `${lvl} ${t('enemyInsp.circleShort')}`}
                                  {isAtWill
                                    ? ` · ${t('enemyInsp.atWill')}`
                                    : isPerDay
                                    ? ` · ${maxUses - usedCount}/${maxUses} ${t('enemyInsp.perDayShort')}`
                                    : slotMax > 0
                                    ? ` · ${t('enemyInsp.slotShort')} ${slotMax - slotUsed}/${slotMax}`
                                    : ''}
                                </div>
                              </div>
                              <ChevronDown
                                className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>

                            {isExpanded && sp.description && (
                              <div className="text-[10px] text-slate-400 leading-relaxed whitespace-pre-line pt-1 border-t border-slate-800/70">
                                {(sp.castingTime || sp.range || sp.duration) && (
                                  <div className="text-slate-500 mb-1">
                                    {[sp.castingTime, sp.range, sp.duration]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </div>
                                )}
                                <DiceFormulaText
                                  text={sp.description}
                                  onRoll={onRoll}
                                  rollLabel={`${et.name}: ${sp.name}`}
                                />
                              </div>
                            )}

                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={!canCast}
                                onClick={async () => {
                                  if (!canCast) {
                                    showToast(t('enemyInsp.noSpellSlots').replace('{name}', sp.name));
                                    return;
                                  }
                                  if (isPerDay) {
                                    await updateToken(et.id, {
                                      monsterInnateUsesUsed: {
                                        ...innateUsed,
                                        [spellKey]: usedCount + 1
                                      }
                                    });
                                  } else if (!isAtWill && slotMax > 0) {
                                    await updateToken(et.id, {
                                      monsterSpellSlotsUsed: {
                                        ...slotsUsed,
                                        [lvl]: slotUsed + 1
                                      }
                                    });
                                  }
                                  if (sp.attackBonus) {
                                    onRoll?.(
                                      `${et.name}: ${sp.name} (${t('enemyInsp.attackTag')})`,
                                      `1d20${String(sp.attackBonus).startsWith('+') || String(sp.attackBonus).startsWith('-') ? sp.attackBonus : `+${sp.attackBonus}`}`
                                    );
                                  }
                                  if (sp.damage) {
                                    onRoll?.(`${et.name}: ${sp.name} (${t('enemyInsp.damageTag')})`, sp.damage);
                                  }
                                  try {
                                    await addDoc(
                                      collection(db, 'artifacts', appId, 'public', 'data', `vtt_logs_${roomCode}`),
                                      {
                                        type: 'system',
                                        senderName: et.name,
                                        text: t('enemyInsp.castLogText')
                                          .replace('{spell}', sp.name)
                                          .replace(
                                            '{circle}',
                                            lvl === 0 ? t('enemyInsp.cantripLower') : `${lvl} ${t('enemyInsp.circle')}`
                                          ),
                                        createdAt: getNowTimestamp()
                                      }
                                    );
                                  } catch {}
                                }}
                                className="ud-bestiary-pick-btn px-2 py-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/35 border border-purple-400/55 disabled:opacity-40 text-purple-100 font-bold text-[10px] transition-colors cursor-pointer"
                              >
                                {t('enemyInsp.castBtn')}
                              </button>
                              {sp.damage && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRoll?.(`${et.name}: ${sp.name} (${t('enemyInsp.damageTag')})`, sp.damage)
                                  }
                                  className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 font-mono text-[10px] font-bold transition-colors"
                                >
                                  {sp.damage}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </>
          ) : (
            <div className="bg-slate-900/70 border border-dashed border-slate-700 rounded-xl p-3 space-y-2">
              <p className="text-[11px] text-slate-400 leading-snug">
                {t('enemyInsp.noTemplateHint')}
              </p>
              {(bestiaryEntries || []).length > 0 && (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const monsterId = e.target.value;
                    if (!monsterId) return;
                    const monster = (bestiaryEntries || []).find((m) => m.id === monsterId);
                    if (!monster) return;
                    const monsterArtUrl = getBestiaryCardImage(monster) || '';
                    updateToken(et.id, {
                      monsterId: monster.id,
                      statblock: buildMonsterStatblockSnapshot(monster),
                      ...(!et.avatar && monsterArtUrl
                        ? { avatar: monsterArtUrl, tokenImageFit: 'cover' }
                        : {})
                    });
                    showToast(t('enemyInsp.linkedToast').replace('{name}', monster.name));
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                >
                  <option value="">{t('enemyInsp.linkOption')}</option>
                  {(bestiaryEntries || []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({t('enemyInsp.crShort')} {m.cr || '1/4'})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
