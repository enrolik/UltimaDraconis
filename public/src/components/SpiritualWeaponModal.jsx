import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, X } from 'lucide-react';
import { formatMod } from '../utils/dndHelpers.js';
import SpiritualWeaponVisual from './SpiritualWeaponVisual.jsx';
import {
  SPIRITUAL_WEAPON_FORMS,
  SPIRITUAL_WEAPON_COLORS,
  getSpiritualWeaponDamageDice
} from '../constants/spiritualWeapon.js';
import { useI18n } from '../i18n/useI18n.js';

const SLOT_LEVELS = [2, 3, 4, 5, 6, 7, 8, 9];

export default function SpiritualWeaponModal({
  open,
  onClose,
  onSummon,
  spellAttackBonus = 5,
  spellAbilityMod = 3,
  existingToken = null
}) {
  const { t } = useI18n();
  const [form, setForm] = useState(existingToken?.weaponForm || 'halberd');
  const [color, setColor] = useState(existingToken?.color || SPIRITUAL_WEAPON_COLORS[0].hex);
  const [slotLevel, setSlotLevel] = useState(Number(existingToken?.slotLevel) || 2);
  const [customName, setCustomName] = useState(existingToken?.name || '');
  const [previewBurstKey, setPreviewBurstKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const damageDice = getSpiritualWeaponDamageDice(slotLevel);
  const modText = spellAbilityMod !== 0 ? formatMod(spellAbilityMod) : '';
  const damageFormula = `${damageDice}${modText}`;
  const selectedFormMeta =
    SPIRITUAL_WEAPON_FORMS.find((f) => f.id === form) || SPIRITUAL_WEAPON_FORMS[0];
  const selectedColorMeta =
    SPIRITUAL_WEAPON_COLORS.find((c) => c.hex === color) || SPIRITUAL_WEAPON_COLORS[0];
  const formLabel = (wf) => t(`spiritual.form.${wf.id}.label`, wf.label);
  const formShort = (wf) => t(`spiritual.form.${wf.id}.short`, wf.short);
  const colorLabel = (c) => t(`spiritual.color.${c.id}`, c.label);

  const triggerPreview = (nextForm, nextColor) => {
    if (nextForm) setForm(nextForm);
    if (nextColor) setColor(nextColor);
    setPreviewBurstKey((k) => k + 1);
  };

  return createPortal(
    <div
      data-vtt-ui="true"
      onMouseDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose?.();
      }}
      onTouchStart={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[9998] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-[460px]">
        <div className="ud-ornate ud-modal-polish relative w-full max-h-[90dvh] flex flex-col bg-slate-950/95 border border-amber-500/40 rounded-2xl shadow-[0_28px_80px_rgba(0,0,0,0.88)] text-slate-100 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-amber-500/20 bg-slate-900/50 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 shrink-0" style={{ color: selectedColorMeta.hex }} />
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-amber-300 leading-tight truncate">
                  {t('spiritual.title', 'Призыв: Духовное оружие')}
                </h3>
                <p className="text-[10px] text-slate-400 truncate">
                  {t('spiritual.subtitle', 'Выберите форму, энергию и круг ячейки')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="ud-modal-close p-1.5 shrink-0"
              title={t('common.close', 'Закрыть')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
            {/* Live BG3 summoning preview */}
            <button
              type="button"
              onClick={() => setPreviewBurstKey((k) => k + 1)}
              title={t('spiritual.replayTitle', 'Нажмите, чтобы повторить анимацию призыва')}
              className="relative w-full h-36 rounded-2xl border border-slate-800/90 bg-[radial-gradient(circle_at_50%_58%,rgba(15,23,42,0.5),rgba(2,6,23,0.96))] overflow-hidden flex items-center justify-center group"
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-35 transition-colors duration-300"
                style={{
                  background: `radial-gradient(circle at 50% 60%, ${selectedColorMeta.hex}44 0%, transparent 62%)`
                }}
              />
              <div className="relative w-24 h-24 flex items-center justify-center">
                <SpiritualWeaponVisual
                  key={`${form}_${color}_${previewBurstKey}`}
                  form={form}
                  color={color}
                  isSummoning={previewBurstKey > 0}
                  preview
                />
              </div>
              <div className="absolute bottom-2 inset-x-3 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span className="truncate font-sans font-semibold" style={{ color: selectedColorMeta.core }}>
                  {formLabel(selectedFormMeta)} • {colorLabel(selectedColorMeta)}
                </span>
                <span className="shrink-0 opacity-75 group-hover:opacity-100">
                  {t('spiritual.replay', 'повтор анимации')}
                </span>
              </div>
            </button>

            {/* Weapon form selector */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t('spiritual.formLabel', 'Вид оружия')}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {SPIRITUAL_WEAPON_FORMS.map((wf) => {
                  const active = form === wf.id;
                  return (
                    <button
                      key={wf.id}
                      type="button"
                      onClick={() => triggerPreview(wf.id, null)}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                        active
                          ? 'bg-slate-900 text-white shadow-lg'
                          : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                      }`}
                      style={
                        active
                          ? {
                              borderColor: selectedColorMeta.hex,
                              boxShadow: `0 0 16px ${selectedColorMeta.hex}33`
                            }
                          : undefined
                      }
                    >
                      <div className="w-10 h-10 flex items-center justify-center">
                        <SpiritualWeaponVisual form={wf.id} color={active ? color : '#94a3b8'} preview />
                      </div>
                      <span className="text-[10px] font-bold leading-tight text-center">
                        {formShort(wf)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Energy color selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>{t('spiritual.colorLabel', 'Цвет энергии')}</span>
                <span className="font-normal normal-case" style={{ color: selectedColorMeta.core }}>
                  {colorLabel(selectedColorMeta)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {SPIRITUAL_WEAPON_COLORS.map((c) => {
                  const active = color === c.hex;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      title={colorLabel(c)}
                      onClick={() => triggerPreview(null, c.hex)}
                      style={{
                        backgroundColor: c.hex,
                        boxShadow: active ? `0 0 0 2px #020617, 0 0 0 4px ${c.hex}, 0 0 14px ${c.hex}` : undefined
                      }}
                      className={`w-7 h-7 rounded-full transition-transform ${
                        active ? 'scale-110' : 'opacity-80 hover:opacity-100 hover:scale-105'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Cast circle selector + stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {t('spiritual.slotLabel', 'Круг ячейки')}
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {SLOT_LEVELS.map((lvl) => {
                    const active = slotLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setSlotLevel(lvl)}
                        className={`py-1 rounded-lg border font-mono text-xs font-bold transition-colors ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 flex flex-col justify-center gap-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">{t('spiritual.hit', 'Попадание:')}</span>
                  <span className="font-mono font-extrabold text-amber-300">
                    1d20{formatMod(spellAttackBonus)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">{t('spiritual.damage', 'Урон (поле):')}</span>
                  <span className="font-mono font-extrabold text-sky-300">
                    {damageFormula}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>{t('spiritual.move', 'Перемещение:')}</span>
                  <span>{t('spiritual.moveValue', '20 фт. / бон. действ.')}</span>
                </div>
              </div>
            </div>

            {/* Name */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t('spiritual.tokenName', 'Название токена')}
              </label>
              <input
                type="text"
                maxLength={40}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={t('spiritual.defaultName', 'Духовное оружие')}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-slate-800/90 bg-slate-900/75 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white transition-colors"
            >
              {t('common.cancel', 'Отмена')}
            </button>
            <button
              type="button"
              onClick={() =>
                onSummon?.({
                  form,
                  color,
                  slotLevel,
                  name: customName.trim() || t('spiritual.defaultName', 'Духовное оружие')
                })
              }
              style={{
                borderColor: selectedColorMeta.hex,
                backgroundColor: `${selectedColorMeta.hex}26`,
                color: selectedColorMeta.core,
                boxShadow: `0 0 20px ${selectedColorMeta.hex}33`
              }}
              className="px-4 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 hover:brightness-115 active:scale-95 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {existingToken
                  ? t('spiritual.resummon', 'Перепризвать')
                  : t('spiritual.summon', 'Призвать на стол')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
