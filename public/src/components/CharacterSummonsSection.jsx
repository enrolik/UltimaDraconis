import { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus,
  Edit3,
  Trash2,
  Upload,
  X,
  Shield,
  Heart,
  Zap,
  Copy,
  Play,
  Swords,
  Wind,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Move
} from 'lucide-react';
import { createUniqueId } from '../utils/dndHelpers.js';
import { uploadMediaImage } from '../utils/mediaStorage.js';
import { SUMMON_VFX_THEMES, getSummonVfxMeta } from '../constants/summonVfx.js';
import SummonVfxOverlay from './SummonVfxOverlay.jsx';
import { SummonSigilIcon } from './FantasyIcons.jsx';
import { FantasyCheckbox, FantasySelect, FantasyNumberInput } from './FantasyControls.jsx';
import { useI18n } from '../i18n/useI18n.js';

const SUMMON_SIZE_OPTIONS = [
  { value: 1, label: '1×1', hintKey: 'summons.sizeMedium', hint: 'Средний' },
  { value: 2, label: '2×2', hintKey: 'summons.sizeLarge', hint: 'Большой' },
  { value: 3, label: '3×3', hintKey: 'summons.sizeHuge', hint: 'Огромный' }
];

const EMPTY_SUMMON = {
  id: '',
  name: '',
  avatar: '',
  tokenImageScale: 1,
  tokenImageX: 0,
  tokenImageY: 0,
  size: 1,
  hp: 20,
  ac: 13,
  speed: 30,
  initiativeBonus: 2,
  inInitiative: true,
  vfxTheme: 'divine',
  traits: '',
  actions: []
};

