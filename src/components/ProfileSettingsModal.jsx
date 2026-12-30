import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  User,
  Crown,
  Check,
  LogOut,
  Image as ImageIcon,
  Globe,
  Upload,
  RotateCcw,
  Trash2,
  Mail,
  SlidersHorizontal,
  ScrollText,
  Rows3,
  Columns2,
  Feather,
  Sparkles
} from 'lucide-react';
import {
  SITE_LANGUAGES,
  SITE_BACKGROUND_PRESETS,
  DEFAULT_SITE_BG_DIM,
  DEFAULT_SITE_BG_BLUR
} from '../i18n/translations.js';
import { useI18n } from '../i18n/useI18n.js';
import { uploadMediaImage } from '../utils/mediaStorage.js';
import { InspirationCoinIcon, MaliceCoinIcon, ChaosCoinIcon } from './OmenCoinsPanel.jsx';
import { lockBodyScroll } from '../utils/scrollLock.js';

export default function ProfileSettingsModal({
  isOpen,
  onClose,
  profile,
  userEmail = '',
  effectiveUid = '',
  onUpdateProfile,
  onSignOut,
  onOpenChangelog,
  showToast
}) {
  const { language, setLanguage, t } = useI18n();
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'appearance' | 'language'
  const [nameDraft, setNameDraft] = useState(null);
  const [uploadingBg, setUploadingBg] = useState(false);
  const displayedName = nameDraft ?? (profile?.displayName || '');

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    return lockBodyScroll();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  const currentBgId = profile?.siteBgId || 'obsidian';
  const customBgUrl = profile?.siteBgCustomUrl || '';
  const bgDim =
    typeof profile?.siteBgDim === 'number' ? profile.siteBgDim : DEFAULT_SITE_BG_DIM;
  const bgBlur =
    typeof profile?.siteBgBlur === 'number' ? profile.siteBgBlur : DEFAULT_SITE_BG_BLUR;

  const handleSaveName = (e) => {
    e.preventDefault();
    const cleaned = displayedName.trim().slice(0, 30);
    if (!cleaned) return;
    onUpdateProfile?.({ displayName: cleaned });
    setNameDraft(null);
    showToast?.(t('settings.nameSaved', 'Имя обновлено!'));
  };

  const handleSelectBgPreset = (presetId) => {
    onUpdateProfile?.({ siteBgId: presetId });
    try {
      window.localStorage?.setItem('ultima_draconis_site_bg', presetId);
    } catch {}
    showToast?.(t('settings.bgUpdated', 'Фон сайта обновлён!'));
  };

  const handleUploadCustomBg = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBg(true);
    try {
      const { url } = await uploadMediaImage(file, {
        folder: 'site_bg',
        ownerId: effectiveUid || 'profile',
        maxDim: 1600,
        quality: 0.78,
        maxMb: 8
      });
      await onUpdateProfile?.({
        siteBgId: 'custom',
        siteBgCustomUrl: url
      });
      showToast?.(t('settings.bgUpdated', 'Фон сайта обновлён!'));
    } catch (err) {
      showToast?.(err?.message || 'Не удалось загрузить изображение.');
    } finally {
      setUploadingBg(false);
      e.target.value = '';
    }
  };

  const handleSelectLanguage = (langId) => {
    setLanguage(langId);
    onUpdateProfile?.({ language: langId });
    const langLabel = SITE_LANGUAGES.find((l) => l.id === langId)?.native || langId;
    showToast?.(`${t('settings.langChanged', 'Язык сайта изменён')}: ${langLabel}`);
  };

  const tabs = [
    { id: 'profile', label: t('settings.tabProfile', 'Профиль'), icon: User },
    { id: 'appearance', label: t('settings.tabAppearance', 'Оформление'), icon: ImageIcon },
    { id: 'language', label: t('settings.tabLanguage', 'Язык'), icon: Globe }
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[9995] bg-black/78 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 font-serif"
      role="dialog"
      aria-modal="true"
      aria-label={t('settings.title', 'Профиль и настройки')}
      onMouseDown={onClose}
    >
      <div
        className="ud-ornate ud-modal-polish w-full max-w-3xl max-h-[90dvh] flex flex-col overflow-hidden text-slate-100"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="shrink-0 px-5 sm:px-6 py-4 border-b border-amber-500/25 flex items-center justify-between gap-4">
          <div className="min-w-0 flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-slate-950/90 border border-amber-400/55 flex items-center justify-center shrink-0 shadow-lg">
              {profile?.role === 'dm' ? (
                <Crown className="w-5 h-5 text-[#cbbcd6]" />
              ) : (
                <User className="w-5 h-5 text-amber-300" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-amber-200 truncate">
                {t('settings.title', 'Профиль и настройки')}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {t('settings.subtitle', 'Роль, имя, внешний вид и язык интерфейса')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="ud-modal-close w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label={t('settings.close', 'Закрыть')}
            title={`${t('settings.close', 'Закрыть')} (Esc)`}
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Sub-navigation */}
        <nav
          className="shrink-0 px-5 sm:px-6 border-b border-amber-500/20 bg-slate-950/55 flex items-center gap-1 overflow-x-auto"
          aria-label={t('settings.title', 'Профиль и настройки')}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-active={active ? 'true' : 'false'}
                onClick={() => setActiveTab(tab.id)}
                className="ud-comp-subtab px-4 py-3 text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* ===================== PROFILE TAB ===================== */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Role */}
              <section className="space-y-2.5">
                <h3 className="text-xs uppercase tracking-[0.14em] font-bold text-amber-300/90">
                  {t('settings.roleLabel', 'Роль за столом')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onUpdateProfile?.({ role: 'player' })}
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3.5 ${
                      profile?.role !== 'dm'
                        ? 'bg-sky-500/15 border-sky-400/75 text-sky-100 shadow-[0_0_20px_rgba(56,189,248,0.14)]'
                        : 'bg-slate-950/65 border-amber-500/20 text-slate-300 hover:border-amber-400/45'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
                      <User className="w-5 h-5 text-sky-300" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">{t('role.player', 'Игрок')}</div>
                    </div>
                    {profile?.role !== 'dm' && (
                      <Check className="w-4 h-4 text-sky-300 shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateProfile?.({ role: 'dm' })}
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3.5 ${
                      profile?.role === 'dm'
                        ? 'bg-[#2a2233]/55 border-[#7c668f]/65 text-[#e2d8eb] shadow-[0_0_16px_rgba(124,102,143,0.14)]'
                        : 'bg-slate-950/65 border-amber-500/20 text-slate-300 hover:border-amber-400/45'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-[#2f2538]/70 border border-[#7c668f]/45 flex items-center justify-center shrink-0">
                      <Crown className="w-5 h-5 text-[#cbbcd6]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">
                        {t('role.dmFull', 'Мастер Подземелий')}
                      </div>
                    </div>
                    {profile?.role === 'dm' && (
                      <Check className="w-4 h-4 text-[#cbbcd6] shrink-0" />
                    )}
                  </button>
                </div>
              </section>

              {/* Display Name */}
              <section className="space-y-2.5 pt-4 border-t border-amber-500/15">
                <label
                  htmlFor="ud-profile-display-name"
                  className="text-xs uppercase tracking-[0.14em] font-bold text-amber-300/90 block"
                >
                  {t('settings.displayName', 'Отображаемое имя')}
                </label>
                <form onSubmit={handleSaveName} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="ud-profile-display-name"
                    type="text"
                    maxLength={30}
                    value={displayedName}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder={t('settings.displayNamePlaceholder', 'Введите имя...')}
                    className="flex-1 px-3.5 py-2.5 rounded-lg bg-slate-950/90 border border-amber-500/30 text-sm text-amber-100 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    className="ud-btn-gold px-5 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Check className="w-4 h-4" />
                    <span>{t('settings.saveName', 'Сохранить')}</span>
                  </button>
                </form>
              </section>

              {/* Inspiration Mode */}
              <section className="space-y-2.5 pt-4 border-t border-amber-500/15">
                <h3 className="text-xs uppercase tracking-[0.14em] font-bold text-amber-300/90">
                  {t('settings.inspirationTitle', 'Вдохновение / Монеты Знамения')}
                </h3>
                <p className="text-xs text-slate-400">
                  {t('settings.inspirationHint', 'Выберите, как отображается система перебросов и судьбы в листе персонажа')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateProfile?.({ inspirationMode: 'standard' });
                      showToast?.(t('settings.inspirationToastStd', 'Включён режим: Обычное вдохновение'));
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      (profile?.inspirationMode || 'standard') === 'standard'
                        ? 'bg-amber-500/15 border-amber-400/75 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.14)]'
                        : 'bg-slate-950/65 border-amber-500/20 text-slate-300 hover:border-amber-400/45'
                    }`}
                  >
                    <InspirationCoinIcon className="w-6 h-6" active />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">{t('settings.inspirationStd', 'Обычное вдохновение')}</div>
                      <div className="text-[11px] text-slate-400">{t('settings.inspirationStdDesc', 'Классическая кнопка D&D 5e')}</div>
                    </div>
                    {(profile?.inspirationMode || 'standard') === 'standard' && (
                      <Check className="w-4 h-4 text-amber-300 shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onUpdateProfile?.({ inspirationMode: 'omen_coins' });
                      showToast?.(t('settings.inspirationToastOmen', 'Включён режим: Монеты Знамения'));
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      profile?.inspirationMode === 'omen_coins'
                        ? 'bg-[#2a2233]/55 border-[#7c668f]/65 text-[#e2d8eb] shadow-[0_0_16px_rgba(124,102,143,0.14)]'
                        : 'bg-slate-950/65 border-amber-500/20 text-slate-300 hover:border-amber-400/45'
                    }`}
                  >
                    <div className="flex items-center -space-x-1.5 shrink-0">
                      <InspirationCoinIcon className="w-5 h-5" active />
                      <MaliceCoinIcon className="w-5 h-5" active />
                      <ChaosCoinIcon className="w-5 h-5" active />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">{t('settings.inspirationOmen', 'Монеты Знамения')}</div>
                      <div className="text-[11px] text-slate-400">{t('settings.inspirationOmenDesc', 'Вдохновение · Злорадство · Хаос (3→1)')}</div>
                    </div>
                    {profile?.inspirationMode === 'omen_coins' && (
                      <Check className="w-4 h-4 text-[#cbbcd6] shrink-0" />
                    )}
                  </button>
                </div>
              </section>

              {/* Abilities & Skills Layout Mode */}
              <section className="space-y-2.5 pt-4 border-t border-amber-500/15">
                <h3 className="text-xs uppercase tracking-[0.14em] font-bold text-amber-300/90">
                  {t('settings.abilitiesLayoutTitle', 'Характеристики и навыки')}
                </h3>
                <p className="text-xs text-slate-400">
                  {t('settings.abilitiesLayoutHint', 'Выберите расположение блока характеристик и навыков в листе персонажа')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateProfile?.({ abilitiesLayout: 'single' });
                      showToast?.(t('settings.abilitiesToastSingle', 'Отображение: 1 колонка (классическое)'));
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      (profile?.abilitiesLayout || 'single') === 'single'
                        ? 'bg-amber-500/15 border-amber-400/75 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.14)]'
                        : 'bg-slate-950/65 border-amber-500/20 text-slate-300 hover:border-amber-400/45'
                    }`}
                  >
                    <Rows3 className="w-5 h-5 text-amber-300 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">{t('settings.abilitiesSingle', 'Классическое (1 ряд)')}</div>
                      <div className="text-[11px] text-slate-400">{t('settings.abilitiesSingleDesc', 'Список характеристик друг под другом')}</div>
                    </div>
                    {(profile?.abilitiesLayout || 'single') === 'single' && (
                      <Check className="w-4 h-4 text-amber-300 shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onUpdateProfile?.({ abilitiesLayout: 'double' });
                      showToast?.(t('settings.abilitiesToastDouble', 'Отображение: 2 столбца (компактное)'));
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      profile?.abilitiesLayout === 'double'
                        ? 'bg-teal-500/15 border-teal-400/70 text-teal-100 shadow-[0_0_20px_rgba(45,212,191,0.14)]'
                        : 'bg-slate-950/65 border-amber-500/20 text-slate-300 hover:border-amber-400/45'
                    }`}
                  >
                    <Columns2 className="w-5 h-5 text-teal-300 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">{t('settings.abilitiesDouble', 'В 2 столбца')}</div>
                      <div className="text-[11px] text-slate-400">{t('settings.abilitiesDoubleDesc', 'Две сбалансированные колонки')}</div>
                    </div>
                    {profile?.abilitiesLayout === 'double' && (
                      <Check className="w-4 h-4 text-teal-300 shrink-0" />
                    )}
                  </button>
                </div>
              </section>

              {/* Level-Up Mode selector */}
              <section className="space-y-2.5 pt-4 border-t border-amber-500/15">
                <div>
                  <h3 className="text-sm font-bold text-amber-200">
                    {t('settings.levelUpTitle', 'Повышение уровня')}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {t(
                      'settings.levelUpHint',
                      'Выберите, открывать ли пошаговый мастер при повышении уровня или менять его сразу вручную'
                    )}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateProfile?.({ levelUpMode: 'wizard' });
                      showToast?.(t('settings.levelUpToastWizard', 'Повышение уровня: Мастер'));
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      (profile?.levelUpMode || 'wizard') !== 'manual'
                        ? 'bg-amber-500/15 border-amber-400/75 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.14)]'
                        : 'bg-slate-950/65 border-amber-500/20 text-slate-300 hover:border-amber-400/45'
                    }`}
                  >
                    <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">
                        {t('settings.levelUpWizard', 'Мастер повышения')}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {t('settings.levelUpWizardDesc', 'Хиты, ячейки, подкласс и умения')}
                      </div>
                    </div>
                    {(profile?.levelUpMode || 'wizard') !== 'manual' && (
                      <Check className="w-4 h-4 text-amber-300 shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onUpdateProfile?.({ levelUpMode: 'manual' });
                      showToast?.(t('settings.levelUpToastManual', 'Повышение уровня: Вручную'));
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      profile?.levelUpMode === 'manual'
                        ? 'bg-teal-500/15 border-teal-400/70 text-teal-100 shadow-[0_0_20px_rgba(45,212,191,0.14)]'
                        : 'bg-slate-950/65 border-amber-500/20 text-slate-300 hover:border-amber-400/45'
                    }`}
                  >
                    <SlidersHorizontal className="w-5 h-5 text-teal-300 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">
                        {t('settings.levelUpManual', 'Вручную')}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {t('settings.levelUpManualDesc', 'Мгновенное +1 к уровню без шагов')}
                      </div>
                    </div>
                    {profile?.levelUpMode === 'manual' && (
                      <Check className="w-4 h-4 text-teal-300 shrink-0" />
                    )}
                  </button>
                </div>
              </section>

              {/* Raven Chronicler toggle */}
              <section className="space-y-2.5 pt-4 border-t border-amber-500/15">
                <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-amber-500/20 bg-slate-950/65">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg border border-amber-400/35 bg-amber-500/12 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                      <Feather className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-amber-100">
                        {t('settings.ravenTitle', 'Ворон-летописец')}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                        {t(
                          'settings.ravenHint',
                          'Редко выглядывает из угла с D&D-байками и реагирует на 1 и 20 (не появляется на боевом столе)'
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={profile?.ravenEnabled !== false}
                    onClick={() => {
                      const nextEnabled = profile?.ravenEnabled === false;
                      onUpdateProfile?.({ ravenEnabled: nextEnabled });
                      showToast?.(
                        nextEnabled
                          ? t('settings.ravenEnabledToast', 'Ворон-летописец вернулся на жёрдочку!')
                          : t('settings.ravenDisabledToast', 'Ворон-летописец улетел отдыхать.')
                      );
                    }}
                    className={`relative w-11 h-6 rounded-full border transition-colors shrink-0 cursor-pointer ${
                      profile?.ravenEnabled !== false
                        ? 'bg-amber-500/35 border-amber-400/75'
                        : 'bg-slate-900 border-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full transition-transform ${
                        profile?.ravenEnabled !== false
                          ? 'translate-x-5.5 bg-amber-200 shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                          : 'translate-x-1 bg-slate-500'
                      }`}
                    />
                  </button>
                </div>
              </section>

              {/* Account info */}
              {userEmail && (
                <section className="pt-4 border-t border-amber-500/15 flex items-center gap-3 text-xs text-slate-300">
                  <Mail className="w-4 h-4 text-amber-400/80 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      {t('settings.account', 'Аккаунт')}
                    </div>
                    <div className="truncate font-mono text-slate-200">{userEmail}</div>
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ===================== APPEARANCE TAB ===================== */}
          {activeTab === 'appearance' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-amber-200">
                      {t('settings.bgTitle', 'Основной задний фон')}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {t(
                        'settings.bgHint',
                        'Выберите готовую сцену или загрузите собственное изображение'
                      )}
                    </p>
                  </div>
                  {(currentBgId !== 'obsidian' || bgDim !== DEFAULT_SITE_BG_DIM || bgBlur !== DEFAULT_SITE_BG_BLUR) && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateProfile?.({
                          siteBgId: 'obsidian',
                          siteBgDim: DEFAULT_SITE_BG_DIM,
                          siteBgBlur: DEFAULT_SITE_BG_BLUR
                        });
                      }}
                      className="text-xs text-amber-300/90 hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t('settings.bgReset', 'Сбросить фон')}</span>
                    </button>
                  )}
                </div>

                {/* Preset cards grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {SITE_BACKGROUND_PRESETS.map((preset) => {
                    const selected = currentBgId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectBgPreset(preset.id)}
                        className={`group relative rounded-lg overflow-hidden border text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-amber-400 ring-2 ring-amber-400/40 shadow-[0_0_20px_rgba(232,190,98,0.22)]'
                            : 'border-amber-500/25 hover:border-amber-400/60'
                        }`}
                      >
                        <div className="relative aspect-video w-full bg-[#09080c] overflow-hidden">
                          {preset.url ? (
                            <img
                              src={preset.url}
                              alt={t(preset.labelKey, preset.defaultLabel)}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div
                              className="w-full h-full"
                              style={{
                                background:
                                  'radial-gradient(ellipse 80% 50% at 50% 0%, rgba(196,152,74,0.16), transparent 65%), linear-gradient(180deg, #131116 0%, #07070a 100%)'
                              }}
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                          {selected && (
                            <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          )}
                          <span className="absolute bottom-2 left-2.5 right-2.5 text-xs font-bold text-amber-100 drop-shadow">
                            {t(preset.labelKey, preset.defaultLabel)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Custom background upload */}
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  {customBgUrl && (
                    <button
                      type="button"
                      onClick={() => handleSelectBgPreset('custom')}
                      className={`relative w-32 aspect-video rounded-lg overflow-hidden border transition-all cursor-pointer ${
                        currentBgId === 'custom'
                          ? 'border-amber-400 ring-2 ring-amber-400/40'
                          : 'border-amber-500/25 hover:border-amber-400/60'
                      }`}
                    >
                      <img
                        src={customBgUrl}
                        alt={t('settings.bgCustom', 'Своё изображение')}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-black/70 text-[10px] font-bold text-amber-200 truncate">
                        {t('settings.bgCustom', 'Своё изображение')}
                      </span>
                    </button>
                  )}

                  <label className="ud-btn-obsidian px-4 py-2.5 text-xs font-bold inline-flex items-center gap-2 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      {uploadingBg ? '...' : t('settings.bgUpload', 'Загрузить фон')}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingBg}
                      onChange={handleUploadCustomBg}
                      className="hidden"
                    />
                  </label>

                  {customBgUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProfile?.({
                          siteBgId: currentBgId === 'custom' ? 'obsidian' : currentBgId,
                          siteBgCustomUrl: ''
                        })
                      }
                      className="text-xs text-rose-300/90 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('settings.bgRemoveCustom', 'Убрать свой фон')}</span>
                    </button>
                  )}
                </div>
              </section>

              {/* Dimming & Blur sliders */}
              {currentBgId !== 'obsidian' && (
                <section className="space-y-4 pt-4 border-t border-amber-500/15">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] font-bold text-amber-300/90">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{t('settings.tabAppearance', 'Оформление')}</span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="w-36 text-slate-300 shrink-0">
                        {t('settings.bgDim', 'Затемнение фона')}
                      </span>
                      <input
                        type="range"
                        min={15}
                        max={90}
                        step={1}
                        value={bgDim}
                        onChange={(e) =>
                          onUpdateProfile?.({ siteBgDim: parseInt(e.target.value, 10) })
                        }
                        className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                      />
                      <span className="w-11 text-right font-mono text-amber-300 tabular-nums">
                        {bgDim}%
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="w-36 text-slate-300 shrink-0">
                        {t('settings.bgBlur', 'Размытие фона')}
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={12}
                        step={1}
                        value={bgBlur}
                        onChange={(e) =>
                          onUpdateProfile?.({ siteBgBlur: parseInt(e.target.value, 10) })
                        }
                        className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                      />
                      <span className="w-11 text-right font-mono text-amber-300 tabular-nums">
                        {bgBlur}px
                      </span>
                    </div>
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ===================== LANGUAGE TAB ===================== */}
          {activeTab === 'language' && (
            <section className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-amber-200">
                  {t('settings.langTitle', 'Язык интерфейса')}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {t(
                    'settings.langHint',
                    'Меняет язык меню, навигации, вкладок и системных окон'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SITE_LANGUAGES.map((lang) => {
                  const selected = language === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => handleSelectLanguage(lang.id)}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        selected
                          ? 'bg-amber-500/18 border-amber-400 text-amber-100 shadow-[0_0_20px_rgba(232,190,98,0.18)]'
                          : 'bg-slate-950/65 border-amber-500/20 text-slate-300 hover:border-amber-400/50 hover:text-amber-100'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-lg bg-slate-900 border border-amber-500/35 flex items-center justify-center font-mono text-xs font-bold text-amber-300 shrink-0">
                          {lang.short}
                        </span>
                        <span className="text-sm font-bold truncate">{lang.native}</span>
                      </div>
                      {selected && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <footer className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-amber-500/25 bg-slate-950/60 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onSignOut?.();
            }}
            className="ud-btn-danger px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('settings.signOut', 'Выйти из аккаунта')}</span>
          </button>

          <div className="flex items-center gap-2">
            {onOpenChangelog && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onOpenChangelog();
                }}
                className="ud-btn-obsidian px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer text-amber-200"
              >
                <ScrollText className="w-3.5 h-3.5" />
                <span>{t('header.whatsNew', 'Что нового')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="ud-btn-obsidian px-5 py-2 text-xs font-bold cursor-pointer"
            >
              {t('settings.close', 'Закрыть')}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}