export default function CharacterSummonsSection({
  summons = [],
  onChangeSummons,
  onRoll,
  showToast
}) {
  const { t } = useI18n();
  const summonSizeOptions = SUMMON_SIZE_OPTIONS.map((opt) => ({
    ...opt,
    hint: t(opt.hintKey, opt.hint)
  }));
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_SUMMON);
  const [newAction, setNewAction] = useState({ name: '', bonus: '+4', damage: '1d6+2', desc: '' });
  const [previewBurst, setPreviewBurst] = useState(0);
  const [cardBursts, setCardBursts] = useState({});
  const [isDraggingPortrait, setIsDraggingPortrait] = useState(false);
  const portraitDragRef = useRef(null);

  const list = Array.isArray(summons) ? summons : [];

  const triggerCardBurst = (id) => {
    setCardBursts((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_SUMMON, id: createUniqueId('sum'), actions: [] });
    setNewAction({ name: '', bonus: '+4', damage: '1d6+2', desc: '' });
    setPreviewBurst((k) => k + 1);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      id: item.id,
      name: item.name || '',
      avatar: item.avatar || '',
      tokenImageScale: Math.max(0.4, Math.min(3, Number(item.tokenImageScale) || 1)),
      tokenImageX: Math.max(-100, Math.min(100, Number(item.tokenImageX) || 0)),
      tokenImageY: Math.max(-100, Math.min(100, Number(item.tokenImageY) || 0)),
      size: Number(item.size) || 1,
      hp: Number(item.hp) || 10,
      ac: Number(item.ac) || 10,
      speed: Number(item.speed) || 30,
      initiativeBonus: Number(item.initiativeBonus) || 0,
      inInitiative: Boolean(item.inInitiative),
      vfxTheme: item.vfxTheme || 'divine',
      traits: item.traits || '',
      actions: Array.isArray(item.actions) ? item.actions : []
    });
    setNewAction({ name: '', bonus: '+4', damage: '1d6+2', desc: '' });
    setPreviewBurst((k) => k + 1);
    setModalOpen(true);
  };

  const handleDuplicate = (item) => {
    const copy = {
      ...item,
      id: createUniqueId('sum'),
      name: `${item.name || t('summons.defaultName')} ${t('summons.copySuffix')}`,
      actions: Array.isArray(item.actions)
        ? item.actions.map((a) => ({ ...a, id: createUniqueId('sact') }))
        : []
    };
    onChangeSummons?.([...list, copy]);
    showToast?.(`${t('summons.copyToast')} «${copy.name}»`);
  };

  const handleUploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { url } = await uploadMediaImage(file, {
        folder: 'summon',
        maxDim: 512,
        quality: 0.84,
        maxMb: 5
      });
      setForm((prev) => ({
        ...prev,
        avatar: url,
        tokenImageScale: 1,
        tokenImageX: 0,
        tokenImageY: 0
      }));
      showToast?.(t('summons.avatarUploaded'));
    } catch (err) {
      showToast?.(err?.message || t('summons.avatarError'));
    }
    e.target.value = '';
  };

  const clampPortraitScale = (val) => Math.max(0.4, Math.min(3, Math.round(val * 100) / 100));
  const clampPortraitOffset = (val) => Math.max(-100, Math.min(100, Math.round(val * 10) / 10));

  const handlePortraitPointerDown = (e) => {
    if (!form.avatar || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    portraitDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: Number(form.tokenImageX) || 0,
      origY: Number(form.tokenImageY) || 0,
      size: Math.max(1, e.currentTarget.clientWidth || 112)
    };
    setIsDraggingPortrait(true);
  };

  const handlePortraitPointerMove = (e) => {
    const drag = portraitDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dxPct = ((e.clientX - drag.startX) / drag.size) * 100;
    const dyPct = ((e.clientY - drag.startY) / drag.size) * 100;
    setForm((prev) => ({
      ...prev,
      tokenImageX: clampPortraitOffset(drag.origX + dxPct),
      tokenImageY: clampPortraitOffset(drag.origY + dyPct)
    }));
  };

  const handlePortraitPointerEnd = (e) => {
    if (portraitDragRef.current && portraitDragRef.current.pointerId === e.pointerId) {
      portraitDragRef.current = null;
      setIsDraggingPortrait(false);
    }
  };

  const handlePortraitWheel = (e) => {
    if (!form.avatar) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.08 : -0.08;
    setForm((prev) => ({
      ...prev,
      tokenImageScale: clampPortraitScale((Number(prev.tokenImageScale) || 1) + step)
    }));
  };

  const handleAddAction = () => {
    if (!newAction.name.trim()) return;
    setForm((prev) => ({
      ...prev,
      actions: [
        ...(prev.actions || []),
        {
          id: createUniqueId('sact'),
          name: newAction.name.trim(),
          bonus: newAction.bonus.trim(),
          damage: newAction.damage.trim(),
          desc: newAction.desc.trim()
        }
      ]
    }));
    setNewAction({ name: '', bonus: '+4', damage: '1d6+2', desc: '' });
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const saved = {
      id: editingId || form.id || createUniqueId('sum'),
      name: form.name.trim(),
      avatar: form.avatar || '',
      tokenImageScale: clampPortraitScale(Number(form.tokenImageScale) || 1),
      tokenImageX: clampPortraitOffset(Number(form.tokenImageX) || 0),
      tokenImageY: clampPortraitOffset(Number(form.tokenImageY) || 0),
      size: Math.max(1, Math.min(3, Number(form.size) || 1)),
      hp: Math.max(1, Number(form.hp) || 10),
      ac: Math.max(0, Number(form.ac) || 10),
      speed: Math.max(0, Number(form.speed) || 30),
      initiativeBonus: Number(form.initiativeBonus) || 0,
      inInitiative: Boolean(form.inInitiative),
      vfxTheme: form.vfxTheme || 'divine',
      traits: form.traits.trim(),
      actions: Array.isArray(form.actions) ? form.actions : []
    };
    const next = editingId
      ? list.map((item) => (item.id === editingId ? saved : item))
      : [...list, saved];
    onChangeSummons?.(next);
    setModalOpen(false);
    showToast?.(
      `${t('summons.defaultName')} «${saved.name}» ${
        editingId ? t('summons.updatedToast') : t('summons.addedToast')
      }`
    );
    if (editingId) {
      triggerCardBurst(saved.id);
    }
  };

  const handleDelete = (id, name) => {
    onChangeSummons?.(list.filter((item) => item.id !== id));
    showToast?.(`${t('summons.defaultName')} «${name}» ${t('summons.deletedToast')}`);
  };

  const handleRollAttack = (summon, act) => {
    if (!onRoll) return;
    if (act.bonus) {
      const cleaned = String(act.bonus).trim();
      const sign = cleaned.startsWith('+') || cleaned.startsWith('-') ? cleaned : `+${cleaned}`;
      onRoll(`1d20${sign}`, `${summon.name}: ${act.name} (${t('summons.attackTag')})`);
    }
    if (act.damage) {
      const dmg = String(act.damage).trim();
      if (/d|к/i.test(dmg)) {
        onRoll(dmg.replace(/к/gi, 'd'), `${summon.name}: ${act.name} (${t('summons.damageTag')})`);
      }
    }
  };

  const activeVfx = getSummonVfxMeta(form.vfxTheme);

  return (
    <div className="ud-summons-scope ud-tab-reveal space-y-5 font-serif">
      {/* Header panel */}
      <div className="ud-ornate bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 sm:p-6">
        <div className="relative flex flex-col items-center justify-center text-center gap-1.5 px-11 sm:px-14">
          <h3 className="ud-section-title text-lg sm:text-xl font-bold text-amber-300 tracking-wide flex items-center justify-center gap-2.5">
            <SummonSigilIcon className="w-5 h-5 shrink-0" />
            <span>{t('summons.title')}</span>
          </h3>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
            <span className="tabular-nums">
              {list.length}{' '}
              {list.length === 1
                ? t('summons.countOne')
                : list.length >= 2 && list.length <= 4
                ? t('summons.countFew')
                : t('summons.countMany')}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t('summons.sub1')}</span>
            <span aria-hidden="true">·</span>
            <span>{t('summons.sub2')}</span>
          </div>

          <button
            type="button"
            onClick={openCreate}
            title={t('summons.addTitle')}
            aria-label={t('summons.addTitle')}
            className="absolute right-0 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-amber-500/20 hover:bg-amber-500/32 border border-amber-400/70 text-amber-200 flex items-center justify-center transition-all hover:shadow-lg hover:shadow-amber-500/15 cursor-pointer"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Empty state or Gallery */}
      {list.length === 0 ? (
        <div className="ud-ornate bg-slate-900/5 backdrop-blur-xl border border-amber-200/25 rounded-2xl px-6 py-14 text-center flex flex-col items-center gap-4">
          <div className="relative w-24 h-24 rounded-full bg-slate-950/70 border border-amber-400/35 flex items-center justify-center">
            <div
              className="ud-aura-breath absolute inset-0 rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(245, 198, 96, 0.22) 0%, rgba(245, 198, 96, 0.04) 60%, transparent 75%)'
              }}
            />
            <SummonSigilIcon className="w-9 h-9 text-amber-300/85 relative z-10" />
          </div>
          <div className="space-y-1.5 max-w-md">
            <h4 className="text-base font-bold text-slate-100">{t('summons.emptyTitle')}</h4>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {t('summons.emptyText')}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="mt-1 px-5 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/70 text-amber-200 text-sm font-bold flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" /> {t('summons.createFirst')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
          {list.map((s, idx) => {
            const vfx = getSummonVfxMeta(s.vfxTheme);
            const burstCount = cardBursts[s.id] || 0;
            const actions = Array.isArray(s.actions) ? s.actions : [];
            const initBonusVal = Number(s.initiativeBonus) || 0;
            const initText = initBonusVal >= 0 ? `+${initBonusVal}` : String(initBonusVal);

            return (
              <div
                key={s.id}
                style={{ animationDelay: `${Math.min(idx * 55, 280)}ms` }}
                className="ud-card-enter ud-ornate flex flex-col bg-slate-900/5 backdrop-blur-xl border border-amber-200/30 rounded-2xl overflow-hidden transition-colors hover:border-amber-300/55"
              >
                {/* Top showcase area */}
                <div
                  className="relative px-5 pt-5 pb-4 flex items-center gap-4 border-b border-slate-800/70"
                  style={{
                    background: `radial-gradient(ellipse 85% 95% at 18% 50%, ${vfx.hex}24 0%, rgba(15, 23, 42, 0) 70%)`
                  }}
                >
                  <button
                    type="button"
                    onClick={() => triggerCardBurst(s.id)}
                    title={t('summons.playTitle')}
                    className="relative w-20 h-20 rounded-full bg-slate-950/90 border-2 flex items-center justify-center shrink-0 overflow-visible cursor-pointer transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                    style={{
                      borderColor: `${vfx.hex}bb`,
                      boxShadow: `0 0 22px ${vfx.hex}33`
                    }}
                  >
                    <div
                      className="ud-aura-breath absolute -inset-1 rounded-full pointer-events-none"
                      style={{
                        background: `radial-gradient(circle, ${vfx.hex}30 0%, transparent 72%)`
                      }}
                    />
                    <div className="relative w-full h-full rounded-full overflow-hidden flex items-center justify-center z-10">
                      {s.avatar ? (
                        <img
                          src={s.avatar}
                          alt={s.name}
                          referrerPolicy="no-referrer"
                          style={{
                            transform: `translate(${Number(s.tokenImageX) || 0}%, ${
                              Number(s.tokenImageY) || 0
                            }%) scale(${Number(s.tokenImageScale) || 1})`
                          }}
                          className="w-full h-full object-contain pointer-events-none select-none"
                        />
                      ) : (
                        <SummonSigilIcon className="w-8 h-8" style={{ color: vfx.hex }} />
                      )}
                    </div>
                    {burstCount > 0 && (
                      <SummonVfxOverlay
                        key={`${s.id}_${s.vfxTheme}_${burstCount}`}
                        theme={s.vfxTheme}
                        isSummoning
                        preview
                      />
                    )}
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h4 className="text-base font-bold text-slate-100 truncate">{s.name}</h4>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                      <span style={{ color: vfx.secondary }} className="font-semibold">
                        {t(`summons.vfx.${vfx.id}.short`, vfx.short)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {s.size || 1}×{s.size || 1}
                      </span>
                      {s.inInitiative && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-300/90">{t('summons.inInitiative')}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stats strip */}
                <div className="grid grid-cols-4 divide-x divide-slate-800/70 border-b border-slate-800/70 bg-slate-950/35">
                  <div className="py-2.5 px-1.5 text-center">
                    <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                      <Heart className="w-3 h-3 text-rose-400" /> {t('summons.hp')}
                    </div>
                    <div className="font-mono tabular-nums text-sm font-bold text-rose-200 mt-0.5">
                      {s.hp}
                    </div>
                  </div>
                  <div className="py-2.5 px-1.5 text-center">
                    <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                      <Shield className="w-3 h-3 text-sky-400" /> {t('summons.ac')}
                    </div>
                    <div className="font-mono tabular-nums text-sm font-bold text-sky-200 mt-0.5">
                      {s.ac}
                    </div>
                  </div>
                  <div className="py-2.5 px-1.5 text-center">
                    <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                      <Wind className="w-3 h-3 text-emerald-400" /> {t('summons.speed')}
                    </div>
                    <div className="font-mono tabular-nums text-sm font-bold text-emerald-200 mt-0.5">
                      {s.speed || 30}
                    </div>
                  </div>
                  <div className="py-2.5 px-1.5 text-center">
                    <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                      <Zap className="w-3 h-3 text-amber-400" /> {t('summons.init')}
                    </div>
                    <div className="font-mono tabular-nums text-sm font-bold text-amber-200 mt-0.5">
                      {s.inInitiative ? initText : '—'}
                    </div>
                  </div>
                </div>

                {/* Attacks & traits */}
                <div className="p-4 flex-1 space-y-3">
                  {actions.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                        <Swords className="w-3.5 h-3.5 text-amber-400/80" /> {t('summons.actions')}
                      </div>
                      <div className="space-y-1">
                        {actions.map((act) => (
                          <button
                            key={act.id}
                            type="button"
                            onClick={() => handleRollAttack(s, act)}
                            disabled={!onRoll}
                            title={onRoll ? t('summons.rollActionTitle') : act.name}
                            className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/55 border border-slate-800/80 hover:border-amber-400/50 transition-colors text-xs disabled:cursor-default"
                          >
                            <span className="font-semibold text-slate-100 truncate">
                              {act.name}
                            </span>
                            <span className="flex items-center gap-2 font-mono tabular-nums shrink-0 text-[11px]">
                              {act.bonus && <span className="text-amber-300">{act.bonus}</span>}
                              {act.damage && <span className="text-rose-300">{act.damage}</span>}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {s.traits ? (
                    <p className="text-xs text-slate-300/90 leading-relaxed whitespace-pre-wrap line-clamp-3">
                      {s.traits}
                    </p>
                  ) : actions.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">{t('summons.noActions')}</p>
                  ) : null}
                </div>

                {/* Action bar */}
                <div className="px-4 py-2.5 border-t border-slate-800/70 bg-slate-950/40 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => triggerCardBurst(s.id)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-amber-200 hover:bg-slate-800/70 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" style={{ color: vfx.hex }} />
                    <span>{t('summons.effect')}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDuplicate(s)}
                      className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 transition-colors"
                      title={t('summons.duplicate')}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      className="p-2 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800/70 transition-colors"
                      title={t('summons.edit')}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(s.id, s.name)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-950/60 transition-colors"
                      title={t('summons.delete')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
            className="fixed inset-0 z-[9998] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          >
            <div className="w-full max-w-[540px]">
              <form
                onSubmit={handleSave}
                className="ud-ornate ud-modal-polish relative w-full max-h-[90dvh] flex flex-col bg-slate-950/95 border border-amber-500/40 rounded-2xl shadow-2xl text-slate-100 overflow-hidden"
              >
                <div className="relative flex items-center justify-center px-5 py-3.5 border-b border-amber-500/20 bg-slate-900/50 shrink-0">
                  <h3 className="ud-modal-title w-full text-sm font-bold uppercase text-amber-300">
                    <SummonSigilIcon className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{editingId ? t('summons.editTitle') : t('summons.newTitle')}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="ud-modal-close absolute right-4 top-1/2 -translate-y-1/2 p-1.5"
                    aria-label={t('common.close', 'Закрыть')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
                  {/* Live preview + upload + manual portrait pan/zoom */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-4">
                      <div className="relative shrink-0">
                        <div
                          onPointerDown={handlePortraitPointerDown}
                          onPointerMove={handlePortraitPointerMove}
                          onPointerUp={handlePortraitPointerEnd}
                          onPointerCancel={handlePortraitPointerEnd}
                          onWheel={handlePortraitWheel}
                          onClick={() => {
                            if (!form.avatar) setPreviewBurst((k) => k + 1);
                          }}
                          title={form.avatar ? t('summons.dragHint') : t('summons.replayHint')}
                          className={`relative w-28 h-28 rounded-full bg-slate-950 border-2 flex items-center justify-center overflow-visible touch-none select-none ${
                            form.avatar
                              ? isDraggingPortrait
                                ? 'cursor-grabbing'
                                : 'cursor-grab'
                              : 'cursor-pointer'
                          }`}
                          style={{
                            borderColor: activeVfx.hex,
                            boxShadow: `0 0 22px ${activeVfx.hex}33`
                          }}
                        >
                          <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-slate-900">
                            {form.avatar ? (
                              <img
                                src={form.avatar}
                                alt={form.name}
                                draggable={false}
                                referrerPolicy="no-referrer"
                                style={{
                                  transform: `translate(${Number(form.tokenImageX) || 0}%, ${
                                    Number(form.tokenImageY) || 0
                                  }%) scale(${Number(form.tokenImageScale) || 1})`
                                }}
                                className={`w-full h-full object-contain pointer-events-none select-none ${
                                  isDraggingPortrait ? '' : 'transition-transform duration-100'
                                }`}
                              />
                            ) : (
                              <SummonSigilIcon className="w-9 h-9" style={{ color: activeVfx.hex }} />
                            )}
                          </div>
                          <SummonVfxOverlay
                            key={`${form.vfxTheme}_${previewBurst}`}
                            theme={form.vfxTheme}
                            isSummoning={previewBurst > 0}
                            preview
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewBurst((k) => k + 1)}
                          title={t('summons.replayAria')}
                          aria-label={t('summons.replayAria')}
                          className="absolute -bottom-1 -right-1 z-20 w-7 h-7 rounded-full bg-slate-950 hover:bg-slate-800 border border-amber-400/60 text-amber-300 flex items-center justify-center shadow-lg transition-colors"
                        >
                          <Play className="w-3 h-3 fill-current ml-0.5" />
                        </button>
                      </div>

                      <div className="flex-1 space-y-2 min-w-0">
                        <input
                          type="text"
                          required
                          maxLength={40}
                          value={form.name}
                          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                          placeholder={t('summons.namePlaceholder')}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                        />
                        <div className="flex items-center gap-2 flex-wrap">
                          <label className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors">
                            <Upload className="w-3.5 h-3.5 text-amber-300" />
                            <span>
                              {form.avatar ? t('summons.changePortrait') : t('summons.uploadPortrait')}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleUploadAvatar}
                              className="hidden"
                            />
                          </label>
                          {form.avatar && (
                            <button
                              type="button"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  avatar: '',
                                  tokenImageScale: 1,
                                  tokenImageX: 0,
                                  tokenImageY: 0
                                }))
                              }
                              className="text-xs text-rose-300 hover:text-rose-200"
                            >
                              {t('summons.removePortrait')}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {form.avatar && (
                      <div className="rounded-xl bg-slate-950/75 border border-amber-500/20 px-3 py-2.5 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                            <Move className="w-3.5 h-3.5 text-amber-300" />
                            {t('summons.panHint')}
                          </span>
                          <span className="font-mono text-amber-300 tabular-nums">
                            {Math.round((Number(form.tokenImageScale) || 1) * 100)}%
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                tokenImageScale: clampPortraitScale(
                                  (Number(p.tokenImageScale) || 1) - 0.1
                                )
                              }))
                            }
                            aria-label={t('summons.zoomOut')}
                            title={t('summons.zoomOut')}
                            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-amber-300 transition-colors"
                          >
                            <ZoomOut className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="range"
                            min="0.4"
                            max="3"
                            step="0.05"
                            value={Number(form.tokenImageScale) || 1}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                tokenImageScale: clampPortraitScale(parseFloat(e.target.value))
                              }))
                            }
                            className="flex-1 accent-amber-400 cursor-pointer"
                            aria-label={t('summons.zoomIn')}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                tokenImageScale: clampPortraitScale(
                                  (Number(p.tokenImageScale) || 1) + 0.1
                                )
                              }))
                            }
                            aria-label={t('summons.zoomIn')}
                            title={t('summons.zoomIn')}
                            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-amber-300 transition-colors"
                          >
                            <ZoomIn className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                tokenImageScale: 1,
                                tokenImageX: 0,
                                tokenImageY: 0
                              }))
                            }
                            aria-label={t('summons.resetView')}
                            title={t('summons.resetView')}
                            className="px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-300 hover:text-amber-200 flex items-center gap-1 transition-colors"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span className="hidden sm:inline">{t('summons.reset')}</span>
                          </button>
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 tabular-nums">
                          <span>X: {Math.round(Number(form.tokenImageX) || 0)}%</span>
                          <span>Y: {Math.round(Number(form.tokenImageY) || 0)}%</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* VFX style */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-400">
                      {t('summons.vfxLabel')}
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {SUMMON_VFX_THEMES.map((v) => {
                        const active = form.vfxTheme === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setForm((p) => ({ ...p, vfxTheme: v.id }));
                              setPreviewBurst((k) => k + 1);
                            }}
                            title={t(`summons.vfx.${v.id}.label`, v.label)}
                            className={`py-2 px-1 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                              active
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                            style={
                              active
                                ? { borderColor: v.hex, boxShadow: `0 0 12px ${v.hex}33` }
                                : undefined
                            }
                          >
                            <span
                              className="w-4 h-4 rounded-full"
                              style={{
                                backgroundColor: v.hex,
                                boxShadow: `0 0 10px ${v.hex}aa`
                              }}
                            />
                            <span className="text-[11px] font-bold">
                              {t(`summons.vfx.${v.id}.short`, v.short)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Numeric stats */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        {t('summons.hp')}
                      </label>
                      <FantasyNumberInput
                        accent="gold"
                        compact
                        stepper
                        min={1}
                        max={999}
                        value={form.hp}
                        onChange={(val) => setForm((p) => ({ ...p, hp: val }))}
                        className="w-full"
                        inputClassName="py-1.5 text-xs text-rose-200"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        {t('summons.ac')}
                      </label>
                      <FantasyNumberInput
                        accent="gold"
                        compact
                        stepper
                        min={0}
                        max={40}
                        value={form.ac}
                        onChange={(val) => setForm((p) => ({ ...p, ac: val }))}
                        className="w-full"
                        inputClassName="py-1.5 text-xs text-sky-200"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        {t('summons.speed')}
                      </label>
                      <FantasyNumberInput
                        accent="gold"
                        compact
                        stepper
                        step={5}
                        min={0}
                        max={120}
                        value={form.speed}
                        onChange={(val) => setForm((p) => ({ ...p, speed: val }))}
                        className="w-full"
                        inputClassName="py-1.5 text-xs text-emerald-200"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        {t('summons.init')} +
                      </label>
                      <FantasyNumberInput
                        accent="gold"
                        compact
                        stepper
                        allowNegative
                        min={-10}
                        max={20}
                        value={form.initiativeBonus}
                        onChange={(val) => setForm((p) => ({ ...p, initiativeBonus: val }))}
                        className="w-full"
                        inputClassName="py-1.5 text-xs text-amber-200"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        {t('summons.size')}
                      </label>
                      <FantasySelect
                        accent="gold"
                        value={form.size}
                        options={summonSizeOptions}
                        onChange={(val) => setForm((p) => ({ ...p, size: Number(val) || 1 }))}
                        triggerClassName="py-1.5 px-2 text-xs font-mono"
                        align="right"
                        title={t('summons.sizeTitle')}
                      />
                    </div>
                  </div>

                  {/* Initiative toggle */}
                  <div className="pt-0.5">
                    <FantasyCheckbox
                      accent="gold"
                      checked={form.inInitiative}
                      onChange={(checked) => setForm((p) => ({ ...p, inInitiative: checked }))}
                      label={t('summons.inInitToggle')}
                    />
                  </div>

                  {/* Actions */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-400">
                      {t('summons.actions')}
                    </div>
                    {(form.actions || []).map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-slate-100">{act.name}</span>{' '}
                          {act.bonus && <span className="font-mono tabular-nums text-amber-300">{act.bonus}</span>}{' '}
                          {act.damage && <span className="font-mono tabular-nums text-rose-300">{act.damage}</span>}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              actions: p.actions.filter((a) => a.id !== act.id)
                            }))
                          }
                          className="text-slate-500 hover:text-rose-300 p-1"
                          aria-label={t('summons.deleteActionAria')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
                      <input
                        type="text"
                        placeholder={t('summons.actionNamePlaceholder')}
                        value={newAction.name}
                        onChange={(e) => setNewAction((p) => ({ ...p, name: e.target.value }))}
                        className="sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                      />
                      <input
                        type="text"
                        placeholder="+5"
                        value={newAction.bonus}
                        onChange={(e) => setNewAction((p) => ({ ...p, bonus: e.target.value }))}
                        className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono tabular-nums text-xs text-amber-300 focus:outline-none focus:border-amber-400"
                      />
                      <input
                        type="text"
                        placeholder="2d6+3"
                        value={newAction.damage}
                        onChange={(e) => setNewAction((p) => ({ ...p, damage: e.target.value }))}
                        className="sm:col-span-3 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono tabular-nums text-xs text-rose-300 focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={handleAddAction}
                        className="sm:col-span-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-amber-200 transition-colors"
                      >
                        {t('common.add', 'Добавить')}
                      </button>
                    </div>
                  </div>

                  {/* Traits */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-400">
                      {t('summons.traitsLabel')}
                    </label>
                    <textarea
                      rows={2}
                      value={form.traits}
                      onChange={(e) => setForm((p) => ({ ...p, traits: e.target.value }))}
                      placeholder={t('summons.traitsPlaceholder')}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-400 resize-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-800 bg-slate-900/75 shrink-0">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                  >
                    {t('common.cancel', 'Отмена')}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-200 text-xs font-bold transition-colors"
                  >
                    {t('common.save', 'Сохранить')}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
