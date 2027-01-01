import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  BedDouble, User, Users, Shield, BookOpen, Check, Sparkles, Plus, Trash2,
  Upload, Download, Heart, Wand2, Flame, Scroll, Award, Eye, Zap, Navigation,
  Settings, X, RotateCcw, Skull, Edit3, Brain, Search, Move, Crown,
  LayoutGrid, LayoutList, List, ChevronDown, ChevronUp
} from 'lucide-react';
import {
  ABILITIES, SKILLS, SPELL_SCHOOLS, DAMAGE_TYPES,
  CLASS_RESOURCE_PRESETS, DEFAULT_SPELL_SLOTS, DEFAULT_CHARACTER,
  EXHAUSTION_LEVELS, TOKEN_BORDER_COLORS, TOKEN_FRAMES, CHARACTER_CONDITIONS
} from '../constants/dnd.js';
import {
  getModifier, formatMod, getProficiencyBonus,
  DND_XP_THRESHOLDS, getLevelFromXp, getXpProgressInfo,
  createUniqueId, rollSingleDie, getBreakdownSegmentStyle
} from '../utils/dndHelpers.js';
import { uploadMediaImage } from '../utils/mediaStorage.js';
import RichCharacterTextBlock from './RichCharacterTextBlock.jsx';
import TokenFrameVisual from './TokenFrameVisual.jsx';
import AttacksCombatPanel from './AttacksCombatPanel.jsx';
import HeroSelectorModal from './HeroSelectorModal.jsx';
import DiceFormulaText from './DiceFormulaText.jsx';
import CastSpellModal from './CastSpellModal.jsx';
import SorceryPointsPanel from './SorceryPointsPanel.jsx';
import CharacterSummonsSection from './CharacterSummonsSection.jsx';
import CharacterInventoryTab from './CharacterInventoryTab.jsx';
import { SummonSigilIcon, AdventurerSatchelIcon } from './FantasyIcons.jsx';
import { FantasySelect } from './FantasyControls.jsx';
import OmenCoinsPanel from './OmenCoinsPanel.jsx';
import ConditionsModal from './ConditionsModal.jsx';
import LevelUpWizardModal from './LevelUpWizardModal.jsx';
import HeaderFieldDropdown from './HeaderFieldDropdown.jsx';
import ClassRichText from './ClassRichText.jsx';
import {
  loadClassesCatalog,
  findClassEntry,
  parseHitDieSides,
  getClassResourcePresetKey,
  localizeClassResourceName
} from '../utils/levelUpHelpers.js';
import {
  isSorcererClass,
  getSorcererLevel,
  getMaxSorceryPoints,
  inferSpellDamageType
} from '../utils/spellCasting.js';
import { useI18n } from '../i18n/useI18n.js';
import {
  localizeClassName,
  localizeSubclassName
} from '../data/compendium/classesLevelUpI18n.js';

const DND_ALIGNMENTS = [
  { id: 'lg', value: 'Законно-доброе', key: 'alignment.lg', code: 'LG' },
  { id: 'ng', value: 'Нейтрально-доброе', key: 'alignment.ng', code: 'NG' },
  { id: 'cg', value: 'Хаотично-доброе', key: 'alignment.cg', code: 'CG' },
  { id: 'ln', value: 'Законно-нейтральное', key: 'alignment.ln', code: 'LN' },
  { id: 'n', value: 'Истинно-нейтральное', key: 'alignment.n', code: 'N' },
  { id: 'cn', value: 'Хаотично-нейтральное', key: 'alignment.cn', code: 'CN' },
  { id: 'le', value: 'Законно-злое', key: 'alignment.le', code: 'LE' },
  { id: 'ne', value: 'Нейтрально-злое', key: 'alignment.ne', code: 'NE' },
  { id: 'ce', value: 'Хаотично-злое', key: 'alignment.ce', code: 'CE' },
  { id: 'unaligned', value: 'Без мировоззрения', key: 'alignment.unaligned', code: '—' }
];

const CLASS_RESOURCE_BACKGROUNDS = [
  {
    keywords: ['второе дыхание'],
    src: '/assets/aistudio/_______________d3a54926.webp'
  },
  {
    keywords: ['ярость'],
    src: '/assets/aistudio/_______4cdf84b1.webp'
  },
  {
    keywords: ['очки ки', 'очки ци', 'ки', 'ци'],
    src: '/assets/aistudio/________5cb1646c.webp'
  },
  {
    keywords: ['всплеск действий'],
    src: '/assets/aistudio/_________________5638b3b1.webp'
  },
  {
    keywords: ['бардовское вдохновение', 'вдохновение барда'],
    src: '/assets/aistudio/_______________________f0cbf926.webp'
  },
  {
    keywords: ['дикий облик'],
    src: '/assets/aistudio/____________7e350271.webp'
  },
  {
    keywords: ['божественный канал'],
    src: '/assets/aistudio/___________________fe20553e.webp'
  },
  {
    keywords: ['наложение рук'],
    src: '/assets/aistudio/Gemini_Generated_Image_f3be6b11.webp'
  }
];

const PRESET_LABEL_KEYS = {
  'Второе дыхание': 'resPreset.secondWind',
  'Всплеск действий': 'resPreset.actionSurge',
  'Ярость': 'resPreset.rage',
  'Очки Ки': 'resPreset.kiPoints',
  'Вдохновение барда': 'resPreset.bardicInsp',
  'Божественный канал': 'resPreset.channelDivinity',
  'Наложение рук (хиты)': 'resPreset.layOnHands',
  'Дикий облик': 'resPreset.wildShape'
};

const PRESET_KEY_TO_BG_SRC = {
  'resPreset.secondWind': '/assets/aistudio/_______________d3a54926.webp',
  'resPreset.rage': '/assets/aistudio/_______4cdf84b1.webp',
  'resPreset.kiPoints': '/assets/aistudio/________5cb1646c.webp',
  'resPreset.actionSurge': '/assets/aistudio/_________________5638b3b1.webp',
  'resPreset.bardicInsp': '/assets/aistudio/_______________________f0cbf926.webp',
  'resPreset.wildShape': '/assets/aistudio/____________7e350271.webp',
  'resPreset.channelDivinity': '/assets/aistudio/___________________fe20553e.webp',
  'resPreset.layOnHands': '/assets/aistudio/Gemini_Generated_Image_f3be6b11.webp'
};

const getClassResourceBgImage = (resourceName) => {
  const presetKey = getClassResourcePresetKey(resourceName);
  if (presetKey && PRESET_KEY_TO_BG_SRC[presetKey]) {
    return PRESET_KEY_TO_BG_SRC[presetKey];
  }
  const normalized = String(resourceName || '').trim().toLowerCase().replace(/ё/g, 'е');
  if (!normalized) return null;
  for (const entry of CLASS_RESOURCE_BACKGROUNDS) {
    if (entry.keywords.some((kw) => normalized === kw)) {
      return entry.src;
    }
  }
  for (const entry of CLASS_RESOURCE_BACKGROUNDS) {
    if (entry.keywords.some((kw) => kw.length > 3 && normalized.includes(kw))) {
      return entry.src;
    }
  }
  return null;
};

const getClassResourceLevelCap = (resourceName, level, charObj) => {
  const lvl = Math.max(1, Math.min(20, Number(level) || 1));
  const presetKey = getClassResourcePresetKey(resourceName);
  const normalized = String(resourceName || '').trim().toLowerCase().replace(/ё/g, 'е');
  if (presetKey === 'resPreset.rage' || normalized.includes('ярость')) {
    if (lvl >= 20) return 10;
    if (lvl >= 17) return 6;
    if (lvl >= 12) return 5;
    if (lvl >= 6) return 4;
    if (lvl >= 3) return 3;
    return 2;
  }
  if (presetKey === 'resPreset.secondWind' || normalized.includes('второе дыхание')) {
    if (lvl >= 10) return 4;
    if (lvl >= 4) return 3;
    return 2;
  }
  if (presetKey === 'resPreset.actionSurge' || normalized.includes('всплеск действий')) {
    return lvl >= 17 ? 2 : 1;
  }
  if (
    presetKey === 'resPreset.kiPoints' ||
    normalized.includes('очки ки') ||
    normalized.includes('очки ци') ||
    normalized === 'ки' ||
    normalized === 'ци'
  ) {
    return lvl;
  }
  if (presetKey === 'resPreset.channelDivinity' || normalized.includes('божественный канал')) {
    if (lvl >= 18) return 3;
    if (lvl >= 6) return 2;
    return 1;
  }
  if (presetKey === 'resPreset.wildShape' || normalized.includes('дикий облик')) {
    if (lvl >= 20) return 10;
    if (lvl >= 17) return 4;
    return 2;
  }
  if (presetKey === 'resPreset.layOnHands' || normalized.includes('наложение рук')) {
    return lvl * 5;
  }
  if (
    presetKey === 'resPreset.bardicInsp' ||
    normalized.includes('вдохновение барда') ||
    normalized.includes('бардовское вдохновение')
  ) {
    const chaMod = getModifier(charObj?.stats?.cha ?? 10);
    const levelProgressionMax = lvl >= 20 ? 6 : lvl >= 4 ? 5 : 3;
    return Math.max(1, Math.min(6, Math.max(chaMod, levelProgressionMax)));
  }
  return lvl;
};

const LEVEL_UP_ARROWS = [
  { left: '8%', delay: 0, duration: 640, size: 16 },
  { left: '18%', delay: 90, duration: 720, size: 20 },
  { left: '28%', delay: 40, duration: 600, size: 15 },
  { left: '39%', delay: 140, duration: 760, size: 22 },
  { left: '50%', delay: 20, duration: 650, size: 18 },
  { left: '61%', delay: 170, duration: 700, size: 20 },
  { left: '72%', delay: 60, duration: 620, size: 16 },
  { left: '82%', delay: 120, duration: 740, size: 21 },
  { left: '91%', delay: 210, duration: 680, size: 15 }
];

function LevelUpArrowsOverlay({ animKey }) {
  if (!animKey) return null;
  return (
    <div key={animKey} aria-hidden="true" className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
      <div className="level-up-glow absolute inset-0 bg-gradient-to-t from-amber-400/20 via-yellow-300/10 to-transparent" />
      {LEVEL_UP_ARROWS.map((item, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            left: item.left,
            width: `${item.size}px`,
            height: `${item.size}px`,
            animationDelay: `${item.delay}ms`,
            animationDuration: `${item.duration}ms`
          }}
          className="level-up-arrow absolute text-yellow-300 drop-shadow-[0_0_8px_rgba(250,204,21,0.95)]"
        >
          <path d="M12 19V5" />
          <path d="m5 12 7-7 7 7" />
        </svg>
      ))}
    </div>
  );
}

function ProficiencyDiamondIcon({ level = 0 }) {
  if (level === 2) {
    return (
      <svg
        viewBox="0 0 20 20"
        className="w-[18px] h-[18px] shrink-0 drop-shadow-[0_0_5px_rgba(232,188,88,0.55)]"
        aria-hidden="true"
      >
        {/* Cardinal crest spurs */}
        <path d="M10 0.7v2.4M10 16.9v2.4M0.7 10h2.4M16.9 10h2.4" stroke="#f0d080" strokeWidth="1.25" strokeLinecap="round" />
        {/* Outer double heraldic frame */}
        <path
          d="M10 2.2 17.8 10 10 17.8 2.2 10Z"
          fill="#1b140d"
          stroke="#e2b458"
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        {/* Inner faceted antique-gold gem */}
        <path
          d="M10 5 15 10 10 15 5 10Z"
          fill="#d99f3c"
          stroke="#fff0b8"
          strokeWidth="0.75"
          strokeLinejoin="round"
        />
        {/* Specular upper facet */}
        <path d="M10 5.4 14.5 10H10Z" fill="#fce8a6" fillOpacity="0.65" />
        {/* Center star glint */}
        <path d="M10 7.5 10.85 9.15 12.5 10 10.85 10.85 10 12.5 9.15 10.85 7.5 10 9.15 9.15Z" fill="#fffdf2" />
      </svg>
    );
  }
  if (level === 1) {
    return (
      <svg
        viewBox="0 0 20 20"
        className="w-[18px] h-[18px] shrink-0 drop-shadow-[0_0_4px_rgba(218,165,64,0.42)]"
        aria-hidden="true"
      >
        <path
          d="M10 3.2 16.8 10 10 16.8 3.2 10Z"
          fill="#c98e2c"
          stroke="#f8e1a0"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        <path d="M10 3.7 16.2 10H10Z" fill="#f7dd8c" fillOpacity="0.58" />
        <path
          d="M10 5.9 14.1 10 10 14.1 5.9 10Z"
          fill="none"
          stroke="rgba(56, 34, 8, 0.42)"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 20 20"
      className="w-[18px] h-[18px] shrink-0 text-slate-500/85 group-hover/prof:text-amber-300 transition-colors"
      aria-hidden="true"
    >
      <path
        d="M10 3.4 16.6 10 10 16.6 3.4 10Z"
        fill="rgba(15, 23, 42, 0.45)"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle
        cx="10"
        cy="10"
        r="1.35"
        fill="currentColor"
        className="opacity-35 group-hover/prof:opacity-85 transition-opacity"
      />
    </svg>
  );
}

function HeaderBannerBackground({
  src,
  x = 0,
  y = 0,
  scale = 1,
  blurStrength = 12,
  blurWidth = 64,
  isDragging = false
}) {
  const wrapRef = useRef(null);
  const imgRef = useRef(null);
  const [ratios, setRatios] = useState({ img: 16 / 9, box: 4 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    let rafId = 0;
    const updateBox = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nextBox = rect.width / rect.height;
        setRatios((prev) =>
          Math.abs(prev.box - nextBox) < 0.01 ? prev : { ...prev, box: nextBox }
        );
      }
    };
    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateBox);
    };
    updateBox();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    if (ro) ro.observe(el);
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, []);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const nextImg = img.naturalWidth / img.naturalHeight;
      setRatios((prev) =>
        Math.abs(prev.img - nextImg) < 0.01 ? prev : { ...prev, img: nextImg }
      );
    }
  }, [src]);

  const isWiderThanBox = ratios.img >= ratios.box;
  const uncroppedStyle = {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: isWiderThanBox ? 'auto' : '100%',
    height: isWiderThanBox ? '100%' : 'auto',
    maxWidth: 'none',
    maxHeight: 'none',
    transform: `translate(calc(-50% + ${Number(x)}%), calc(-50% + ${Number(y)}%)) scale(${Number(scale)})`,
    transformOrigin: 'center center'
  };
  const animCls = isDragging ? '' : 'transition-transform duration-150';

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none"
    >
      {/* Мягкая размытая подложка на случай отдаления (< 1×) или сдвига фона */}
      <img
        src={src}
        alt=""
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover object-center blur-xl opacity-45 scale-110 pointer-events-none select-none"
      />
      {/* Полное необрезанное изображение: на 1× заполняет панель с сохранением пропорций */}
      <img
        ref={imgRef}
        src={src}
        alt=""
        draggable={false}
        onLoad={(e) => {
          const t = e.currentTarget;
          if (t.naturalWidth > 0 && t.naturalHeight > 0) {
            const nextImg = t.naturalWidth / t.naturalHeight;
            setRatios((prev) =>
              Math.abs(prev.img - nextImg) < 0.01 ? prev : { ...prev, img: nextImg }
            );
          }
        }}
        style={uncroppedStyle}
        className={`pointer-events-none select-none ${animCls}`}
      />
      {/* Размытие слева под аватаром и именем персонажа (настраиваемые ширина и сила) */}
      {(() => {
        const numStrength = Number(blurStrength);
        const numWidth = Number(blurWidth);
        const safeStrength = Math.max(0, Math.min(28, Number.isFinite(numStrength) ? numStrength : 12));
        const safeWidth = Math.max(0, Math.min(100, Number.isFinite(numWidth) ? numWidth : 64));
        if (safeStrength <= 0 || safeWidth <= 0) return null;
        const fadeStart = Math.max(0, Math.round(safeWidth * 0.55));
        const fadeEnd = Math.min(100, Math.round(safeWidth + 28));
        const maskValue =
          safeWidth >= 100
            ? 'none'
            : `linear-gradient(to right, black 0%, black ${fadeStart}%, rgba(0,0,0,0.45) ${safeWidth}%, transparent ${fadeEnd}%)`;
        return (
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden pointer-events-none"
            style={{
              maskImage: maskValue,
              WebkitMaskImage: maskValue
            }}
          >
            <img
              src={src}
              alt=""
              draggable={false}
              style={{
                ...uncroppedStyle,
                filter: `blur(${safeStrength}px)`
              }}
              className={`pointer-events-none select-none ${animCls}`}
            />
          </div>
        );
      })()}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/30 pointer-events-none"
      />
    </div>
  );
}

export default function CharacterSheetTab({
  characters,
  activeChar,
  saveStatus,
  onSelectChar,
  onCreateChar,
  onImportChar,
  onDeleteChar,
  onUpdateChar,
  onOpenGrimoire,
  onRoll,
  inspirationMode = 'standard',
  abilitiesLayout = 'single',
  levelUpMode = 'wizard',
  isDM = false,
  showToast
}) {
  const { t, language } = useI18n();
  const numberLocale = language === 'uk' ? 'uk-UA' : language === 'en' ? 'en-US' : 'ru-RU';
  const [sheetSubTab, setSheetSubTab] = useState('main');
  const [heroSelectorOpen, setHeroSelectorOpen] = useState(false);
  const [charToDelete, setCharToDelete] = useState(null);
  const [specialModalOpen, setSpecialModalOpen] = useState(false);
  const [specialCustomSubclass, setSpecialCustomSubclass] = useState('');
  const [pendingImportChar, setPendingImportChar] = useState(null);
  const [importingChar, setImportingChar] = useState(false);
  const importFileInputRef = useRef(null);
  const [tokenSettingsOpen, setTokenSettingsOpen] = useState(false);
  const [isDraggingHeroImage, setIsDraggingHeroImage] = useState(false);
  const [heroImageDraft, setHeroImageDraft] = useState(null);
  const heroPreviewRef = useRef(null);
  const heroImageDragRef = useRef(null);
  const heroImageDraftRef = useRef(null);
  const heroWheelCommitRef = useRef(null);
  const [imageEditTarget, setImageEditTarget] = useState('token');
  const [isDraggingPortrait, setIsDraggingPortrait] = useState(false);
  const [portraitDraft, setPortraitDraft] = useState(null);
  const portraitPreviewRef = useRef(null);
  const portraitDragRef = useRef(null);
  const portraitDraftRef = useRef(null);
  const portraitWheelCommitRef = useRef(null);
  const [isDraggingHeaderBg, setIsDraggingHeaderBg] = useState(false);
  const [headerBgDraft, setHeaderBgDraft] = useState(null);
  const headerBgPreviewRef = useRef(null);
  const headerBgDragRef = useRef(null);
  const headerBgDraftRef = useRef(null);
  const headerBgWheelCommitRef = useRef(null);
  const mainLeftColRef = useRef(null);
  const mainRightTopRef = useRef(null);
  const featuresPanelRef = useRef(null);
  const activeCharRef = useRef(activeChar);
  const onUpdateCharRef = useRef(onUpdateChar);

  useEffect(() => {
    activeCharRef.current = activeChar;
    onUpdateCharRef.current = onUpdateChar;
  }, [activeChar, onUpdateChar]);

  const [showAddResource, setShowAddResource] = useState(false);
  const [newResource, setNewResource] = useState({
    id: null,
    name: '',
    max: 2,
    resetOn: 'short'
  });
  const [spellLevelFilter, setSpellLevelFilter] = useState('all');
  const [spellSearchQuery, setSpellSearchQuery] = useState('');
  const [spellSchoolFilter, setSpellSchoolFilter] = useState('all');
  const [spellTagFilter, setSpellTagFilter] = useState('all');
  const [showAddSpell, setShowAddSpell] = useState(false);

  const [castingSpell, setCastingSpell] = useState(null);
  const [spellAbilityOpen, setSpellAbilityOpen] = useState(false);
  const spellAbilityRef = useRef(null);
  const [shortRestModalOpen, setShortRestModalOpen] = useState(false);
  const [shortRestDiceCount, setShortRestDiceCount] = useState(1);
  const [xpModalOpen, setXpModalOpen] = useState(false);
  const [conditionsModalOpen, setConditionsModalOpen] = useState(false);
  const [xpAddInput, setXpAddInput] = useState('100');
  const [levelUpAnimKey, setLevelUpAnimKey] = useState(0);
  const levelUpTimerRef = useRef(null);
  const [classesCatalog, setClassesCatalog] = useState([]);
  const [racesCatalog, setRacesCatalog] = useState([]);
  const [backgroundsCatalog, setBackgroundsCatalog] = useState([]);
  const [classDropdownOpen, setClassDropdownOpen] = useState(false);
  const [customClassMode, setCustomClassMode] = useState(false);
  const [classMenuStyle, setClassMenuStyle] = useState(null);
  const classDropdownRef = useRef(null);
  const classMenuRef = useRef(null);
  const [levelUpWizardOpen, setLevelUpWizardOpen] = useState(false);
  const [levelUpWizardTargetXp, setLevelUpWizardTargetXp] = useState(null);
  const [expandedClassFeatureIds, setExpandedClassFeatureIds] = useState({});

  useEffect(() => {
    let mounted = true;
    loadClassesCatalog().then((list) => {
      if (mounted) setClassesCatalog(list);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const racesLoader =
      language === 'uk'
        ? import('../data/compendium/races.uk.json')
        : language === 'en'
          ? import('../data/compendium/races.en.json')
          : import('../data/compendium/races.json');
    racesLoader
      .then((mod) => {
        if (mounted && Array.isArray(mod?.default)) setRacesCatalog(mod.default);
      })
      .catch(() => {});
    const loader =
      language === 'uk'
        ? import('../data/compendium/backgrounds.uk.json')
        : language === 'en'
          ? import('../data/compendium/backgrounds.en.json')
          : import('../data/compendium/backgrounds.json');
    loader
      .then((mod) => {
        if (mounted && Array.isArray(mod?.default)) setBackgroundsCatalog(mod.default);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [language]);

  const triggerLevelUpAnimation = () => {
    if (levelUpTimerRef.current) clearTimeout(levelUpTimerRef.current);
    setLevelUpAnimKey((prev) => prev + 1);
    levelUpTimerRef.current = setTimeout(() => {
      setLevelUpAnimKey(0);
      levelUpTimerRef.current = null;
    }, 1050);
  };

  useEffect(() => {
    return () => {
      if (levelUpTimerRef.current) clearTimeout(levelUpTimerRef.current);
      if (heroWheelCommitRef.current) clearTimeout(heroWheelCommitRef.current);
    };
  }, []);

  useEffect(() => {
    if (!showAddResource && !xpModalOpen && !pendingImportChar) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setShowAddResource(false);
        setXpModalOpen(false);
        if (!importingChar) setPendingImportChar(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAddResource, xpModalOpen, pendingImportChar, importingChar]);

  useEffect(() => {
    const handleOutsideDropdowns = (e) => {
      if (spellAbilityRef.current && !spellAbilityRef.current.contains(e.target)) {
        setSpellAbilityOpen(false);
      }
      const inClassTrigger = classDropdownRef.current?.contains(e.target);
      const inClassMenu = classMenuRef.current?.contains(e.target);
      if (!inClassTrigger && !inClassMenu) {
        setClassDropdownOpen(false);
        setCustomClassMode(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideDropdowns);
    document.addEventListener('touchstart', handleOutsideDropdowns);
    return () => {
      document.removeEventListener('mousedown', handleOutsideDropdowns);
      document.removeEventListener('touchstart', handleOutsideDropdowns);
    };
  }, []);

  useEffect(() => {
    if (!classDropdownOpen) return undefined;
    const updatePos = () => {
      const el = classDropdownRef.current;
      if (!el || typeof window === 'undefined') return;
      const rect = el.getBoundingClientRect();
      const gap = 6;
      const margin = 10;
      const width = Math.min(272, Math.max(rect.width, 220), window.innerWidth - margin * 2);
      const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
      const spaceAbove = rect.top - gap - margin;
      const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
      const left = Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin));
      setClassMenuStyle({
        position: 'fixed',
        left: `${left}px`,
        width: `${width}px`,
        maxHeight: `${Math.max(140, Math.min(310, openUpward ? spaceAbove : spaceBelow))}px`,
        zIndex: 10050,
        ...(openUpward
          ? { bottom: `${Math.max(margin, window.innerHeight - rect.top + gap)}px` }
          : { top: `${Math.max(margin, rect.bottom + gap)}px` })
      });
    };
    updatePos();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setClassDropdownOpen(false);
        setCustomClassMode(false);
      }
    };
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [classDropdownOpen]);

  useEffect(() => {
    if (!isDraggingHeroImage) return;
    const handleMove = (e) => {
      const dragInfo = heroImageDragRef.current;
      if (!dragInfo) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const basePx = dragInfo.sizePx || 112;
      const dxPct = Math.round(((clientX - dragInfo.startX) / basePx) * 100);
      const dyPct = Math.round(((clientY - dragInfo.startY) / basePx) * 100);
      const nextX = Math.max(-80, Math.min(80, dragInfo.origX + dxPct));
      const nextY = Math.max(-80, Math.min(80, dragInfo.origY + dyPct));
      const nextDraft = { ...(heroImageDraftRef.current || {}), x: nextX, y: nextY };
      heroImageDraftRef.current = nextDraft;
      setHeroImageDraft(nextDraft);
    };
    const handleUp = () => {
      const committed = heroImageDraftRef.current;
      heroImageDragRef.current = null;
      setIsDraggingHeroImage(false);
      if (committed && (typeof committed.x === 'number' || typeof committed.y === 'number')) {
        const patch = {};
        if (typeof committed.x === 'number') patch.tokenImageX = committed.x;
        if (typeof committed.y === 'number') patch.tokenImageY = committed.y;
        const remaining =
          typeof committed.scale === 'number' ? { scale: committed.scale } : null;
        heroImageDraftRef.current = remaining;
        setHeroImageDraft(remaining);
        onUpdateCharRef.current?.(patch);
      }
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchmove', handleMove, { passive: true });
    window.addEventListener('touchend', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, [isDraggingHeroImage]);

  const hasHeroAvatar = Boolean(activeChar?.avatar);
  useEffect(() => {
    const el = heroPreviewRef.current;
    if (!el || !tokenSettingsOpen || !hasHeroAvatar) return;
    const handleNativeWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const step = e.deltaY < 0 ? 0.08 : -0.08;
      const baseScale =
        heroImageDraftRef.current?.scale ?? activeCharRef.current?.tokenImageScale ?? 1;
      const nextScale = Math.max(0.5, Math.min(4, Number((baseScale + step).toFixed(2))));
      const nextDraft = { ...(heroImageDraftRef.current || {}), scale: nextScale };
      heroImageDraftRef.current = nextDraft;
      setHeroImageDraft(nextDraft);

      if (heroWheelCommitRef.current) clearTimeout(heroWheelCommitRef.current);
      heroWheelCommitRef.current = setTimeout(() => {
        const latestScale = heroImageDraftRef.current?.scale;
        if (typeof latestScale === 'number') {
          const remaining = heroImageDraftRef.current
            ? { ...heroImageDraftRef.current }
            : null;
          if (remaining) delete remaining.scale;
          const clean =
            remaining && Object.keys(remaining).length > 0 ? remaining : null;
          heroImageDraftRef.current = clean;
          setHeroImageDraft(clean);
          onUpdateCharRef.current?.({ tokenImageScale: latestScale });
        }
      }, 180);
    };
    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleNativeWheel);
    };
  }, [tokenSettingsOpen, hasHeroAvatar]);

  useEffect(() => {
    if (!isDraggingPortrait) return;
    const handleMove = (e) => {
      const dragInfo = portraitDragRef.current;
      if (!dragInfo) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const basePx = dragInfo.sizePx || 112;
      const dxPct = Math.round(((clientX - dragInfo.startX) / basePx) * 100);
      const dyPct = Math.round(((clientY - dragInfo.startY) / basePx) * 100);
      const nextX = Math.max(-80, Math.min(80, dragInfo.origX + dxPct));
      const nextY = Math.max(-80, Math.min(80, dragInfo.origY + dyPct));
      const nextDraft = { ...(portraitDraftRef.current || {}), x: nextX, y: nextY };
      portraitDraftRef.current = nextDraft;
      setPortraitDraft(nextDraft);
    };
    const handleUp = () => {
      const committed = portraitDraftRef.current;
      portraitDragRef.current = null;
      setIsDraggingPortrait(false);
      if (committed && (typeof committed.x === 'number' || typeof committed.y === 'number')) {
        const patch = {};
        if (typeof committed.x === 'number') patch.portraitImageX = committed.x;
        if (typeof committed.y === 'number') patch.portraitImageY = committed.y;
        const remaining =
          typeof committed.scale === 'number' ? { scale: committed.scale } : null;
        portraitDraftRef.current = remaining;
        setPortraitDraft(remaining);
        onUpdateCharRef.current?.(patch);
      }
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchmove', handleMove, { passive: true });
    window.addEventListener('touchend', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, [isDraggingPortrait]);

  useEffect(() => {
    const el = portraitPreviewRef.current;
    if (!el || !tokenSettingsOpen || !hasHeroAvatar) return;
    const handleNativeWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      setImageEditTarget('portrait');
      const step = e.deltaY < 0 ? 0.08 : -0.08;
      const baseScale =
        portraitDraftRef.current?.scale ?? activeCharRef.current?.portraitImageScale ?? 1;
      const nextScale = Math.max(0.5, Math.min(4, Number((baseScale + step).toFixed(2))));
      const nextDraft = { ...(portraitDraftRef.current || {}), scale: nextScale };
      portraitDraftRef.current = nextDraft;
      setPortraitDraft(nextDraft);

      if (portraitWheelCommitRef.current) clearTimeout(portraitWheelCommitRef.current);
      portraitWheelCommitRef.current = setTimeout(() => {
        const latestScale = portraitDraftRef.current?.scale;
        if (typeof latestScale === 'number') {
          const remaining = portraitDraftRef.current
            ? { ...portraitDraftRef.current }
            : null;
          if (remaining) delete remaining.scale;
          const clean =
            remaining && Object.keys(remaining).length > 0 ? remaining : null;
          portraitDraftRef.current = clean;
          setPortraitDraft(clean);
          onUpdateCharRef.current?.({ portraitImageScale: latestScale });
        }
      }, 180);
    };
    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleNativeWheel);
      if (portraitWheelCommitRef.current) clearTimeout(portraitWheelCommitRef.current);
    };
  }, [tokenSettingsOpen, hasHeroAvatar]);

  useEffect(() => {
    if (!isDraggingHeaderBg) return;
    const handleMove = (e) => {
      const dragInfo = headerBgDragRef.current;
      if (!dragInfo) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const baseW = dragInfo.widthPx || 360;
      const baseH = dragInfo.heightPx || 112;
      const dxPct = Math.round(((clientX - dragInfo.startX) / baseW) * 100);
      const dyPct = Math.round(((clientY - dragInfo.startY) / baseH) * 100);
      const nextX = Math.max(-60, Math.min(60, dragInfo.origX + dxPct));
      const nextY = Math.max(-60, Math.min(60, dragInfo.origY + dyPct));
      const nextDraft = { ...(headerBgDraftRef.current || {}), x: nextX, y: nextY };
      headerBgDraftRef.current = nextDraft;
      setHeaderBgDraft(nextDraft);
    };
    const handleUp = () => {
      const committed = headerBgDraftRef.current;
      headerBgDragRef.current = null;
      setIsDraggingHeaderBg(false);
      if (committed && (typeof committed.x === 'number' || typeof committed.y === 'number')) {
        const patch = {};
        if (typeof committed.x === 'number') patch.headerBgX = committed.x;
        if (typeof committed.y === 'number') patch.headerBgY = committed.y;
        const remaining =
          typeof committed.scale === 'number' ? { scale: committed.scale } : null;
        headerBgDraftRef.current = remaining;
        setHeaderBgDraft(remaining);
        onUpdateCharRef.current?.(patch);
      }
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchmove', handleMove, { passive: true });
    window.addEventListener('touchend', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, [isDraggingHeaderBg]);

  useEffect(() => {
    const el = headerBgPreviewRef.current;
    if (!el || !tokenSettingsOpen) return;
    const handleNativeWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const step = e.deltaY < 0 ? 0.08 : -0.08;
      const baseScale =
        headerBgDraftRef.current?.scale ?? activeCharRef.current?.headerBgScale ?? 1;
      const nextScale = Math.max(0.2, Math.min(1.8, Number((baseScale + step).toFixed(2))));
      const nextDraft = { ...(headerBgDraftRef.current || {}), scale: nextScale };
      headerBgDraftRef.current = nextDraft;
      setHeaderBgDraft(nextDraft);

      if (headerBgWheelCommitRef.current) clearTimeout(headerBgWheelCommitRef.current);
      headerBgWheelCommitRef.current = setTimeout(() => {
        const latestScale = headerBgDraftRef.current?.scale;
        if (typeof latestScale === 'number') {
          const remaining = headerBgDraftRef.current
            ? { ...headerBgDraftRef.current }
            : null;
          if (remaining) delete remaining.scale;
          const clean =
            remaining && Object.keys(remaining).length > 0 ? remaining : null;
          headerBgDraftRef.current = clean;
          setHeaderBgDraft(clean);
          onUpdateCharRef.current?.({ headerBgScale: latestScale });
        }
      }, 180);
    };
    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleNativeWheel);
      if (headerBgWheelCommitRef.current) clearTimeout(headerBgWheelCommitRef.current);
    };
  }, [tokenSettingsOpen]);

  useEffect(() => {
    if (sheetSubTab !== 'main') return undefined;
    let rafId = 0;
    let lastHeight = '';
    const syncFeaturesHeight = () => {
      rafId = 0;
      const leftCol = mainLeftColRef.current;
      const featuresPanel = featuresPanelRef.current;
      if (!leftCol || !featuresPanel) return;
      if (typeof window === 'undefined' || window.innerWidth < 1024) {
        if (lastHeight !== '') {
          lastHeight = '';
          featuresPanel.style.removeProperty('--ud-features-h');
        }
        return;
      }
      const leftBottom = leftCol.getBoundingClientRect().bottom;
      const featuresTop = featuresPanel.getBoundingClientRect().top;
      const nextHeight = `${Math.max(220, Math.round(leftBottom - featuresTop))}px`;
      if (nextHeight !== lastHeight) {
        lastHeight = nextHeight;
        featuresPanel.style.setProperty('--ud-features-h', nextHeight);
      }
    };
    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncFeaturesHeight);
    };

    syncFeaturesHeight();
    schedule();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    if (ro) {
      if (mainLeftColRef.current) ro.observe(mainLeftColRef.current);
      if (mainRightTopRef.current) ro.observe(mainRightTopRef.current);
    }
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [sheetSubTab, activeChar?.id]);

  const [newSpell, setNewSpell] = useState({
    name: '',
    level: 1,
    school: 'Воплощение',
    castingTime: '1 действие',
    range: '60 фт.',
    components: 'В, С',
    duration: 'Мгновенная',
    concentration: false,
    ritual: false,
    isAttack: false,
    damageDice: '',
    damageType: '',
    description: ''
  });
  const [editingSpellId, setEditingSpellId] = useState(null);
  const [showAllSpellSlots, setShowAllSpellSlots] = useState(false);
  const [expandedSpellIds, setExpandedSpellIds] = useState({});
  const [expandedFeatIds, setExpandedFeatIds] = useState({});
  const [spellViewMode, setSpellViewMode] = useState(() => {
    try {
      const saved = localStorage.getItem('ultima_draconis_spell_view_mode');
      return ['detailed', 'list', 'tile'].includes(saved) ? saved : 'detailed';
    } catch {
      return 'detailed';
    }
  });
  const spellFormRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem('ultima_draconis_spell_view_mode', spellViewMode);
    } catch {
      // ignore storage errors
    }
  }, [spellViewMode]);

  const allSubclasses = (() => {
    const primary = String(activeChar?.subclassName || '').trim();
    const extras = Array.isArray(activeChar?.extraSubclasses)
      ? activeChar.extraSubclasses.map((s) => String(s || '').trim()).filter(Boolean)
      : [];
    const out = [];
    const seen = new Set();
    for (const s of [primary, ...extras]) {
      if (s && !seen.has(s.toLowerCase())) {
        seen.add(s.toLowerCase());
        out.push(s);
      }
    }
    return out;
  })();

  if (!activeChar) {
    return (
      <div className="p-12 text-center font-serif text-slate-400 text-sm">
        Загрузка листа персонажа...
      </div>
    );
  }

  const isSpecial = Boolean(activeChar.isSpecial);
  const profOverrideNum =
    activeChar.profBonusOverride !== undefined &&
    activeChar.profBonusOverride !== null &&
    activeChar.profBonusOverride !== ''
      ? Number(activeChar.profBonusOverride)
      : NaN;
  const profBonus =
    isSpecial && Number.isFinite(profOverrideNum)
      ? profOverrideNum
      : getProficiencyBonus(activeChar.level);
  const toggleSpecialSubclass = (subName) => {
    const trimmed = String(subName || '').trim();
    if (!trimmed) return;
    const exists = allSubclasses.some((s) => s.toLowerCase() === trimmed.toLowerCase());
    const nextAll = exists
      ? allSubclasses.filter((s) => s.toLowerCase() !== trimmed.toLowerCase())
      : [...allSubclasses, trimmed];
    onUpdateChar({
      subclassName: nextAll[0] || '',
      extraSubclasses: nextAll.slice(1)
    });
  };
  const perceptionProfLevel = activeChar.skillProfs?.perception
    ? Number(activeChar.skillProfs.perception)
    : 0;
  const passivePerception =
    10 + getModifier(activeChar.stats?.wis) + perceptionProfLevel * profBonus;

  const insightProfLevel = activeChar.skillProfs?.insight
    ? Number(activeChar.skillProfs.insight)
    : 0;
  const passiveInsight =
    10 + getModifier(activeChar.stats?.wis) + insightProfLevel * profBonus;

  const investigationProfLevel = activeChar.skillProfs?.investigation
    ? Number(activeChar.skillProfs.investigation)
    : 0;
  const passiveInvestigation =
    10 + getModifier(activeChar.stats?.int) + investigationProfLevel * profBonus;

  const strScore = Number(activeChar.stats?.str) || 10;
  const strMod = getModifier(strScore);
  const longJumpRunning = Math.max(0, strScore);
  const longJumpStanding = Math.floor(longJumpRunning / 2);
  const highJumpRunning = Math.max(0, 3 + strMod);
  const highJumpStanding = Math.floor(highJumpRunning / 2);

  const spellAbilityKey = activeChar.spellcastingAbility || 'none';
  const spellAbilityMod =
    spellAbilityKey !== 'none' ? getModifier(activeChar.stats?.[spellAbilityKey]) : 0;
  const spellSaveDC = 8 + profBonus + spellAbilityMod;
  const spellAttackBonus = profBonus + spellAbilityMod;
  const currentSlots = activeChar.spellSlots || DEFAULT_SPELL_SLOTS;
  const spellsList = activeChar.spells || [];
  const classResourcesList = (Array.isArray(activeChar.classResources)
    ? activeChar.classResources
    : []
  ).filter(
    (r) =>
      !String(r?.name || '')
        .trim()
        .toLowerCase()
        .replace(/ё/g, 'е')
        .includes('единицы чародейства')
  );
  const exhaustionLevel = Math.max(0, Math.min(6, Number(activeChar.exhaustion) || 0));
  const baseMaxHp = Math.max(1, Number(activeChar.hpMax) || 1);
  const effectiveMaxHp = exhaustionLevel >= 4 ? Math.max(1, Math.floor(baseMaxHp / 2)) : baseMaxHp;
  const charLevel = isSpecial
    ? Math.max(1, Number(activeChar.level) || 1)
    : Math.max(1, Math.min(20, Number(activeChar.level) || 1));
  const hitDiceMatch = String(activeChar.hitDice || '1к8').trim().match(/(\d+)?\s*[dдк]\s*(\d+)/i);
  const hitDieSides = hitDiceMatch ? Math.max(4, Math.min(20, parseInt(hitDiceMatch[2], 10))) : 8;
  const hitDiceRemaining = Math.max(
    0,
    Math.min(charLevel, activeChar.hitDiceCurrent ?? charLevel)
  );
  const conMod = getModifier(activeChar.stats?.con);
  const isSorcerer = isSorcererClass(activeChar.className);
  const sorcererLevel = getSorcererLevel(activeChar.className, charLevel);
  const sorceryPointsMax = getMaxSorceryPoints(activeChar.className, charLevel);
  const sorceryPointsUsed = Math.max(
    0,
    Math.min(sorceryPointsMax, Number(activeChar.sorceryPointsUsed) || 0)
  );
  const sorceryPointsRemaining = Math.max(0, sorceryPointsMax - sorceryPointsUsed);
  const xpInfo = getXpProgressInfo(charLevel, activeChar.xp);

  const applyCharacterLevelChange = (nextRawLevel, customXpOverride = null) => {
    const nextLevel = isSpecial
      ? Math.max(1, Math.min(99, Number(nextRawLevel) || 1))
      : Math.max(1, Math.min(20, Number(nextRawLevel) || 1));
    const delta = nextLevel - charLevel;
    const nextHitDiceCurrent = Math.max(
      0,
      Math.min(nextLevel, hitDiceRemaining + Math.max(0, delta))
    );
    const patch = {
      level: nextLevel,
      hitDiceCurrent: nextHitDiceCurrent,
      hitDice: `${nextLevel}к${hitDieSides}`
    };
    if (typeof customXpOverride === 'number') {
      patch.xp = Math.max(0, Math.floor(customXpOverride));
    }
    onUpdateChar(patch);
  };

  const handleAddXp = (rawDelta) => {
    const delta = Math.floor(Number(rawDelta) || 0);
    if (!delta) return;
    const nextXp = Math.max(0, xpInfo.xp + delta);
    const xpLevel = getLevelFromXp(nextXp);
    if (delta > 0 && xpLevel > charLevel) {
      if (levelUpMode !== 'manual') {
        onUpdateChar({ xp: nextXp });
        setXpModalOpen(false);
        setLevelUpWizardTargetXp(nextXp);
        setLevelUpWizardOpen(true);
        showToast(
          t('xp.toastLevelUpAvailable', '+{delta} опыта! Доступно повышение уровня.').replace(
            '{delta}',
            String(delta)
          )
        );
      } else {
        applyCharacterLevelChange(xpLevel, nextXp);
        triggerLevelUpAnimation();
        showToast(
          t('xp.toastXpAndLevelUp', '+{delta} опыта! Уровень повышен до {level}!')
            .replace('{delta}', String(delta))
            .replace('{level}', String(xpLevel))
        );
      }
    } else {
      onUpdateChar({ xp: nextXp });
      showToast(
        delta > 0
          ? t('xp.toastXpAdded', 'Добавлено +{delta} опыта').replace('{delta}', String(delta))
          : t('xp.toastXpSubtracted', 'Опыт уменьшен на {delta}').replace(
              '{delta}',
              String(Math.abs(delta))
            )
      );
    }
  };

  const handleStepLevel = (delta) => {
    const nextLevel = isSpecial
      ? Math.max(1, Math.min(99, charLevel + delta))
      : Math.max(1, Math.min(20, charLevel + delta));
    if (nextLevel === charLevel) return;
    const targetFloor = DND_XP_THRESHOLDS[nextLevel - 1] ?? 0;
    const nextXp = delta > 0 ? Math.max(xpInfo.xp, targetFloor) : Math.min(xpInfo.xp, targetFloor);
    applyCharacterLevelChange(nextLevel, nextXp);
    if (delta > 0) {
      triggerLevelUpAnimation();
    }
    showToast(
      delta > 0
        ? t('xp.toastLevelUp', 'Уровень повышен до {level}!').replace('{level}', String(nextLevel))
        : t('xp.toastLevelDown', 'Уровень снижен до {level}').replace('{level}', String(nextLevel))
    );
  };

  const creatureSize = activeChar.size || 'Средний';
  const sizeCarryMult =
    creatureSize === 'Крошечный'
      ? 0.5
      : creatureSize === 'Большой'
      ? 2
      : creatureSize === 'Огромный'
      ? 4
      : 1;
  const carryCapacity = Math.floor(strScore * 15 * sizeCarryMult);
  const pushDragLift = carryCapacity * 2;
  const dailyFoodWater =
    creatureSize === 'Крошечный'
      ? { food: '1/4 фунта', water: '1/4 галлона' }
      : creatureSize === 'Большой'
      ? { food: '4 фунта', water: '4 галлона' }
      : creatureSize === 'Огромный'
      ? { food: '16 фунтов', water: '16 галлонов' }
      : { food: '1 фунт', water: '1 галлон' };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { url, storedIn } = await uploadMediaImage(file, {
        folder: 'avatar',
        ownerId: activeChar?.id || '',
        maxDim: 512,
        quality: 0.84,
        maxMb: 5
      });
      heroImageDraftRef.current = null;
      setHeroImageDraft(null);
      portraitDraftRef.current = null;
      setPortraitDraft(null);
      await onUpdateChar({
        avatar: url,
        tokenImageScale: 1,
        tokenImageX: 0,
        tokenImageY: 0,
        tokenImageFit: 'contain',
        portraitImageScale: 1,
        portraitImageX: 0,
        portraitImageY: 0,
        portraitImageFit: 'contain'
      });
      showToast(
        storedIn === 'storage'
          ? 'Изображение загружено в облачное хранилище!'
          : 'Изображение сжато и загружено без обрезки!'
      );
    } catch (err) {
      showToast(err?.message || 'Не удалось загрузить изображение.');
    }
    e.target.value = '';
  };

  const handleCustomFrameUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { url } = await uploadMediaImage(file, {
        folder: 'frame',
        ownerId: activeChar?.id || '',
        maxDim: 256,
        quality: 0.9,
        preserveAlpha: true,
        maxMb: 3
      });
      await onUpdateChar({ tokenFrame: 'custom', tokenCustomFrame: url });
      showToast(t('tokenSettings.customFrameUploadedToast', 'Своя рамка PNG загружена!'));
    } catch (err) {
      showToast(err?.message || t('tokenSettings.customFrameUploadError', 'Не удалось загрузить рамку.'));
    }
    e.target.value = '';
  };

  const handleHeaderBgUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { url, storedIn } = await uploadMediaImage(file, {
        folder: 'banner',
        ownerId: activeChar?.id || '',
        maxDim: 1200,
        quality: 0.8,
        maxMb: 8
      });
      headerBgDraftRef.current = null;
      setHeaderBgDraft(null);
      await onUpdateChar({
        headerBgImage: url,
        headerBgScale: 1,
        headerBgX: 0,
        headerBgY: 0
      });
      showToast(
        storedIn === 'storage'
          ? t('tokenSettings.headerBgUploadedCloudToast', 'Задний фон шапки загружен в облачное хранилище!')
          : t('tokenSettings.headerBgUploadedLocalToast', 'Задний фон шапки сжат и обновлён!')
      );
    } catch (err) {
      showToast(err?.message || t('tokenSettings.headerBgUploadError', 'Не удалось загрузить задний фон.'));
    }
    e.target.value = '';
  };

  const sanitizeImportedCharacter = (raw) => {
    const candidate =
      raw && typeof raw === 'object' && !Array.isArray(raw) && raw.character && typeof raw.character === 'object'
        ? raw.character
        : raw;

    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      return null;
    }

    const recognizableKeys = [
      'name',
      'race',
      'className',
      'stats',
      'hpMax',
      'attacks',
      'spells',
      'equipment',
      'features'
    ];
    const hasCharacterShape = recognizableKeys.some((key) =>
      Object.prototype.hasOwnProperty.call(candidate, key)
    );
    if (!hasCharacterShape) {
      return null;
    }

    const clean = { ...DEFAULT_CHARACTER, ...candidate };
    delete clean.id;
    delete clean.createdAt;

    clean.stats = {
      ...DEFAULT_CHARACTER.stats,
      ...(candidate.stats && typeof candidate.stats === 'object' ? candidate.stats : {})
    };
    clean.saveProfs = {
      ...DEFAULT_CHARACTER.saveProfs,
      ...(candidate.saveProfs && typeof candidate.saveProfs === 'object' ? candidate.saveProfs : {})
    };
    clean.skillProfs = {
      ...DEFAULT_CHARACTER.skillProfs,
      ...(candidate.skillProfs && typeof candidate.skillProfs === 'object' ? candidate.skillProfs : {})
    };
    clean.deathSaves = {
      ...DEFAULT_CHARACTER.deathSaves,
      ...(candidate.deathSaves && typeof candidate.deathSaves === 'object' ? candidate.deathSaves : {})
    };
    clean.spellSlots = {
      ...DEFAULT_SPELL_SLOTS,
      ...(candidate.spellSlots && typeof candidate.spellSlots === 'object' ? candidate.spellSlots : {})
    };
    clean.currency = {
      ...DEFAULT_CHARACTER.currency,
      ...(candidate.currency && typeof candidate.currency === 'object' ? candidate.currency : {})
    };
    clean.appearance = {
      ...DEFAULT_CHARACTER.appearance,
      ...(candidate.appearance && typeof candidate.appearance === 'object' ? candidate.appearance : {})
    };

    clean.attacks = Array.isArray(candidate.attacks) ? candidate.attacks : [];
    clean.combatModifiers = {
      ...(DEFAULT_CHARACTER.combatModifiers || {}),
      ...(candidate.combatModifiers && typeof candidate.combatModifiers === 'object'
        ? candidate.combatModifiers
        : {})
    };
    clean.classResources = Array.isArray(candidate.classResources) ? candidate.classResources : [];
    clean.classFeatureList = Array.isArray(candidate.classFeatureList) ? candidate.classFeatureList : [];
    clean.spells = Array.isArray(candidate.spells) ? candidate.spells : [];

    return clean;
  };

  const handleExportCharacterJson = () => {
    try {
      const cleanChar = { ...activeChar };
      delete cleanChar.id;
      delete cleanChar.createdAt;

      const payload = {
        format: 'ultima-draconis-character',
        version: 1,
        exportedAt: new Date().toISOString(),
        character: cleanChar
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8'
      });
      const url = URL.createObjectURL(blob);
      const safeName = (activeChar.name || 'hero')
        .trim()
        .replace(/[\\/:*?"<>|]+/g, '_')
        .replace(/\s+/g, '_');
      const link = document.createElement('a');
      link.href = url;
      link.download = `${safeName || 'hero'}_lvl${charLevel}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Копия героя «${activeChar.name || 'Безымянный'}» сохранена в JSON!`);
    } catch {
      showToast('Не удалось экспортировать персонажа.');
    }
  };

  const handleImportJsonFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const sanitized = sanitizeImportedCharacter(parsed);
      if (!sanitized) {
        showToast('Файл не похож на лист персонажа JSON.');
        return;
      }
      setPendingImportChar(sanitized);
    } catch {
      showToast('Не удалось прочитать JSON-файл персонажа.');
    }
  };

  const handleConfirmImportAsNew = async () => {
    if (!pendingImportChar || !onImportChar) return;
    setImportingChar(true);
    try {
      const ok = await onImportChar(pendingImportChar);
      if (ok) {
        setPendingImportChar(null);
      }
    } finally {
      setImportingChar(false);
    }
  };

  const handleConfirmImportReplace = async () => {
    if (!pendingImportChar) return;
    setImportingChar(true);
    try {
      await onUpdateChar(pendingImportChar);
      showToast(`Лист «${pendingImportChar.name || 'Герой'}» загружен!`);
      setPendingImportChar(null);
    } finally {
      setImportingChar(false);
    }
  };

  const handleStatChange = (key, rawVal) => {
    const nextStats = { ...(activeChar.stats || {}) };
    if (rawVal === '') {
      nextStats[key] = '';
    } else {
      const cap = isSpecial ? 99 : 30;
      nextStats[key] = Math.max(1, Math.min(cap, parseInt(rawVal, 10)));
    }
    onUpdateChar({ stats: nextStats });
  };

  const toggleSaveProf = (key) => {
    const next = { ...(activeChar.saveProfs || {}), [key]: !activeChar.saveProfs?.[key] };
    onUpdateChar({ saveProfs: next });
  };

  const cycleSkillProf = (key) => {
    const cur = activeChar.skillProfs?.[key] ? Number(activeChar.skillProfs[key]) : 0;
    const nextVal = (cur + 1) % 3;
    onUpdateChar({ skillProfs: { ...(activeChar.skillProfs || {}), [key]: nextVal } });
  };

  const openCreateResourceModal = () => {
    setNewResource({ id: null, name: '', max: 2, resetOn: 'short' });
    setShowAddResource(true);
  };

  const openEditResourceModal = (res) => {
    setNewResource({
      id: res.id,
      name: res.name || '',
      max: Math.max(1, Number(res.max) || 1),
      resetOn: res.resetOn || 'short'
    });
    setShowAddResource(true);
  };

  const handleAddResource = (e) => {
    e.preventDefault();
    const trimmedName = newResource.name.trim();
    if (!trimmedName) return;
    const levelCap = isSpecial ? 99 : getClassResourceLevelCap(trimmedName, charLevel, activeChar);
    const maxVal = Math.max(1, Math.min(levelCap, Number(newResource.max) || 1));

    if (newResource.id) {
      const updated = classResourcesList.map((r) => {
        if (r.id !== newResource.id) return r;
        const prevMax = Math.max(1, Number(r.max) || 1);
        const parsedCur = Number(r.current);
        const prevCur = Math.max(0, Number.isFinite(parsedCur) ? parsedCur : prevMax);
        const nextCur =
          maxVal > prevMax && prevCur === prevMax
            ? maxVal
            : Math.min(maxVal, prevCur);
        return {
          ...r,
          name: trimmedName,
          max: maxVal,
          current: nextCur,
          resetOn: newResource.resetOn || 'short'
        };
      });
      onUpdateChar({ classResources: updated });
      showToast(`Ресурс «${trimmedName}» обновлён!`);
    } else {
      const created = {
        id: createUniqueId('res'),
        name: trimmedName,
        current: maxVal,
        max: maxVal,
        resetOn: newResource.resetOn || 'short'
      };
      onUpdateChar({ classResources: [...classResourcesList, created] });
      showToast(`Ресурс «${created.name}» добавлен!`);
    }

    setNewResource({ id: null, name: '', max: 2, resetOn: 'short' });
    setShowAddResource(false);
  };

  const handleUpdateResource = (resId, patch) => {
    const updated = classResourcesList.map((r) => {
      if (r.id !== resId) return r;
      const next = { ...r, ...patch };
      const maxNum = Math.max(1, Number(next.max) || 1);
      const parsedNextCur = Number(next.current);
      next.max = maxNum;
      next.current = Math.max(0, Math.min(maxNum, Number.isFinite(parsedNextCur) ? parsedNextCur : 0));
      return next;
    });
    onUpdateChar({ classResources: updated });
  };

  const handleRemoveResource = (resId) => {
    onUpdateChar({
      classResources: classResourcesList.filter((r) => r.id !== resId)
    });
  };

  const handleLongRest = () => {
    const resetSlots = {};
    let clearedBonusSlots = 0;
    Object.keys(currentSlots).forEach((lvl) => {
      const s = currentSlots[lvl] || { max: 0, used: 0 };
      const curMax = Number(s.max) || 0;
      const curBonus = Math.max(0, Number(s.bonus) || 0);
      if (curBonus > 0) clearedBonusSlots += curBonus;
      const baseMax = Math.max(0, curMax - curBonus);
      resetSlots[lvl] = { ...s, max: baseMax, used: 0, bonus: 0 };
    });
    const restoredResources = classResourcesList.map((r) =>
      r.resetOn === 'short' || r.resetOn === 'long'
        ? { ...r, current: Math.max(1, Number(r.max) || 1) }
        : r
    );
    const restoredCount = classResourcesList.filter(
      (r) => (r.resetOn === 'short' || r.resetOn === 'long') && r.current < r.max
    ).length;

    const nextExhaustion = exhaustionLevel > 0 ? exhaustionLevel - 1 : 0;
    const restoredMaxHp = nextExhaustion >= 4 ? Math.max(1, Math.floor(baseMaxHp / 2)) : baseMaxHp;

    onUpdateChar({
      hpCurrent: restoredMaxHp,
      hitDiceCurrent: charLevel,
      spellSlots: resetSlots,
      classResources: restoredResources,
      ...(isSorcerer ? { sorceryPointsUsed: 0 } : {}),
      ...(exhaustionLevel > 0 ? { exhaustion: nextExhaustion } : {})
    });
    const exhSuffix = exhaustionLevel > 0 ? ' Снят 1 ур. истощения.' : '';
    const bonusSuffix =
      clearedBonusSlots > 0 ? ' Доп. ячейки чародейства сброшены к базовому числу.' : '';
    const spSuffix = isSorcerer && sorceryPointsMax > 0 ? ', единицы чародейства' : '';
    showToast(
      restoredCount > 0
        ? `Долгий отдых завершён: хиты, кости хитов, ячейки${spSuffix} и ресурсы класса (${restoredCount}) восстановлены!${bonusSuffix}${exhSuffix}`
        : `Долгий отдых завершён: хиты, кости хитов${spSuffix} и ячейки заклинаний восстановлены!${bonusSuffix}${exhSuffix}`
    );
  };

  const openShortRestModal = () => {
    const curHp = Number(activeChar.hpCurrent) || 0;
    const defaultCount = hitDiceRemaining > 0 && curHp < effectiveMaxHp ? 1 : 0;
    setShortRestDiceCount(defaultCount);
    setShortRestModalOpen(true);
  };

  const handleConfirmShortRest = (requestedCount) => {
    const diceCount = Math.max(0, Math.min(hitDiceRemaining, Number(requestedCount) || 0));
    const rolls = [];
    let totalHealed = 0;

    for (let i = 0; i < diceCount; i += 1) {
      const r = rollSingleDie(hitDieSides);
      rolls.push(r);
      totalHealed += Math.max(0, r + conMod);
    }

    const curHp = Number(activeChar.hpCurrent) || 0;
    const nextHp = Math.min(effectiveMaxHp, curHp + totalHealed);
    const actualHealed = Math.max(0, nextHp - curHp);
    const nextHitDice = Math.max(0, hitDiceRemaining - diceCount);

    const restoredShortResources = classResourcesList.map((r) =>
      r.resetOn === 'short' ? { ...r, current: Math.max(1, Number(r.max) || 1) } : r
    );
    const restoredShortNames = classResourcesList
      .filter((r) => r.resetOn === 'short' && r.current < r.max)
      .map((r) => localizeClassResourceName(r.name, t));

    const patch = {
      classResources: restoredShortResources,
      ...(diceCount > 0 ? { hitDiceCurrent: nextHitDice } : {}),
      ...(actualHealed > 0 ? { hpCurrent: nextHp } : {})
    };
    onUpdateChar(patch);

    if (diceCount > 0) {
      const totalConMod = conMod * diceCount;
      const modStr =
        totalConMod > 0 ? `+${totalConMod}` : totalConMod < 0 ? `${totalConMod}` : '';
      const formula = `${diceCount}d${hitDieSides}${modStr}`;
      onRoll(`Короткий отдых (${diceCount}×к${hitDieSides})`, formula, null, {
        formula,
        count: diceCount,
        sides: hitDieSides,
        rolls,
        modifier: totalConMod,
        total: totalHealed
      });
    }

    setShortRestModalOpen(false);

    const resSuffix =
      restoredShortNames.length > 0 ? ` Восстановлено: ${restoredShortNames.join(', ')}.` : '';
    if (diceCount > 0) {
      const diceBreakdown = rolls.map((r) => `${r}${formatMod(conMod)}`).join(' + ');
      showToast(
        `Короткий отдых: потрачено костей ${diceCount}, восстановлено +${actualHealed} ХП (${diceBreakdown}).${resSuffix}`
      );
    } else {
      showToast(`Короткий отдых завершён.${resSuffix || ' Все доступные ресурсы уже полны.'}`);
    }
  };

  const handleSlotMaxChange = (lvl, raw) => {
    const val = raw === '' ? '' : Math.max(0, Math.min(9, parseInt(raw, 10)));
    const curUsed = currentSlots[lvl]?.used || 0;
    onUpdateChar({
      spellSlots: {
        ...currentSlots,
        [lvl]: {
          max: val,
          used: typeof val === 'number' ? Math.min(curUsed, val) : curUsed,
          bonus: 0
        }
      }
    });
  };

  const toggleSlotPip = (lvl, idx) => {
    const slot = currentSlots[lvl] || { max: 0, used: 0 };
    const curMax = Number(slot.max) || 0;
    const curUsed = Number(slot.used) || 0;
    const curBonus = Math.max(0, Math.min(curMax, Number(slot.bonus) || 0));
    const baseMax = Math.max(0, curMax - curBonus);

    // Restoring a spent pip
    if (idx < curUsed) {
      onUpdateChar({
        spellSlots: {
          ...currentSlots,
          [lvl]: { ...slot, used: idx }
        }
      });
      return;
    }

    // Spending a pip when temporary sorcery bonus slots exist: consume bonus first
    if (curBonus > 0) {
      if (idx >= baseMax) {
        const nextMax = Math.max(baseMax, curMax - 1);
        onUpdateChar({
          spellSlots: {
            ...currentSlots,
            [lvl]: {
              ...slot,
              max: nextMax,
              bonus: Math.max(0, curBonus - 1),
              used: Math.min(curUsed, nextMax)
            }
          }
        });
        return;
      }
      const delta = idx + 1 - curUsed;
      const bonusConsumed = Math.min(curBonus, delta);
      const nextBonus = curBonus - bonusConsumed;
      const nextMax = baseMax + nextBonus;
      const nextUsed = Math.min(nextMax, curUsed + (delta - bonusConsumed));
      onUpdateChar({
        spellSlots: {
          ...currentSlots,
          [lvl]: { ...slot, max: nextMax, bonus: nextBonus, used: nextUsed }
        }
      });
      return;
    }

    onUpdateChar({
      spellSlots: {
        ...currentSlots,
        [lvl]: { ...slot, used: idx + 1 }
      }
    });
  };

  const isCustomSpell = (sp) =>
    Boolean(sp) && !sp.catalogId && !String(sp.id || '').startsWith('gr_');

  const resetSpellForm = () => {
    setEditingSpellId(null);
    setNewSpell({
      name: '',
      level: 1,
      school: 'Воплощение',
      castingTime: '1 действие',
      range: '60 фт.',
      components: 'В, С',
      duration: 'Мгновенная',
      concentration: false,
      ritual: false,
      isAttack: false,
      damageDice: '',
      damageType: '',
      description: ''
    });
  };

  const openEditSpell = (sp) => {
    if (!isCustomSpell(sp)) return;
    setEditingSpellId(sp.id);
    setNewSpell({
      name: sp.name || '',
      level: Number(sp.level) || 0,
      school: sp.school || 'Воплощение',
      castingTime: sp.castingTime || '1 действие',
      range: sp.range || '60 фт.',
      components: sp.components || 'В, С',
      duration: sp.duration || 'Мгновенная',
      concentration: Boolean(sp.concentration),
      ritual: Boolean(sp.ritual),
      isAttack: Boolean(sp.isAttack),
      damageDice: sp.damageDice || '',
      damageType: sp.damageType || '',
      description: sp.description || ''
    });
    setShowAddSpell(true);
    setTimeout(() => {
      spellFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleAddSpell = (e) => {
    e.preventDefault();
    if (!newSpell.name.trim()) return;
    if (editingSpellId) {
      const target = spellsList.find((s) => s.id === editingSpellId);
      if (!target || !isCustomSpell(target)) {
        resetSpellForm();
        setShowAddSpell(false);
        return;
      }
      onUpdateChar({
        spells: spellsList.map((s) =>
          s.id === editingSpellId
            ? {
                ...s,
                ...newSpell,
                id: s.id,
                isCustom: true,
                prepared: s.prepared
              }
            : s
        )
      });
      showToast(`Заклинание «${newSpell.name.trim()}» обновлено!`);
      resetSpellForm();
      setShowAddSpell(false);
      return;
    }

    const created = {
      ...newSpell,
      id: 'sp_' + Date.now().toString(),
      isCustom: true,
      prepared: true
    };
    onUpdateChar({ spells: [...spellsList, created] });
    resetSpellForm();
    setShowAddSpell(false);
    showToast(`Заклинание «${created.name}» добавлено!`);
  };


  const toggleSpellPrepared = (id) => {
    onUpdateChar({
      spells: spellsList.map((s) => (s.id === id ? { ...s, prepared: !s.prepared } : s))
    });
  };

  const toggleSpellExpanded = (id) => {
    setExpandedSpellIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const removeSpell = (id) => {
    if (editingSpellId === id) {
      resetSpellForm();
      setShowAddSpell(false);
    }
    onUpdateChar({ spells: spellsList.filter((s) => s.id !== id) });
  };

  const spendSpellSlot = (lvl) => {
    const slot = currentSlots[lvl] || { max: 0, used: 0 };
    const curMax = Number(slot.max) || 0;
    const curUsed = Number(slot.used) || 0;
    const curBonus = Math.max(0, Math.min(curMax, Number(slot.bonus) || 0));
    if (curUsed < curMax) {
      const nextSlot =
        curBonus > 0
          ? {
              ...slot,
              max: Math.max(0, curMax - 1),
              bonus: curBonus - 1,
              used: Math.min(curUsed, Math.max(0, curMax - 1))
            }
          : { ...slot, used: curUsed + 1 };
      onUpdateChar({
        spellSlots: {
          ...currentSlots,
          [lvl]: nextSlot
        }
      });
    } else {
      showToast(`Нет свободных ячеек ${lvl} круга!`);
    }
  };

  const handleSetSorceryPointsUsed = (nextUsed) => {
    const clamped = Math.max(0, Math.min(sorceryPointsMax, Number(nextUsed) || 0));
    onUpdateChar({ sorceryPointsUsed: clamped });
  };

  const handleSpendSorceryPoints = (cost) => {
    const amount = Math.max(0, Number(cost) || 0);
    if (amount <= 0) return;
    if (sorceryPointsRemaining < amount) {
      showToast('Недостаточно единиц чародейства!');
      return;
    }
    onUpdateChar({ sorceryPointsUsed: Math.min(sorceryPointsMax, sorceryPointsUsed + amount) });
  };

  const handleCreateSorcerySlot = (lvl, cost) => {
    if (sorceryPointsRemaining < cost) {
      showToast(`Нужно ${cost} ед. чародейства!`);
      return;
    }
    const slot = currentSlots[lvl] || { max: 0, used: 0 };
    const curUsed = Number(slot.used) || 0;
    const curMax = Number(slot.max) || 0;
    const curBonus = Math.max(0, Math.min(curMax, Number(slot.bonus) || 0));
    if (curUsed === 0 && curMax >= 9) {
      showToast(`Достигнут максимум ячеек ${lvl} круга (9).`);
      return;
    }
    const nextSlot =
      curUsed > 0
        ? { ...slot, used: curUsed - 1, bonus: curBonus }
        : { ...slot, max: Math.min(9, curMax + 1), used: 0, bonus: curBonus + 1 };
    onUpdateChar({
      sorceryPointsUsed: Math.min(sorceryPointsMax, sorceryPointsUsed + cost),
      spellSlots: {
        ...currentSlots,
        [lvl]: nextSlot
      }
    });
    showToast(
      curUsed > 0
        ? `Восстановлена ячейка ${lvl} круга за ${cost} ед. чародейства!`
        : `Создана доп. ячейка ${lvl} круга за ${cost} ед. чародейства (до использования или долгого отдыха).`
    );
  };

  const handleConvertSlotToPoints = (lvl) => {
    const slot = currentSlots[lvl] || { max: 0, used: 0 };
    const curMax = Number(slot.max) || 0;
    const curUsed = Number(slot.used) || 0;
    const curBonus = Math.max(0, Math.min(curMax, Number(slot.bonus) || 0));
    const free = curMax - curUsed;
    if (free <= 0) {
      showToast(`Нет свободных ячеек ${lvl} круга.`);
      return;
    }
    const gained = Math.min(lvl, sorceryPointsUsed);
    const nextSlot =
      curBonus > 0
        ? {
            ...slot,
            max: Math.max(0, curMax - 1),
            bonus: curBonus - 1,
            used: Math.min(curUsed, Math.max(0, curMax - 1))
          }
        : { ...slot, used: curUsed + 1 };
    onUpdateChar({
      spellSlots: {
        ...currentSlots,
        [lvl]: nextSlot
      },
      sorceryPointsUsed: Math.max(0, sorceryPointsUsed - lvl)
    });
    showToast(`Ячейка ${lvl} круга обращена в +${gained} ед. чародейства.`);
  };

  const handleToggleSpellFreeCast = (spellId, nextVal) => {
    const updatedSpells = spellsList.map((s) =>
      s.id === spellId ? { ...s, castFreeByDefault: Boolean(nextVal) } : s
    );
    onUpdateChar({ spells: updatedSpells });
    setCastingSpell((prev) =>
      prev && prev.id === spellId ? { ...prev, castFreeByDefault: Boolean(nextVal) } : prev
    );
  };

  const handleCastSpell = (sp) => {
    setCastingSpell(sp);
  };

  return (
    <div className="space-y-6">
      <HeroSelectorModal
        open={heroSelectorOpen}
        onClose={() => setHeroSelectorOpen(false)}
        characters={characters}
        activeCharId={activeChar.id}
        onSelectChar={onSelectChar}
        onCreateChar={onCreateChar}
        onRequestDeleteChar={setCharToDelete}
      />

      <input
        ref={importFileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportJsonFileChange}
        className="hidden"
      />

      {pendingImportChar &&
        createPortal(
          <div
            onMouseDown={() => {
              if (!importingChar) setPendingImportChar(null);
            }}
            className="fixed inset-0 z-[9998] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onMouseDown={(e) => e.stopPropagation()}
              className="ud-ornate ud-modal-polish w-full max-w-md bg-slate-900 border border-amber-500/40 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4 text-slate-100 font-serif"
            >
              <div className="relative flex items-center justify-center pb-3 border-b border-amber-500/20">
                <h4 className="ud-modal-title w-full text-sm font-bold uppercase text-amber-300 px-7">
                  <Upload className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{t('sheet.importChar', 'Импорт персонажа')}</span>
                </h4>
                <button
                  type="button"
                  disabled={importingChar}
                  onClick={() => setPendingImportChar(null)}
                  className="ud-modal-close absolute right-0 top-0 p-1.5 disabled:opacity-40"
                  aria-label={t('common.close', 'Закрыть')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/90 border border-slate-800">
                <div className="w-12 h-12 rounded-xl bg-slate-900 border border-amber-500/40 overflow-hidden flex items-center justify-center shrink-0">
                  {pendingImportChar.avatar ? (
                    <img
                      src={pendingImportChar.avatar}
                      alt={pendingImportChar.name || 'Герой'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Shield className="w-6 h-6 text-amber-500/45" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-amber-300 truncate">
                    {pendingImportChar.name || 'Безымянный герой'}
                  </div>
                  <div className="text-xs text-slate-300 truncate">
                    {[
                      pendingImportChar.race,
                      pendingImportChar.className,
                      `ур. ${pendingImportChar.level || getLevelFromXp(pendingImportChar.xp || 0) || 1}`
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    ХП {pendingImportChar.hpCurrent ?? 0}/{pendingImportChar.hpMax ?? 0} · КД{' '}
                    {pendingImportChar.ac ?? 10} · Закл. {(pendingImportChar.spells || []).length}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Создать отдельного героя в списке или заменить текущий лист{' '}
                <strong className="text-amber-200">
                  «{activeChar.name || 'Безымянный'}»
                </strong>
                ?
              </p>

              <div className="flex flex-col gap-2 pt-1">
                {onImportChar && (
                  <button
                    type="button"
                    disabled={importingChar || characters.length >= 10}
                    onClick={handleConfirmImportAsNew}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 disabled:bg-slate-800 disabled:border-slate-700 disabled:text-slate-500 text-amber-300 font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/15 transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {characters.length >= 10
                        ? 'Лимит героев (10/10)'
                        : `Создать нового героя (${characters.length}/10)`}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={importingChar}
                  onClick={handleConfirmImportReplace}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-amber-500/40 text-slate-100 font-bold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  <span>Заменить текущего героя</span>
                </button>

                <button
                  type="button"
                  disabled={importingChar}
                  onClick={() => setPendingImportChar(null)}
                  className="w-full py-2 px-4 rounded-xl bg-transparent hover:bg-slate-800/60 text-slate-400 hover:text-slate-200 font-semibold text-xs transition-colors"
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {charToDelete && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="ud-ornate ud-modal-polish ud-modal-polish-danger bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl">
            <h3 className="ud-modal-title ud-modal-title-danger text-sm sm:text-base font-serif font-bold uppercase">
              Удаление персонажа
            </h3>
            <p className="text-xs font-serif sm:text-sm text-slate-300 leading-relaxed text-center">
              Вы действительно хотите удалить персонажа{' '}
              <strong className="text-amber-300">
                «{charToDelete.name || 'Безымянный'}»
              </strong>
              ? Это действие нельзя отменить.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCharToDelete(null)}
                className="ud-btn-obsidian px-4 py-2 text-xs font-serif font-semibold"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = charToDelete.id;
                  setCharToDelete(null);
                  await onDeleteChar(id);
                }}
                className="ud-btn-danger px-4 py-2 text-xs font-serif font-bold transition-colors"
              >
                Удалить персонажа
              </button>
            </div>
          </div>
        </div>
      )}

      {tokenSettingsOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
            onClick={() => setTokenSettingsOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ud-ornate ud-modal-polish ud-settings-modal bg-slate-900 border border-amber-500/40 rounded-2xl max-w-5xl w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden"
            >
              {/* Header */}
              <div className="relative flex items-center justify-center px-5 py-3.5 border-b border-amber-500/20 shrink-0">
                <h4 className="ud-modal-title w-full text-sm font-bold uppercase text-amber-300 px-8">
                  <Settings className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{t('tokenSettings.title', 'Настройки токена и оформления')}</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setTokenSettingsOpen(false)}
                  aria-label={t('tokenSettings.closeAria', 'Закрыть настройки')}
                  className="ud-modal-close absolute right-4 top-1/2 -translate-y-1/2 p-1.5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body: 2-column desktop layout */}
              <div className="ud-settings-frames flex-1 overflow-y-auto p-4 sm:p-5">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* LEFT COLUMN: Always-visible Live Previews + Portrait Positioning + Toggles */}
                  <div className="lg:col-span-5 lg:sticky lg:top-0 space-y-3.5">
                    {/* Dual live preview: Battle Token + Square Header Portrait */}
                    <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 flex flex-col items-center justify-center relative overflow-hidden">
                      <div
                        className="absolute inset-0 opacity-25 pointer-events-none"
                        style={{
                          backgroundImage:
                            'linear-gradient(to right, rgba(245,158,11,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,158,11,0.35) 1px, transparent 1px)',
                          backgroundSize: '32px 32px'
                        }}
                      />
                      <div className="relative z-10 w-full flex items-center justify-center gap-5 py-2">
                        {/* Battle-table token preview (interactive drag + wheel) */}
                        <div className="flex flex-col items-center">
                          {(activeChar.tokenShowName ?? true) && (
                            <div
                              className="mb-1.5 text-[11px] font-semibold text-slate-100 max-w-[140px] truncate"
                              style={{ textShadow: '0 1px 3px rgba(2,6,23,0.98)' }}
                            >
                              {activeChar.name || t('tokenSettings.defaultHeroName', 'Герой')}
                            </div>
                          )}
                          <div
                            ref={heroPreviewRef}
                            onMouseDown={(e) => {
                              setImageEditTarget('token');
                              if (!activeChar.avatar) return;
                              e.preventDefault();
                              heroImageDragRef.current = {
                                startX: e.clientX,
                                startY: e.clientY,
                                origX: heroImageDraft?.x ?? activeChar.tokenImageX ?? 0,
                                origY: heroImageDraft?.y ?? activeChar.tokenImageY ?? 0,
                                sizePx: e.currentTarget.clientWidth || 136
                              };
                              setIsDraggingHeroImage(true);
                            }}
                            onTouchStart={(e) => {
                              setImageEditTarget('token');
                              if (!activeChar.avatar || !e.touches?.[0]) return;
                              heroImageDragRef.current = {
                                startX: e.touches[0].clientX,
                                startY: e.touches[0].clientY,
                                origX: heroImageDraft?.x ?? activeChar.tokenImageX ?? 0,
                                origY: heroImageDraft?.y ?? activeChar.tokenImageY ?? 0,
                                sizePx: e.currentTarget.clientWidth || 136
                              };
                              setIsDraggingHeroImage(true);
                            }}
                            title={
                              activeChar.avatar
                                ? t('tokenSettings.tokenTooltip', 'Настройка токена: двигайте мышкой и крутите колёсико')
                                : t('tokenSettings.uploadPortraitTooltip', 'Загрузите портрет героя в листе персонажа')
                            }
                            className={`w-36 h-36 rounded-full flex items-center justify-center select-none transition-shadow ${
                              imageEditTarget === 'token'
                                ? 'ring-2 ring-amber-400/75 ring-offset-2 ring-offset-slate-950'
                                : 'opacity-85 hover:opacity-100'
                            } ${
                              activeChar.avatar
                                ? isDraggingHeroImage
                                  ? 'cursor-grabbing'
                                  : 'cursor-grab'
                                : 'cursor-pointer'
                            }`}
                          >
                            <TokenFrameVisual
                              avatar={activeChar.avatar}
                              name={activeChar.name}
                              color={activeChar.tokenColor || '#38bdf8'}
                              tokenFrame={activeChar.tokenFrame || 'default'}
                              customFrameUrl={activeChar.tokenCustomFrame || ''}
                              frameScale={activeChar.tokenFrameScale ?? 1}
                              imageScale={heroImageDraft?.scale ?? activeChar.tokenImageScale ?? 1}
                              imageX={heroImageDraft?.x ?? activeChar.tokenImageX ?? 0}
                              imageY={heroImageDraft?.y ?? activeChar.tokenImageY ?? 0}
                              imageFit={activeChar.tokenImageFit || 'contain'}
                              disableImageTransition={isDraggingHeroImage}
                              showHpBar={activeChar.tokenShowHp ?? true}
                              hpPct={Math.max(
                                0,
                                Math.min(100, ((activeChar.hpCurrent ?? 10) / (activeChar.hpMax || 10)) * 100)
                              )}
                              sizeClass="w-32 h-32"
                              initialsClass="text-xl"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setImageEditTarget('token')}
                            className={`text-[10px] font-semibold mt-2 transition-colors ${
                              imageEditTarget === 'token'
                                ? 'text-amber-300'
                                : 'text-slate-400 hover:text-amber-200'
                            }`}
                          >
                            {t('tokenSettings.tokenOnTable', 'Токен на столе')}
                          </button>
                        </div>

                        {/* Matching square header portrait preview (independent controls + uncropped default) */}
                        <div className="flex flex-col items-center shrink-0">
                          <div
                            ref={portraitPreviewRef}
                            onMouseDown={(e) => {
                              setImageEditTarget('portrait');
                              if (!activeChar.avatar) return;
                              e.preventDefault();
                              portraitDragRef.current = {
                                startX: e.clientX,
                                startY: e.clientY,
                                origX: portraitDraft?.x ?? activeChar.portraitImageX ?? 0,
                                origY: portraitDraft?.y ?? activeChar.portraitImageY ?? 0,
                                sizePx: e.currentTarget.clientWidth || 104
                              };
                              setIsDraggingPortrait(true);
                            }}
                            onTouchStart={(e) => {
                              setImageEditTarget('portrait');
                              if (!activeChar.avatar || !e.touches?.[0]) return;
                              portraitDragRef.current = {
                                startX: e.touches[0].clientX,
                                startY: e.touches[0].clientY,
                                origX: portraitDraft?.x ?? activeChar.portraitImageX ?? 0,
                                origY: portraitDraft?.y ?? activeChar.portraitImageY ?? 0,
                                sizePx: e.currentTarget.clientWidth || 104
                              };
                              setIsDraggingPortrait(true);
                            }}
                            title={t('tokenSettings.portraitTooltip', 'Настройка портрета в листе: двигайте мышкой и крутите колёсико')}
                            className={`w-28 h-28 rounded-2xl bg-slate-900 border-2 border-amber-500/55 overflow-hidden shadow-inner flex items-center justify-center select-none transition-all ${
                              imageEditTarget === 'portrait'
                                ? 'ring-2 ring-amber-400/80 ring-offset-2 ring-offset-slate-950'
                                : 'opacity-85 hover:opacity-100'
                            } ${
                              activeChar.avatar
                                ? isDraggingPortrait
                                  ? 'cursor-grabbing'
                                  : 'cursor-grab'
                                : 'cursor-pointer'
                            }`}
                          >
                            {activeChar.avatar ? (
                              <img
                                src={activeChar.avatar}
                                alt={activeChar.name || t('tokenSettings.portraitAlt', 'Портрет')}
                                draggable={false}
                                style={{
                                  transform: `translate(${Number(portraitDraft?.x ?? activeChar.portraitImageX ?? 0)}%, ${Number(portraitDraft?.y ?? activeChar.portraitImageY ?? 0)}%) scale(${Number(portraitDraft?.scale ?? activeChar.portraitImageScale ?? 1)})`,
                                  transformOrigin: 'center center'
                                }}
                                className={`w-full h-full ${
                                  (activeChar.portraitImageFit || 'contain') === 'cover'
                                    ? 'object-cover'
                                    : 'object-contain'
                                } select-none pointer-events-none ${
                                  isDraggingPortrait ? '' : 'transition-transform duration-150'
                                }`}
                              />
                            ) : (
                              <Shield className="w-10 h-10 text-amber-500/40" />
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setImageEditTarget('portrait')}
                            className={`text-[10px] font-semibold mt-2 transition-colors ${
                              imageEditTarget === 'portrait'
                                ? 'text-amber-300'
                                : 'text-slate-400 hover:text-amber-200'
                            }`}
                          >
                            {t('tokenSettings.portraitInSheet', 'Портрет в листе')}
                          </button>
                        </div>
                      </div>
                      <span className="relative z-10 text-[10px] text-slate-400 mt-1 text-center">
                        {activeChar.avatar
                          ? t('tokenSettings.clickToEditHint', 'Нажмите на токен или портрет, чтобы настроить их отдельно')
                          : t('tokenSettings.uploadHeaderHint', 'Загрузите картинку героя в шапке листа персонажа')}
                      </span>
                    </div>

                    {/* Separate position & zoom sliders for Token vs Sheet Portrait */}
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => setImageEditTarget('token')}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors ${
                              imageEditTarget === 'token'
                                ? 'bg-amber-500/25 text-amber-200'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {t('tokenSettings.tabToken', 'Токен')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setImageEditTarget('portrait')}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors ${
                              imageEditTarget === 'portrait'
                                ? 'bg-amber-500/25 text-amber-200'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {t('tokenSettings.tabPortrait', 'Портрет')}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (imageEditTarget === 'portrait') {
                              portraitDraftRef.current = null;
                              setPortraitDraft(null);
                              onUpdateChar({
                                portraitImageScale: 1,
                                portraitImageX: 0,
                                portraitImageY: 0,
                                portraitImageFit: 'contain'
                              });
                            } else {
                              heroImageDraftRef.current = null;
                              setHeroImageDraft(null);
                              onUpdateChar({
                                tokenImageScale: 1,
                                tokenImageX: 0,
                                tokenImageY: 0,
                                tokenImageFit: 'contain'
                              });
                            }
                          }}
                          className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" /> {t('tokenSettings.reset', 'Сброс')}
                        </button>
                      </div>

                      {imageEditTarget === 'token' ? (
                        <div className="space-y-2.5 text-[11px]">
                          <div className="flex items-center justify-between gap-2 pb-1">
                            <span className="text-slate-400">{t('tokenSettings.photoFit', 'Отображение фото')}</span>
                            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                              <button
                                type="button"
                                onClick={() => onUpdateChar({ tokenImageFit: 'contain' })}
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                                  (activeChar.tokenImageFit || 'contain') === 'contain'
                                    ? 'bg-amber-500/25 text-amber-200'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {t('tokenSettings.fitContain', 'Целиком')}
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateChar({ tokenImageFit: 'cover' })}
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                                  (activeChar.tokenImageFit || 'contain') === 'cover'
                                    ? 'bg-amber-500/25 text-amber-200'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {t('tokenSettings.fitCover', 'Заполнить')}
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="w-24 text-slate-400 shrink-0">{t('tokenSettings.zoom', 'Приближение')}</span>
                            <input
                              type="range"
                              min={0.5}
                              max={4}
                              step={0.05}
                              value={heroImageDraft?.scale ?? activeChar.tokenImageScale ?? 1}
                              onChange={(e) =>
                                onUpdateChar({ tokenImageScale: parseFloat(e.target.value) })
                              }
                              className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                            />
                            <span className="w-11 text-right font-mono text-amber-300">
                              {Number(heroImageDraft?.scale ?? activeChar.tokenImageScale ?? 1).toFixed(2)}×
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="w-24 text-slate-400 shrink-0">{t('tokenSettings.offsetX', 'Сдвиг X')}</span>
                            <input
                              type="range"
                              min={-80}
                              max={80}
                              step={1}
                              value={heroImageDraft?.x ?? activeChar.tokenImageX ?? 0}
                              onChange={(e) =>
                                onUpdateChar({ tokenImageX: parseInt(e.target.value, 10) })
                              }
                              className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                            />
                            <span className="w-11 text-right font-mono text-slate-300">
                              {heroImageDraft?.x ?? activeChar.tokenImageX ?? 0}%
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="w-24 text-slate-400 shrink-0">{t('tokenSettings.offsetY', 'Сдвиг Y')}</span>
                            <input
                              type="range"
                              min={-80}
                              max={80}
                              step={1}
                              value={heroImageDraft?.y ?? activeChar.tokenImageY ?? 0}
                              onChange={(e) =>
                                onUpdateChar({ tokenImageY: parseInt(e.target.value, 10) })
                              }
                              className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                            />
                            <span className="w-11 text-right font-mono text-slate-300">
                              {heroImageDraft?.y ?? activeChar.tokenImageY ?? 0}%
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5 text-[11px]">
                          <div className="flex items-center justify-between gap-2 pb-1">
                            <span className="text-slate-400">{t('tokenSettings.photoFit', 'Отображение фото')}</span>
                            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                              <button
                                type="button"
                                onClick={() => onUpdateChar({ portraitImageFit: 'contain' })}
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                                  (activeChar.portraitImageFit || 'contain') === 'contain'
                                    ? 'bg-amber-500/25 text-amber-200'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {t('tokenSettings.fitContain', 'Целиком')}
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateChar({ portraitImageFit: 'cover' })}
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                                  (activeChar.portraitImageFit || 'contain') === 'cover'
                                    ? 'bg-amber-500/25 text-amber-200'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {t('tokenSettings.fitCover', 'Заполнить')}
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="w-24 text-slate-400 shrink-0">{t('tokenSettings.zoom', 'Приближение')}</span>
                            <input
                              type="range"
                              min={0.5}
                              max={4}
                              step={0.05}
                              value={portraitDraft?.scale ?? activeChar.portraitImageScale ?? 1}
                              onChange={(e) =>
                                onUpdateChar({ portraitImageScale: parseFloat(e.target.value) })
                              }
                              className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                            />
                            <span className="w-11 text-right font-mono text-amber-300">
                              {Number(portraitDraft?.scale ?? activeChar.portraitImageScale ?? 1).toFixed(2)}×
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="w-24 text-slate-400 shrink-0">{t('tokenSettings.offsetX', 'Сдвиг X')}</span>
                            <input
                              type="range"
                              min={-80}
                              max={80}
                              step={1}
                              value={portraitDraft?.x ?? activeChar.portraitImageX ?? 0}
                              onChange={(e) =>
                                onUpdateChar({ portraitImageX: parseInt(e.target.value, 10) })
                              }
                              className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                            />
                            <span className="w-11 text-right font-mono text-slate-300">
                              {portraitDraft?.x ?? activeChar.portraitImageX ?? 0}%
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="w-24 text-slate-400 shrink-0">{t('tokenSettings.offsetY', 'Сдвиг Y')}</span>
                            <input
                              type="range"
                              min={-80}
                              max={80}
                              step={1}
                              value={portraitDraft?.y ?? activeChar.portraitImageY ?? 0}
                              onChange={(e) =>
                                onUpdateChar({ portraitImageY: parseInt(e.target.value, 10) })
                              }
                              className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                            />
                            <span className="w-11 text-right font-mono text-slate-300">
                              {portraitDraft?.y ?? activeChar.portraitImageY ?? 0}%
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Display toggles */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateChar({ tokenShowName: !(activeChar.tokenShowName ?? true) })
                        }
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors ${
                          activeChar.tokenShowName ?? true
                            ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <span>{t('tokenSettings.showName', 'Имя над токеном')}</span>
                        <span className="font-mono text-[11px]">
                          {activeChar.tokenShowName ?? true
                            ? t('tokenSettings.on', 'Вкл')
                            : t('tokenSettings.hidden', 'Скрыто')}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateChar({ tokenShowHp: !(activeChar.tokenShowHp ?? true) })
                        }
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors ${
                          activeChar.tokenShowHp ?? true
                            ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <span>{t('tokenSettings.showHp', 'Дуга ХП')}</span>
                        <span className="font-mono text-[11px]">
                          {activeChar.tokenShowHp ?? true
                            ? t('tokenSettings.on', 'Вкл')
                            : t('tokenSettings.hidden', 'Скрыто')}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* RIGHT COLUMN: Token Frames + Outline Color + Header Background */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* Выбор рамки токена */}
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        {t('tokenSettings.frameSection', 'Рамка токена')}
                      </span>
                      <div className="ud-settings-frames grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1 py-1">
                        {TOKEN_FRAMES.map((frame) => {
                          const active = (activeChar.tokenFrame || 'default') === frame.id;
                          return (
                            <button
                              key={frame.id}
                              type="button"
                              onClick={() => onUpdateChar({ tokenFrame: frame.id })}
                              className={`p-2 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                                active
                                  ? 'bg-amber-500/15 border-amber-400 text-amber-200 shadow-sm'
                                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              <div className="w-9 h-9 p-0.5 shrink-0">
                                <TokenFrameVisual
                                  avatar={activeChar.avatar}
                                  name={activeChar.name}
                                  color={activeChar.tokenColor || '#38bdf8'}
                                  tokenFrame={frame.id}
                                  customFrameUrl={activeChar.tokenCustomFrame || ''}
                                  imageScale={activeChar.tokenImageScale ?? 1}
                                  imageX={activeChar.tokenImageX ?? 0}
                                  imageY={activeChar.tokenImageY ?? 0}
                                  imageFit={activeChar.tokenImageFit || 'contain'}
                                  compact
                                  initialsClass="text-[9px]"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">
                                  {t(`tokenFrame.${frame.id}.label`, frame.label)}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {t(`tokenFrame.${frame.id}.desc`, frame.description)}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {(activeChar.tokenFrame || 'default') === 'custom' && (
                        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-400">
                            {t('tokenSettings.uploadCustomPngHint', 'Загрузите PNG-рамку с прозрачным фоном:')}
                          </span>
                          <label className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer flex items-center gap-1.5">
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {activeChar.tokenCustomFrame
                                ? t('tokenSettings.replacePng', 'Заменить PNG')
                                : t('tokenSettings.choosePng', 'Выбрать PNG')}
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/webp,image/*"
                              onChange={handleCustomFrameUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      )}

                      {(activeChar.tokenFrame || 'default') !== 'default' &&
                        (activeChar.tokenFrame || 'default') !== 'none' && (
                          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-slate-300">
                                {t('tokenSettings.frameScale', 'Размер рамки')}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-amber-300">
                                  {Math.round((activeChar.tokenFrameScale ?? 1) * 100)}%
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateChar({ tokenFrameScale: 1 })}
                                  className="text-[10px] text-slate-400 hover:text-amber-300 flex items-center gap-0.5"
                                  title={t('tokenSettings.resetFrameScale', 'Сбросить размер рамки')}
                                >
                                  <RotateCcw className="w-3 h-3" /> 100%
                                </button>
                              </div>
                            </div>
                            <input
                              type="range"
                              min={0.65}
                              max={1.75}
                              step={0.02}
                              value={activeChar.tokenFrameScale ?? 1}
                              onChange={(e) =>
                                onUpdateChar({ tokenFrameScale: parseFloat(e.target.value) })
                              }
                              className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                            />
                          </div>
                        )}
                    </div>

                    {/* Цвет контура */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {t('tokenSettings.outlineColor', 'Цвет контура')}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {(activeChar.tokenColor || '#38bdf8') === 'transparent'
                            ? t('tokenSettings.outlineHidden', 'Контур скрыт')
                            : activeChar.tokenColor || '#38bdf8'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {TOKEN_BORDER_COLORS.map((c) => {
                          const isActive = (activeChar.tokenColor || '#38bdf8') === c.hex;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              title={t(`tokenColor.${c.id}`, c.label)}
                              onClick={() => onUpdateChar({ tokenColor: c.hex })}
                              style={
                                c.hex === 'transparent'
                                  ? undefined
                                  : { backgroundColor: c.hex }
                              }
                              className={`h-7 rounded-full border transition-transform flex items-center justify-center ${
                                c.hex === 'transparent'
                                  ? 'px-2.5 bg-slate-950 text-[11px] font-semibold text-slate-300'
                                  : 'w-7'
                              } ${
                                isActive
                                  ? 'border-white scale-110 ring-2 ring-amber-400/70'
                                  : 'border-slate-700 hover:scale-105'
                              }`}
                            >
                              {c.hex === 'transparent' ? t('tokenSettings.noOutline', 'Без контура') : null}
                            </button>
                          );
                        })}
                        <label
                          title={t('tokenSettings.customOutlineColor', 'Выбрать произвольный цвет контура')}
                          className="ml-auto px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-300 flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>RGB</span>
                          <input
                            type="color"
                            value={
                              activeChar.tokenColor && activeChar.tokenColor !== 'transparent'
                                ? activeChar.tokenColor
                                : '#38bdf8'
                            }
                            onChange={(e) => onUpdateChar({ tokenColor: e.target.value })}
                            className="w-5 h-5 rounded-full bg-transparent border-0 p-0 cursor-pointer"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Задний фон шапки листа персонажа */}
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {t('tokenSettings.headerBg', 'Задний фон шапки')}
                        </span>
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              headerBgDraftRef.current = null;
                              setHeaderBgDraft(null);
                              onUpdateChar({
                                headerBgScale: 1,
                                headerBgX: 0,
                                headerBgY: 0,
                                headerBgBlurStrength: 12,
                                headerBgBlurWidth: 64
                              });
                            }}
                            className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1"
                            title={t('tokenSettings.resetPosTitle', 'Сбросить положение и масштаб фона')}
                          >
                            <RotateCcw className="w-3 h-3" /> {t('tokenSettings.resetPos', 'Сброс позиции')}
                          </button>
                          {activeChar.headerBgImage && (
                            <button
                              type="button"
                              onClick={() => {
                                headerBgDraftRef.current = null;
                                setHeaderBgDraft(null);
                                onUpdateChar({
                                  headerBgImage: '',
                                  headerBgScale: 1,
                                  headerBgX: 0,
                                  headerBgY: 0
                                });
                                showToast(t('tokenSettings.headerBgResetToast', 'Задний фон шапки сброшен.'));
                              }}
                              className="text-[11px] text-slate-400 hover:text-rose-300 flex items-center gap-1"
                              title={t('tokenSettings.restoreDefaultBg', 'Вернуть стандартный фон')}
                            >
                              {t('tokenSettings.removePhoto', 'Убрать фото')}
                            </button>
                          )}
                        </div>
                      </div>

                      <div
                        ref={headerBgPreviewRef}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          const rect = e.currentTarget.getBoundingClientRect();
                          headerBgDragRef.current = {
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: headerBgDraft?.x ?? activeChar.headerBgX ?? 0,
                            origY: headerBgDraft?.y ?? activeChar.headerBgY ?? 0,
                            widthPx: rect.width || 360,
                            heightPx: rect.height || 112
                          };
                          setIsDraggingHeaderBg(true);
                        }}
                        onTouchStart={(e) => {
                          if (!e.touches?.[0]) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          headerBgDragRef.current = {
                            startX: e.touches[0].clientX,
                            startY: e.touches[0].clientY,
                            origX: headerBgDraft?.x ?? activeChar.headerBgX ?? 0,
                            origY: headerBgDraft?.y ?? activeChar.headerBgY ?? 0,
                            widthPx: rect.width || 360,
                            heightPx: rect.height || 112
                          };
                          setIsDraggingHeaderBg(true);
                        }}
                        title={t('tokenSettings.headerBgDragTitle', 'Перетаскивайте фон мышкой и крутите колёсико для масштаба')}
                        className={`relative h-24 sm:h-28 rounded-xl overflow-hidden border border-slate-800 bg-slate-900 select-none ${
                          isDraggingHeaderBg ? 'cursor-grabbing' : 'cursor-grab'
                        }`}
                      >
                        <HeaderBannerBackground
                          src={
                            activeChar.headerBgImage ||
                            '/assets/aistudio/Gemini_Generated_Image_qrbxjpqrbxjpqrbx_bce7d92e.webp'
                          }
                          x={headerBgDraft?.x ?? activeChar.headerBgX ?? 0}
                          y={headerBgDraft?.y ?? activeChar.headerBgY ?? 0}
                          scale={headerBgDraft?.scale ?? activeChar.headerBgScale ?? 1}
                          blurStrength={activeChar.headerBgBlurStrength ?? 12}
                          blurWidth={activeChar.headerBgBlurWidth ?? 64}
                          isDragging={isDraggingHeaderBg}
                        />
                        <span className="relative z-10 absolute bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-slate-950/65 text-[10px] text-slate-300 pointer-events-none whitespace-nowrap">
                          {t('tokenSettings.headerBgDragHint', 'Двигайте мышкой · колёсико — масштаб')}
                        </span>
                      </div>

                      <div className="space-y-2 text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="w-24 text-slate-400 shrink-0">{t('tokenSettings.zoom', 'Приближение')}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const cur = Number(headerBgDraft?.scale ?? activeChar.headerBgScale ?? 1);
                              onUpdateChar({ headerBgScale: Math.max(0.2, Number((cur - 0.1).toFixed(2))) });
                            }}
                            className="w-6 h-6 rounded bg-slate-900 border border-slate-700 hover:border-amber-400/60 text-slate-200 font-bold leading-none flex items-center justify-center shrink-0 cursor-pointer"
                            title={t('tokenSettings.zoomOut', 'Отдалить')}
                          >
                            −
                          </button>
                          <div className="relative flex-1 flex items-center">
                            <span
                              aria-hidden="true"
                              className="absolute left-1/2 -translate-x-1/2 w-px h-3 bg-amber-400/60 pointer-events-none"
                            />
                            <input
                              type="range"
                              min={0.2}
                              max={1.8}
                              step={0.05}
                              value={headerBgDraft?.scale ?? activeChar.headerBgScale ?? 1}
                              onChange={(e) =>
                                onUpdateChar({ headerBgScale: parseFloat(e.target.value) })
                              }
                              className="relative z-10 w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const cur = Number(headerBgDraft?.scale ?? activeChar.headerBgScale ?? 1);
                              onUpdateChar({ headerBgScale: Math.min(1.8, Number((cur + 0.1).toFixed(2))) });
                            }}
                            className="w-6 h-6 rounded bg-slate-900 border border-slate-700 hover:border-amber-400/60 text-slate-200 font-bold leading-none flex items-center justify-center shrink-0 cursor-pointer"
                            title={t('tokenSettings.zoomIn', 'Приблизить')}
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateChar({ headerBgScale: 1 })}
                            className="w-12 text-right font-mono text-amber-300 hover:text-amber-200 cursor-pointer"
                            title={t('tokenSettings.resetZoom1x', 'Вернуть 1.00×')}
                          >
                            {Number(headerBgDraft?.scale ?? activeChar.headerBgScale ?? 1).toFixed(2)}×
                          </button>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="w-24 text-slate-400 shrink-0">{t('tokenSettings.offsetX', 'Сдвиг X')}</span>
                          <input
                            type="range"
                            min={-80}
                            max={80}
                            step={1}
                            value={headerBgDraft?.x ?? activeChar.headerBgX ?? 0}
                            onChange={(e) =>
                              onUpdateChar({ headerBgX: parseInt(e.target.value, 10) })
                            }
                            className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                          />
                          <span className="w-12 text-right font-mono text-slate-300">
                            {headerBgDraft?.x ?? activeChar.headerBgX ?? 0}%
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="w-24 text-slate-400 shrink-0">{t('tokenSettings.offsetY', 'Сдвиг Y')}</span>
                          <input
                            type="range"
                            min={-80}
                            max={80}
                            step={1}
                            value={headerBgDraft?.y ?? activeChar.headerBgY ?? 0}
                            onChange={(e) =>
                              onUpdateChar({ headerBgY: parseInt(e.target.value, 10) })
                            }
                            className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                          />
                          <span className="w-12 text-right font-mono text-slate-300">
                            {headerBgDraft?.y ?? activeChar.headerBgY ?? 0}%
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="w-24 text-slate-400 shrink-0">{t('tokenSettings.blurWidth', 'Блюр →')}</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={activeChar.headerBgBlurWidth ?? 64}
                            onChange={(e) =>
                              onUpdateChar({ headerBgBlurWidth: parseInt(e.target.value, 10) })
                            }
                            className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                          />
                          <span className="w-12 text-right font-mono text-slate-300">
                            {activeChar.headerBgBlurWidth ?? 64}%
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="w-24 text-slate-400 shrink-0">{t('tokenSettings.blurStrength', 'Сила блюра')}</span>
                          <input
                            type="range"
                            min={0}
                            max={28}
                            step={1}
                            value={activeChar.headerBgBlurStrength ?? 12}
                            onChange={(e) =>
                              onUpdateChar({ headerBgBlurStrength: parseInt(e.target.value, 10) })
                            }
                            className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                          />
                          <span className="w-12 text-right font-mono text-slate-300">
                            {activeChar.headerBgBlurStrength ?? 12}px
                          </span>
                        </div>
                      </div>

                      <label className="w-full px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{t('tokenSettings.uploadHeaderBg', 'Загрузить задний фон')}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleHeaderBgUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end px-5 py-3 border-t border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setTokenSettingsOpen(false)}
                  className="px-5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-bold text-xs transition-colors"
                >
                  {t('tokenSettings.done', 'Готово')}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {shortRestModalOpen && (() => {
        const curHp = Number(activeChar.hpCurrent) || 0;
        const clampedCount = Math.max(0, Math.min(hitDiceRemaining, shortRestDiceCount));
        const minPerDie = Math.max(0, 1 + conMod);
        const maxPerDie = Math.max(0, hitDieSides + conMod);
        const minTotalHeal = clampedCount * minPerDie;
        const maxTotalHeal = clampedCount * maxPerDie;
        const shortRestSpendableResources = classResourcesList.filter(
          (r) => r.resetOn === 'short' && r.current < r.max
        );
        const quickOptions = Array.from(
          new Set([0, 1, 2, 3, 5, hitDiceRemaining].filter((n) => n >= 0 && n <= hitDiceRemaining))
        ).sort((a, b) => a - b);

        return (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShortRestModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ud-ornate ud-modal-polish bg-slate-900 border border-orange-500/40 rounded-2xl max-w-md w-full p-4 sm:p-5 shadow-2xl space-y-4 font-serif"
            >
              <div className="relative flex items-center justify-center pb-3 border-b border-amber-500/20">
                <h4 className="ud-modal-title w-full text-sm font-bold uppercase text-orange-300 px-7">
                  <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                  <span>Короткий отдых</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setShortRestModalOpen(false)}
                  className="ud-modal-close absolute right-0 top-0 p-1.5"
                  aria-label="Закрыть"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    Хиты
                  </span>
                  <span className="text-base font-extrabold font-mono text-rose-300">
                    {curHp}/{effectiveMaxHp}
                  </span>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    Кости хитов
                  </span>
                  <span className="text-base font-extrabold font-mono text-amber-300">
                    {hitDiceRemaining}/{charLevel}{' '}
                    <span className="text-xs text-slate-400">к{hitDieSides}</span>
                  </span>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    Мод. ТЕЛ
                  </span>
                  <span className="text-base font-extrabold font-mono text-emerald-300">
                    {formatMod(conMod)}
                  </span>
                </div>
              </div>

              <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200">
                    Сколько костей хитов бросить?
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Доступно: <strong className="text-amber-300 font-mono">{hitDiceRemaining}</strong>
                  </span>
                </div>

                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShortRestDiceCount(Math.max(0, clampedCount - 1))}
                    disabled={clampedCount <= 0}
                    className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 text-lg font-mono font-bold text-slate-200 hover:border-orange-400 disabled:opacity-35 transition-colors"
                  >
                    −
                  </button>
                  <div className="min-w-[120px] text-center px-4 py-2 rounded-xl bg-slate-900 border border-orange-500/35">
                    <span className="text-xl font-extrabold font-mono text-orange-300">
                      {clampedCount}
                    </span>
                    <span className="text-xs font-mono text-slate-400 ml-1.5">
                      × к{hitDieSides}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShortRestDiceCount(Math.min(hitDiceRemaining, clampedCount + 1))}
                    disabled={clampedCount >= hitDiceRemaining}
                    className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 text-lg font-mono font-bold text-slate-200 hover:border-orange-400 disabled:opacity-35 transition-colors"
                  >
                    +
                  </button>
                </div>

                {hitDiceRemaining > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {quickOptions.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setShortRestDiceCount(n)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-colors ${
                          clampedCount === n
                            ? 'bg-orange-500/20 border-orange-400 text-orange-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        {n === hitDiceRemaining && n > 1 ? `Все (${n})` : n}
                      </button>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-800/80 text-center space-y-1">
                  {clampedCount > 0 ? (
                    <>
                      <p className="text-xs text-slate-300 font-mono">
                        Формула: <strong className="text-amber-300">{clampedCount}к{hitDieSides}</strong>{' '}
                        + {clampedCount} × ({formatMod(conMod)} ТЕЛ)
                      </p>
                      <p className="text-[11px] text-emerald-300">
                        Восстановление: {minTotalHeal}–{maxTotalHeal} ХП (модификатор к каждой кости)
                      </p>
                    </>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      {hitDiceRemaining === 0
                        ? 'Кости хитов исчерпаны — восстановятся после долгого отдыха.'
                        : 'Кости хитов не тратятся. Восстановятся только ресурсы короткого отдыха.'}
                    </p>
                  )}
                </div>
              </div>

              {shortRestSpendableResources.length > 0 && (
                <div className="bg-emerald-950/30 border border-emerald-500/30 text-emerald-200 rounded-xl px-3 py-2 text-[11px]">
                  Восстановятся ресурсы:{' '}
                  <strong>
                    {shortRestSpendableResources.map((r) => localizeClassResourceName(r.name, t)).join(', ')}
                  </strong>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShortRestModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmShortRest(clampedCount)}
                  className="px-4 py-2 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-400 text-orange-300 font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Flame className="w-3.5 h-3.5" />
                  {clampedCount > 0
                    ? `Бросить ${clampedCount}к${hitDieSides} и отдохнуть`
                    : 'Завершить короткий отдых'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      <div className="ud-sheet-hero-group">
      <div className="ud-ornate relative overflow-hidden bg-slate-900 border border-amber-500/30 rounded-2xl p-4 sm:px-5 sm:pt-5 sm:pb-3.5 shadow-xl">
        <HeaderBannerBackground
          src={
            activeChar.headerBgImage ||
            '/assets/aistudio/Gemini_Generated_Image_qrbxjpqrbxjpqrbx_bce7d92e.webp'
          }
          x={headerBgDraft?.x ?? activeChar.headerBgX ?? 0}
          y={headerBgDraft?.y ?? activeChar.headerBgY ?? 0}
          scale={headerBgDraft?.scale ?? activeChar.headerBgScale ?? 1}
          blurStrength={activeChar.headerBgBlurStrength ?? 12}
          blurWidth={activeChar.headerBgBlurWidth ?? 64}
          isDragging={isDraggingHeaderBg}
        />
        <LevelUpArrowsOverlay animKey={levelUpAnimKey} />

        <div className="relative z-10 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
          <div className="flex flex-col items-start gap-2 shrink-0">
            <div className="flex items-start gap-2">
              <div className="relative group shrink-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-950/90 border-2 border-amber-500/55 flex items-center justify-center overflow-hidden shadow-inner">
                  {activeChar.avatar ? (
                    <img
                      src={activeChar.avatar}
                      alt={activeChar.name}
                      style={{
                        transform: `translate(${Number(portraitDraft?.x ?? activeChar.portraitImageX ?? 0)}%, ${Number(portraitDraft?.y ?? activeChar.portraitImageY ?? 0)}%) scale(${Number(portraitDraft?.scale ?? activeChar.portraitImageScale ?? 1)})`,
                        transformOrigin: 'center center'
                      }}
                      className={`w-full h-full ${
                        (activeChar.portraitImageFit || 'contain') === 'cover'
                          ? 'object-cover'
                          : 'object-contain'
                      } select-none`}
                    />
                  ) : (
                    <Shield className="w-10 h-10 text-amber-500/40" />
                  )}
                </div>
                <div className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex flex-col items-center justify-center gap-1 p-1.5">
                  <label className="w-full py-1 rounded-lg hover:bg-amber-500/20 flex items-center justify-center gap-1 cursor-pointer text-[10px] font-serif font-semibold text-amber-300 transition-colors">
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <span>Фото</span>
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                  </label>
                  {activeChar.avatar && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageEditTarget('portrait');
                        setTokenSettingsOpen(true);
                      }}
                      className="w-full py-1 rounded-lg hover:bg-slate-700/60 flex items-center justify-center gap-1 text-[10px] font-serif font-semibold text-slate-200 transition-colors"
                      title="Настроить положение и масштаб портрета"
                    >
                      <Move className="w-3 h-3 shrink-0" />
                      <span>Позиция</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => setHeroSelectorOpen(true)}
                  title="Сменить или создать героя"
                  className="p-1 bg-transparent border-0 text-amber-200 hover:text-amber-100 drop-shadow transition-colors flex items-center gap-1.5 text-[11px] font-bold focus:outline-none"
                >
                  <Users className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="tabular-nums">{characters.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTokenSettingsOpen(true)}
                  title="Настройки"
                  aria-label="Настройки"
                  className="p-1 bg-transparent border-0 text-slate-300 hover:text-amber-300 drop-shadow transition-colors flex items-center justify-center focus:outline-none"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-col gap-1.5 w-full min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                placeholder="Имя персонажа"
                aria-label="Имя персонажа"
                title="Имя персонажа"
                value={activeChar.name || ''}
                onChange={(e) => onUpdateChar({ name: e.target.value })}
                className="flex-1 min-w-[160px] px-2 py-1 rounded-lg bg-transparent border-0 text-lg sm:text-xl font-bold text-amber-300 placeholder:text-amber-200/85 placeholder:font-semibold drop-shadow focus:outline-none focus:bg-slate-950/25 transition-colors"
              />

              <div className="flex items-center gap-1.5 shrink-0">
                {isDM && (
                  <button
                    type="button"
                    onClick={() => setSpecialModalOpen(true)}
                    title={
                      isSpecial
                        ? t('special.btnTooltipOn', 'Особый режим Мастера активен (несколько подклассов, без ограничений) — нажмите для настройки')
                        : t('special.btnTooltipOff', 'Открыть настройки особого режима Мастера (несколько подклассов, любые уровни и характеристики)')
                    }
                    className={`h-7 sm:h-8 px-2.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 backdrop-blur-sm transition-all cursor-pointer ${
                      isSpecial
                        ? 'bg-[#2d1e3b]/95 border-purple-400/75 text-purple-100 shadow-[0_0_16px_rgba(168,85,247,0.32)] hover:bg-[#38254a]'
                        : 'bg-[#1a1522]/75 border-purple-400/35 hover:border-purple-400/60 text-purple-200/85 hover:text-purple-100'
                    }`}
                  >
                    <Crown className={`w-3.5 h-3.5 shrink-0 ${isSpecial ? 'text-purple-300' : 'text-purple-300/75'}`} />
                    <span className="hidden sm:inline">{isSpecial ? t('special.btnLabelOn', 'Особый: вкл') : t('special.btnLabel', 'Особый')}</span>
                    {isSpecial && (
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-300 shadow-[0_0_6px_rgba(216,180,254,0.9)] shrink-0" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleExportCharacterJson}
                  aria-label={t('sheet.exportJson', 'Экспорт JSON')}
                  title={t('sheet.exportJsonTitle', 'Сохранить резервную копию персонажа в файл JSON')}
                  className="ud-sheet-io-btn w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-950/60 hover:bg-slate-900/90 border border-slate-700/70 hover:border-amber-500/50 text-slate-200 hover:text-amber-300 flex items-center justify-center backdrop-blur-sm transition-all cursor-pointer"
                >
                  <Download className="ud-sheet-io-icon w-3.5 h-3.5 text-amber-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => importFileInputRef.current?.click()}
                  aria-label={t('sheet.importJson', 'Импорт JSON')}
                  title={t('sheet.importJsonTitle', 'Загрузить персонажа из файла JSON')}
                  className="ud-sheet-io-btn w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-950/60 hover:bg-slate-900/90 border border-slate-700/70 hover:border-amber-500/50 text-slate-200 hover:text-emerald-300 flex items-center justify-center backdrop-blur-sm transition-all cursor-pointer"
                >
                  <Upload className="ud-sheet-io-icon w-3.5 h-3.5 text-emerald-400 shrink-0" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-1 w-full">
              <HeaderFieldDropdown
                value={activeChar.race || ''}
                displayValue={activeChar.race || ''}
                placeholder={t('sheet.raceLabel', 'Раса / Народ')}
                ariaLabel={t('sheet.raceLabel', 'Раса / Народ')}
                title={activeChar.race || t('sheet.selectRace', 'Выбрать расу / народ')}
                showChevron={false}
                searchable
                searchPlaceholder={t('sheet.searchRacePlaceholder', 'Поиск расы...')}
                emptyText={t('sheet.searchEmpty', 'Ничего не найдено')}
                customBtnLabel={t('sheet.customRaceBtn', 'Своя раса (вручную)...')}
                customLabel={t('sheet.customRaceLabel', 'Своя раса / народ:')}
                customPlaceholder={t('sheet.customRacePlaceholder', 'Например, Дампир-драконорождённый')}
                backLabel={t('sheet.backToList', '← К списку')}
                doneLabel={t('sheet.doneBtn', 'Готово')}
                items={racesCatalog.map((r) => ({
                  id: r.id,
                  value: r.name,
                  label: r.name,
                  meta: r.source || ''
                }))}
                onSelect={(item) => onUpdateChar({ race: item.value })}
                onCustomChange={(val) => onUpdateChar({ race: val })}
              />

              <div ref={classDropdownRef} className="relative flex items-center min-w-0">
                {(() => {
                  const matchedClass = findClassEntry(
                    classesCatalog,
                    activeChar.classId,
                    activeChar.className
                  );
                  const displayClass =
                    localizeClassName(matchedClass?.name || activeChar.className, language) ||
                    t('sheet.classLabel', 'Класс');
                  const displaySubclasses = allSubclasses.map((subName) =>
                    localizeSubclassName(subName, language)
                  );
                  const classSubclasses = Array.isArray(matchedClass?.subclasses)
                    ? matchedClass.subclasses
                        .map((sc) => (typeof sc === 'string' ? { name: sc, source: '' } : sc))
                        .filter((sc) => sc && sc.name)
                    : [];
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomClassMode(false);
                          setClassDropdownOpen((prev) => !prev);
                        }}
                        aria-label={t('sheet.classLabel', 'Класс')}
                        title={
                          activeChar.className
                            ? `${displayClass} — ${t('sheet.selectClass', 'Выбрать класс')}`
                            : t('sheet.selectClass', 'Выбрать класс')
                        }
                        className={`${
                          displaySubclasses.length > 0 ? 'shrink-0 max-w-[58%] pl-2 pr-1' : 'w-full px-2'
                        } py-1 rounded-lg bg-transparent hover:bg-slate-950/25 border-0 text-sm text-slate-100 drop-shadow focus:outline-none focus:bg-slate-950/25 transition-colors flex items-center justify-between gap-1 text-left cursor-pointer`}
                      >
                        <span className={`truncate ${activeChar.className ? '' : 'text-slate-100/85'}`}>
                          {displayClass}
                        </span>
                      </button>

                      {displaySubclasses.length > 0 && (
                        <HeaderFieldDropdown
                          value={activeChar.subclassName || allSubclasses[0] || ''}
                          displayValue={`· ${displaySubclasses.join(' · ')}`}
                          placeholder={t('sheet.subclassLabel', 'Подкласс')}
                          ariaLabel={t('sheet.subclassLabel', 'Подкласс')}
                          title={`${displaySubclasses.join(' · ')} — ${t('sheet.selectSubclass', 'Сменить подкласс')}`}
                          showChevron={false}
                          searchable={classSubclasses.length > 6}
                          searchPlaceholder={t('sheet.searchSubclassPlaceholder', 'Поиск подкласса...')}
                          emptyText={t('sheet.searchEmpty', 'Ничего не найдено')}
                          customBtnLabel={t('sheet.customSubclassBtn', 'Свой подкласс (вручную)...')}
                          customLabel={t('sheet.customSubclassLabel', 'Своё название подкласса:')}
                          customPlaceholder={t('sheet.customSubclassPlaceholder', 'Например, Коллегия Знаний')}
                          clearLabel={t('sheet.clearSubclass', 'Убрать подкласс')}
                          backLabel={t('sheet.backToList', '← К списку')}
                          doneLabel={t('sheet.doneBtn', 'Готово')}
                          wrapperClassName="min-w-0 flex-1"
                          triggerButtonClassName="w-full pl-1 pr-2 py-1 rounded-lg bg-transparent hover:bg-slate-950/25 border-0 text-[11px] text-amber-200/90 hover:text-amber-100 drop-shadow focus:outline-none focus:bg-slate-950/25 transition-colors flex items-center text-left cursor-pointer min-w-0"
                          items={classSubclasses.map((sc) => ({
                            id: sc.name,
                            value: sc.name,
                            label: localizeSubclassName(sc.name, language),
                            meta: sc.source || ''
                          }))}
                          onOpenChange={(isOpen) => {
                            if (isOpen) setClassDropdownOpen(false);
                          }}
                          onSelect={(item) =>
                            onUpdateChar({
                              subclassName: item.value,
                              extraSubclasses: isSpecial
                                ? (Array.isArray(activeChar.extraSubclasses)
                                    ? activeChar.extraSubclasses.filter(
                                        (s) => String(s || '').trim().toLowerCase() !== item.value.toLowerCase()
                                      )
                                    : [])
                                : []
                            })
                          }
                          onCustomChange={(val) =>
                            onUpdateChar({
                              subclassName: val,
                              ...(isSpecial ? {} : { extraSubclasses: [] })
                            })
                          }
                          onClear={() =>
                            onUpdateChar({
                              subclassName: '',
                              extraSubclasses: []
                            })
                          }
                        />
                      )}

                      {classDropdownOpen &&
                        typeof document !== 'undefined' &&
                        createPortal(
                          <div
                            ref={classMenuRef}
                            style={classMenuStyle || { position: 'fixed', left: 0, top: 0, zIndex: 10050, width: 256 }}
                            onMouseDown={(e) => e.stopPropagation()}
                            className="flex flex-col rounded-xl border border-amber-400/50 bg-[#0f0d12]/98 backdrop-blur-xl shadow-[0_20px_55px_rgba(0,0,0,0.92),0_0_24px_rgba(245,158,11,0.12)] overflow-hidden font-serif"
                          >
                            {customClassMode ? (
                              <div className="p-3 space-y-2.5">
                                <div className="text-[11px] text-slate-300/85">
                                  {t('sheet.customClassLabel', 'Своё название класса:')}
                                </div>
                                <input
                                  type="text"
                                  autoFocus
                                  value={activeChar.className || ''}
                                  onChange={(e) =>
                                    onUpdateChar({
                                      className: e.target.value,
                                      classId: ''
                                    })
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      setClassDropdownOpen(false);
                                      setCustomClassMode(false);
                                    }
                                  }}
                                  placeholder={t('sheet.customClassPlaceholder', 'Например, Ведьмак')}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                                />
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setCustomClassMode(false)}
                                    className="text-[11px] text-slate-400 hover:text-amber-200 cursor-pointer"
                                  >
                                    {t('sheet.backToList', '← К списку')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setClassDropdownOpen(false);
                                      setCustomClassMode(false);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/65 text-[11px] font-bold text-amber-200 cursor-pointer"
                                  >
                                    {t('sheet.doneBtn', 'Готово')}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex-1 min-h-0 overflow-y-auto py-1 ud-homm-scroll">
                                  {classesCatalog.map((cls) => {
                                    const isSelected = matchedClass?.id === cls.id;
                                    const localizedHitDie =
                                      language === 'en'
                                        ? String(cls.hitDie || '').replace(/к/gi, 'd')
                                        : cls.hitDie;
                                    return (
                                      <button
                                        key={cls.id}
                                        type="button"
                                        onClick={() => {
                                          const isChanged = matchedClass?.id !== cls.id;
                                          const nextSides = parseHitDieSides(cls.hitDie, hitDieSides);
                                          const patch = {
                                            classId: cls.id,
                                            className: cls.name
                                          };
                                          if (isChanged && !isSpecial) {
                                            patch.subclassName = '';
                                            patch.extraSubclasses = [];
                                            patch.hitDice = `${charLevel}к${nextSides}`;
                                          } else if (isChanged) {
                                            patch.hitDice = `${charLevel}к${nextSides}`;
                                          }
                                          onUpdateChar(patch);
                                          setClassDropdownOpen(false);
                                        }}
                                        className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                          isSelected
                                            ? 'bg-amber-500/20 text-amber-100 font-bold'
                                            : 'text-slate-200 hover:bg-amber-500/10 hover:text-amber-100'
                                        }`}
                                      >
                                        <span className="truncate">
                                          {localizeClassName(cls.name, language)}
                                        </span>
                                        <span className="text-[10px] font-mono text-amber-300/80 shrink-0">
                                          {localizedHitDie}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setCustomClassMode(true)}
                                  className="shrink-0 w-full px-3 py-2 border-t border-amber-500/25 bg-slate-950/75 text-left text-[11px] text-amber-300/90 hover:bg-amber-500/15 flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Edit3 className="w-3 h-3" />{' '}
                                  {t('sheet.customClassBtn', 'Свой класс (вручную)...')}
                                </button>
                              </>
                            )}
                          </div>,
                          document.body
                        )}
                    </>
                  );
                })()}
              </div>

              <HeaderFieldDropdown
                value={activeChar.background || ''}
                displayValue={activeChar.background || ''}
                placeholder={t('sheet.backgroundLabel', 'Предыстория')}
                ariaLabel={t('sheet.backgroundLabel', 'Предыстория')}
                title={activeChar.background || t('sheet.selectBackground', 'Выбрать предысторию')}
                showChevron={false}
                searchable
                searchPlaceholder={t('sheet.searchBackgroundPlaceholder', 'Поиск предыстории...')}
                emptyText={t('sheet.searchEmpty', 'Ничего не найдено')}
                customBtnLabel={t('sheet.customBackgroundBtn', 'Своя предыстория (вручную)...')}
                customLabel={t('sheet.customBackgroundLabel', 'Своя предыстория:')}
                customPlaceholder={t('sheet.customBackgroundPlaceholder', 'Например, Алхимик гильдии')}
                backLabel={t('sheet.backToList', '← К списку')}
                doneLabel={t('sheet.doneBtn', 'Готово')}
                triggerClassName="font-serif"
                items={backgroundsCatalog.map((bg) => ({
                  id: bg.id,
                  value: bg.name,
                  label: bg.name,
                  meta: bg.category || bg.source || ''
                }))}
                onSelect={(item) => onUpdateChar({ background: item.value })}
                onCustomChange={(val) => onUpdateChar({ background: val })}
              />

              {(() => {
                const rawAlignment = activeChar.alignment || '';
                const matchedAlign = DND_ALIGNMENTS.find(
                  (a) =>
                    a.value.toLowerCase() === rawAlignment.trim().toLowerCase() ||
                    t(a.key, a.value).toLowerCase() === rawAlignment.trim().toLowerCase()
                );
                const displayAlign = matchedAlign
                  ? t(matchedAlign.key, matchedAlign.value)
                  : rawAlignment;
                return (
                  <HeaderFieldDropdown
                    value={rawAlignment}
                    displayValue={displayAlign}
                    placeholder={t('sheet.alignmentLabel', 'Мировоззрение')}
                    ariaLabel={t('sheet.alignmentLabel', 'Мировоззрение')}
                    title={displayAlign || t('sheet.selectAlignment', 'Выбрать мировоззрение')}
                    showChevron={false}
                    searchable={false}
                    emptyText={t('sheet.searchEmpty', 'Ничего не найдено')}
                    customBtnLabel={t('sheet.customAlignmentBtn', 'Своё мировоззрение (вручную)...')}
                    customLabel={t('sheet.customAlignmentLabel', 'Своё мировоззрение:')}
                    customPlaceholder={t('sheet.customAlignmentPlaceholder', 'Например, Законно-серое')}
                    backLabel={t('sheet.backToList', '← К списку')}
                    doneLabel={t('sheet.doneBtn', 'Готово')}
                    items={DND_ALIGNMENTS.map((a) => ({
                      id: a.id,
                      value: a.value,
                      label: t(a.key, a.value),
                      meta: a.code
                    }))}
                    onSelect={(item) => onUpdateChar({ alignment: item.value })}
                    onCustomChange={(val) => onUpdateChar({ alignment: val })}
                  />
                );
              })()}
            </div>

            <button
              type="button"
              onClick={() => {
                setXpAddInput('100');
                setXpModalOpen(true);
              }}
              title="Нажмите, чтобы добавить опыт или поднять уровень"
              className="w-full px-2 py-1 rounded-lg bg-transparent hover:bg-slate-950/25 border-0 flex items-center gap-3 text-left transition-colors group cursor-pointer"
            >
              <span className="text-xs font-serif font-bold text-amber-300 group-hover:text-amber-200 whitespace-nowrap drop-shadow shrink-0">
                Ур. {charLevel}
              </span>
              <div className="flex-1 h-1.5 rounded-full bg-slate-950/55 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-200 transition-all duration-300"
                  style={{ width: `${xpInfo.pct}%` }}
                />
              </div>
              <span className="text-[11px] font-mono text-slate-100/90 group-hover:text-amber-200 whitespace-nowrap drop-shadow shrink-0">
                {xpInfo.isMaxLevel
                  ? `Макс. ур. • ${xpInfo.xp.toLocaleString('ru-RU')} XP`
                  : `${xpInfo.xp.toLocaleString('ru-RU')} / ${xpInfo.nextThreshold.toLocaleString('ru-RU')} XP`}
              </span>
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-3 pt-2.5 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-serif text-slate-300/75 whitespace-nowrap">
            {saveStatus === 'saving'
              ? t('sheet.saving', 'Сохранение...')
              : saveStatus === 'error'
              ? t('sheet.saveError', 'Ошибка сохранения')
              : t('sheet.savedCloud', '✓ Сохранено в облаке')}
          </span>

          <div className="ud-subnav-actions flex flex-wrap items-center gap-1.5 sm:gap-2">
            {inspirationMode === 'omen_coins' ? (
              <OmenCoinsPanel
                omenCoins={activeChar.omenCoins}
                onChange={(nextCoins) => onUpdateChar({ omenCoins: nextCoins })}
                showToast={showToast}
              />
            ) : (
              <button
                type="button"
                data-action="inspiration"
                data-pressed={activeChar.inspiration ? 'true' : 'false'}
                onClick={() => onUpdateChar({ inspiration: !activeChar.inspiration })}
                aria-pressed={Boolean(activeChar.inspiration)}
                title={
                  activeChar.inspiration
                    ? t('sheet.inspirationActiveTip', 'Вдохновение активно — даёт преимущество на один бросок (нажмите, чтобы снять)')
                    : t('sheet.inspirationIdleTip', 'Вдохновение — нажмите, чтобы отметить получение')
                }
                className={`ud-subnav-action px-2.5 py-1 rounded-md border flex items-center gap-1.5 text-xs font-serif font-semibold transition-colors cursor-pointer ${
                  activeChar.inspiration
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]'
                    : 'bg-slate-950/55 border-slate-700/60 text-slate-300 hover:border-amber-400/50 hover:text-amber-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{t('sheet.inspiration', 'Вдохновение')}</span>
              </button>
            )}

            <button
              type="button"
              data-action="short-rest"
              onClick={openShortRestModal}
              className="ud-subnav-action px-2.5 py-1 rounded-md bg-slate-900/60 backdrop-blur-sm border border-amber-500/30 hover:border-orange-400/55 flex items-center gap-1.5 text-xs font-serif font-semibold text-slate-200 hover:text-orange-200 transition-colors cursor-pointer"
              title="Выбрать количество костей хитов (к каждой добавляется мод. ТЕЛ) и восстановить ресурсы короткого отдыха"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5 shrink-0 text-orange-400"
                aria-hidden="true"
              >
                <path d="M12 3c1.6 2.2 3.2 4 3.2 6.5a3.2 3.2 0 1 1-6.4 0c0-1.4.6-2.8 1.5-4.1.2 1.2.9 1.9 1.7 1.9.7 0 1-.8 0-4.3Z" />
                <path d="m4.5 20.5 15-4" />
                <path d="m4.5 16.5 15 4" />
              </svg>
              <span>{t('sheet.shortRest', 'Короткий отдых')}</span>
            </button>

            <button
              type="button"
              data-action="long-rest"
              onClick={handleLongRest}
              className="ud-subnav-action px-2.5 py-1 rounded-md bg-slate-900/60 backdrop-blur-sm border border-amber-500/30 hover:border-amber-400/55 flex items-center gap-1.5 text-xs font-serif font-semibold text-slate-200 hover:text-amber-100 transition-colors cursor-pointer"
              title="Восстановить все хиты, кости хитов, ячейки заклинаний и ресурсы класса"
            >
              <BedDouble className="w-3.5 h-3.5 shrink-0 text-amber-200" />
              <span>{t('sheet.longRest', 'Долгий отдых')}</span>
            </button>
          </div>
        </div>
      </div>

      <nav
        aria-label={t('sheet.navAriaLabel', 'Разделы листа персонажа')}
        className="ud-subnav relative z-10 mt-2.5 pt-1 overflow-x-auto no-scrollbar"
      >
        <div className="ud-subnav-tabs mx-auto w-max min-w-full flex items-center justify-start sm:justify-center gap-1 sm:gap-2 md:gap-5 px-2">
          <button
            type="button"
            data-active={sheetSubTab === 'main' ? 'true' : 'false'}
            onClick={() => setSheetSubTab('main')}
            className={`ud-subnav-tab relative px-3 sm:px-3.5 pt-2 pb-3 bg-transparent border-0 text-xs sm:text-[13px] font-semibold tracking-wide flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
              sheetSubTab === 'main'
                ? 'text-amber-200'
                : 'text-slate-400 hover:text-amber-100'
            }`}
          >
            <Shield className="ud-subnav-icon w-3.5 h-3.5 shrink-0" />
            <span>{t('sheet.tabStats', 'Характеристики')}</span>
          </button>

          <button
            type="button"
            data-active={sheetSubTab === 'spells' ? 'true' : 'false'}
            onClick={() => setSheetSubTab('spells')}
            className={`ud-subnav-tab relative px-3 sm:px-3.5 pt-2 pb-3 bg-transparent border-0 text-xs sm:text-[13px] font-semibold tracking-wide flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
              sheetSubTab === 'spells'
                ? 'text-amber-200'
                : 'text-slate-400 hover:text-amber-100'
            }`}
          >
            <Wand2 className="ud-subnav-icon w-3.5 h-3.5 shrink-0" />
            <span>{t('sheet.tabSpells', 'Заклинания')}</span>
            <span className="ud-subnav-count text-[10px] font-mono leading-none tabular-nums opacity-70">
              {spellsList.length}
            </span>
          </button>

          <button
            type="button"
            data-active={sheetSubTab === 'summons' ? 'true' : 'false'}
            onClick={() => setSheetSubTab('summons')}
            className={`ud-subnav-tab relative px-3 sm:px-3.5 pt-2 pb-3 bg-transparent border-0 text-xs sm:text-[13px] font-semibold tracking-wide flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
              sheetSubTab === 'summons'
                ? 'text-amber-200'
                : 'text-slate-400 hover:text-amber-100'
            }`}
          >
            <SummonSigilIcon className="ud-subnav-icon w-4 h-4 shrink-0" />
            <span>{t('sheet.tabSummons', 'Призывы')}</span>
            <span className="ud-subnav-count text-[10px] font-mono leading-none tabular-nums opacity-70">
              {(activeChar.summons || []).length}
            </span>
          </button>

          <button
            type="button"
            data-active={sheetSubTab === 'inventory' ? 'true' : 'false'}
            onClick={() => setSheetSubTab('inventory')}
            className={`ud-subnav-tab relative px-3 sm:px-3.5 pt-2 pb-3 bg-transparent border-0 text-xs sm:text-[13px] font-semibold tracking-wide flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
              sheetSubTab === 'inventory'
                ? 'text-amber-200'
                : 'text-slate-400 hover:text-amber-100'
            }`}
          >
            <AdventurerSatchelIcon className="ud-subnav-icon w-4 h-4 shrink-0" />
            <span>{t('sheet.tabInventory', 'Рюкзак')}</span>
          </button>

          <button
            type="button"
            data-active={sheetSubTab === 'story' ? 'true' : 'false'}
            onClick={() => setSheetSubTab('story')}
            className={`ud-subnav-tab relative px-3 sm:px-3.5 pt-2 pb-3 bg-transparent border-0 text-xs sm:text-[13px] font-semibold tracking-wide flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
              sheetSubTab === 'story'
                ? 'text-amber-200'
                : 'text-slate-400 hover:text-amber-100'
            }`}
          >
            <BookOpen className="ud-subnav-icon w-3.5 h-3.5 shrink-0" />
            <span>{t('sheet.tabBio', 'История и Личность')}</span>
          </button>
        </div>
      </nav>
      </div>

      {xpModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setXpModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ud-ornate ud-modal-polish relative overflow-hidden bg-slate-900 border border-amber-500/40 rounded-2xl max-w-md w-full p-4 sm:p-5 shadow-2xl space-y-4 font-serif"
            >
              <LevelUpArrowsOverlay animKey={levelUpAnimKey} />
              <div className="relative z-10 flex items-center justify-center pb-3 border-b border-amber-500/20">
                <h4 className="ud-modal-title w-full text-sm font-bold uppercase text-amber-300 px-7">
                  <Award className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{t('xp.modalTitle', 'Уровень и опыт')}</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setXpModalOpen(false)}
                  className="ud-modal-close absolute right-0 top-0 p-1.5"
                  aria-label={t('common.close', 'Закрыть')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-amber-400/40 bg-gradient-to-br from-[#1d150c]/95 via-[#110e14]/95 to-[#0b0a0e]/95 p-4 space-y-3 shadow-[0_10px_32px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(251,191,36,0.12)]">
                <div className="pointer-events-none absolute -top-10 -right-8 w-36 h-36 rounded-full bg-amber-500/12 blur-2xl" />
                <div className="relative flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl border border-amber-400/55 bg-gradient-to-br from-amber-500/25 via-amber-700/20 to-slate-950/90 flex flex-col items-center justify-center shadow-[0_0_18px_rgba(245,158,11,0.2)] shrink-0">
                      <span className="text-lg font-extrabold leading-none text-amber-200 font-mono">
                        {charLevel}
                      </span>
                      <span className="text-[8.5px] uppercase tracking-wider text-amber-300/75 leading-none mt-0.5">
                        {t('xp.lvlShort', 'ур.')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.16em] text-amber-300/75 block">
                        {t('xp.currentLevel', 'Текущий уровень')}
                      </span>
                      <span className="text-sm font-bold text-amber-100">
                        {charLevel}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          {t('xp.ofMax', 'из {max}').replace('{max}', '20')}
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase tracking-[0.16em] text-slate-400 block">
                      {t('xp.label', 'Опыт')}
                    </span>
                    <span className="text-sm font-extrabold font-mono text-amber-100">
                      {xpInfo.isMaxLevel
                        ? `${xpInfo.xp.toLocaleString(numberLocale)} XP`
                        : `${xpInfo.xp.toLocaleString(numberLocale)} / ${xpInfo.nextThreshold.toLocaleString(numberLocale)}`}
                    </span>
                  </div>
                </div>

                <div className="relative h-2.5 rounded-full bg-black/55 border border-amber-500/25 overflow-hidden p-[1px]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-200 shadow-[0_0_10px_rgba(251,191,36,0.5)] transition-all duration-300"
                    style={{ width: `${xpInfo.pct}%` }}
                  />
                </div>

                <div className="relative flex items-center justify-between text-[11px]">
                  <span className="text-slate-300/85">
                    {xpInfo.isMaxLevel
                      ? t('xp.maxReached', 'Достигнут максимальный уровень (20)')
                      : t('xp.toNextLevel', 'До {level} уровня: {remaining} XP')
                          .replace('{level}', String(charLevel + 1))
                          .replace('{remaining}', xpInfo.remaining.toLocaleString(numberLocale))}
                  </span>
                  <span className="font-mono font-bold text-amber-300">
                    {Math.round(xpInfo.pct)}%
                  </span>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = parseInt(xpAddInput, 10);
                  if (!Number.isFinite(val) || val === 0) return;
                  handleAddXp(val);
                }}
                className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-[#141115]/95 via-[#0e0c11]/95 to-[#0a090d]/95 p-4 space-y-3 shadow-[inset_0_1px_0_rgba(251,191,36,0.08)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300/90 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> {t('xp.addXpTitle', 'Добавить опыт')}
                  </span>
                  <span className="text-[10.5px] text-slate-500">
                    {t('xp.quickPick', 'быстрый выбор')}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {[25, 50, 100, 250, 500, 1000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleAddXp(amt)}
                      className="px-2 py-1.5 rounded-lg bg-slate-950/80 hover:bg-amber-500/22 border border-amber-500/25 hover:border-amber-400/75 text-xs font-mono font-bold text-amber-200 hover:text-amber-100 shadow-inner transition-all cursor-pointer"
                    >
                      +{amt}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder={t('xp.customPlaceholder', 'Своё число XP')}
                    value={xpAddInput}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/(?!^)-|[^0-9-]/g, '');
                      setXpAddInput(cleaned);
                    }}
                    className="flex-1 px-3 py-2 rounded-xl bg-black/45 border border-amber-500/28 text-xs font-mono text-amber-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/80 transition-colors"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-gradient-to-b from-amber-500/28 to-amber-700/25 hover:from-amber-400/38 hover:to-amber-600/35 border border-amber-400/75 text-amber-100 font-bold text-xs flex items-center gap-1.5 shrink-0 shadow-[0_0_16px_rgba(245,158,11,0.14)] transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t('xp.grantBtn', 'Начислить')}
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleStepLevel(-1)}
                  disabled={charLevel <= 1}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  {t('xp.minusLevelBtn', '−1 уровень')}
                </button>
                {levelUpMode !== 'manual' ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isSpecial && charLevel >= 20) return;
                      setXpModalOpen(false);
                      setLevelUpWizardTargetXp(null);
                      setLevelUpWizardOpen(true);
                    }}
                    disabled={!isSpecial && charLevel >= 20}
                    className="flex-1 px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400 disabled:bg-slate-800 disabled:border-slate-700 disabled:text-slate-500 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {!isSpecial && charLevel >= 20
                      ? t('xp.maxLevelBtn', 'Максимальный уровень')
                      : t('xp.wizardBtn', 'Мастер повышения ({from} → {to})')
                          .replace('{from}', String(charLevel))
                          .replace('{to}', String(charLevel + 1))}
                  </button>
                ) : (
                  <div className="flex-1 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleStepLevel(1)}
                      disabled={!isSpecial && charLevel >= 20}
                      className="flex-1 px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400 disabled:bg-slate-800 disabled:border-slate-700 disabled:text-slate-500 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {!isSpecial && charLevel >= 20
                        ? t('xp.maxLevelShortBtn', 'Макс. уровень')
                        : t('xp.manualBtn', '+1 вручную ({from} → {to})')
                            .replace('{from}', String(charLevel))
                            .replace('{to}', String(charLevel + 1))}
                    </button>
                    {charLevel < 20 && (
                      <button
                        type="button"
                        onClick={() => {
                          setXpModalOpen(false);
                          setLevelUpWizardTargetXp(null);
                          setLevelUpWizardOpen(true);
                        }}
                        title={t('xp.openWizardTitle', 'Открыть пошаговый мастер повышения уровня')}
                        className="px-2.5 py-2 rounded-xl bg-amber-500/18 hover:bg-amber-500/28 border border-amber-400/60 text-amber-200 font-bold text-xs shrink-0 cursor-pointer"
                      >
                        {t('xp.wizardShortBtn', 'Мастер')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}


      {sheetSubTab === 'spells' && (
        <div className="ud-spells-scope space-y-6 font-serif">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div
              ref={spellAbilityRef}
              className="ud-spell-stat relative bg-slate-900 border border-purple-500/30 rounded-2xl p-4"
            >
              <label className="text-[11px] uppercase tracking-wider text-slate-400 font-serif block mb-1.5">
                {t('sheet.spellcastingAbility', 'Базовая характеристика заклинаний')}
              </label>
              {(() => {
                const options = [
                  { value: 'none', title: t('sheet.spellAbilityNone', 'Нет (не заклинатель)'), sub: t('sheet.spellAbilityNoneSub', 'Заклинания без базовой характеристики') },
                  { value: 'int', title: t('ability.int', 'Интеллект'), sub: t('sheet.spellAbilityIntSub', 'Волшебник, Изобретатель, Мистический рыцарь') },
                  { value: 'wis', title: t('ability.wis', 'Мудрость'), sub: t('sheet.spellAbilityWisSub', 'Жрец, Друид, Следопыт, Монах') },
                  { value: 'cha', title: t('ability.cha', 'Харизма'), sub: t('sheet.spellAbilityChaSub', 'Бард, Колдун, Паладин, Чародей') }
                ];
                const currentOpt = options.find((o) => o.value === spellAbilityKey) || options[0];
                return (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSpellAbilityOpen((prev) => !prev)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-950/80 border border-slate-800 hover:border-purple-500/50 text-left flex items-center justify-between gap-2 transition-all shadow-inner"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-purple-300 truncate">
                          {currentOpt.title}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {currentOpt.sub}
                        </div>
                      </div>
                      <svg
                        className={`w-4 h-4 text-purple-400 shrink-0 transition-transform duration-200 ${
                          spellAbilityOpen ? 'rotate-180' : ''
                        }`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </button>

                    {spellAbilityOpen && (
                      <div className="absolute left-0 right-0 mt-2 bg-slate-900/95 backdrop-blur-xl border border-purple-500/40 rounded-2xl p-1.5 shadow-2xl z-30 space-y-1">
                        {options.map((opt) => {
                          const isSelected = opt.value === spellAbilityKey;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                onUpdateChar({ spellcastingAbility: opt.value });
                                setSpellAbilityOpen(false);
                              }}
                              className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-all ${
                                isSelected
                                  ? 'bg-purple-600/25 border border-purple-400/50 text-purple-200 shadow-sm'
                                  : 'hover:bg-slate-800/80 border border-transparent text-slate-300'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">{opt.title}</div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {opt.sub}
                                </div>
                              </div>
                              {isSelected && <Check className="w-4 h-4 text-purple-300 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="ud-spell-stat bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 flex flex-col items-center justify-center">
              <span className="text-[11px] uppercase tracking-wider text-slate-400">
                {t('sheet.spellSaveDc', 'Сложность спасброска (Сл)')}
              </span>
              <span className="text-3xl font-extrabold text-purple-300 mt-1 font-mono">
                {spellAbilityKey === 'none' ? '—' : spellSaveDC}
              </span>
            </div>

            <div className="ud-spell-stat bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 flex flex-col items-center justify-center">
              <span className="text-[11px] uppercase tracking-wider text-slate-400">
                {t('sheet.spellAttackBonus', 'Бонус атаки заклинанием')}
              </span>
              {spellAbilityKey === 'none' ? (
                <span className="text-3xl font-extrabold text-slate-600 mt-1 font-mono">—</span>
              ) : (
                <button
                  onClick={() => onRoll('Атака заклинанием', `1d20${formatMod(spellAttackBonus)}`)}
                  className="text-3xl font-extrabold text-amber-400 hover:scale-105 transition-transform mt-1 font-mono"
                  title="Бросить атаку заклинанием"
                >
                  {formatMod(spellAttackBonus)}
                </button>
              )}
            </div>
          </div>

          {(() => {
            const matchedSpellClass = findClassEntry(
              classesCatalog,
              activeChar.classId,
              activeChar.className
            );
            const progRow = Array.isArray(matchedSpellClass?.progression)
              ? matchedSpellClass.progression[Math.min(matchedSpellClass.progression.length - 1, Math.max(0, charLevel - 1))]
              : null;
            const cantripsRaw = progRow?.extra?.cantrips;
            const knownRaw = progRow?.extra?.known;
            const cantripsMax =
              cantripsRaw !== undefined && cantripsRaw !== '—' && /^\d+$/.test(String(cantripsRaw).trim())
                ? parseInt(String(cantripsRaw).trim(), 10)
                : null;
            const knownMax =
              knownRaw !== undefined && knownRaw !== '—' && /^\d+$/.test(String(knownRaw).trim())
                ? parseInt(String(knownRaw).trim(), 10)
                : null;

            const classIdLower = String(matchedSpellClass?.id || '').toLowerCase();
            const classNameLower = String(activeChar.className || '').toLowerCase();
            const isFullPrepared =
              ['class_cleric', 'class_druid', 'class_wizard'].includes(classIdLower) ||
              /жрец|друид|волшебн/.test(classNameLower);
            const isHalfPrepared =
              ['class_paladin', 'class_artificer'].includes(classIdLower) ||
              /паладин|изобретат/.test(classNameLower);
            const spellsAllowed =
              knownMax !== null
                ? knownMax
                : isFullPrepared && spellAbilityKey !== 'none'
                ? Math.max(1, spellAbilityMod + charLevel)
                : isHalfPrepared && spellAbilityKey !== 'none'
                ? Math.max(1, spellAbilityMod + Math.floor(charLevel / 2))
                : null;
            const spellsFormulaLabel =
              knownMax !== null
                ? 'известных'
                : isFullPrepared
                ? `подготавливаемых (мод. ${formatMod(spellAbilityMod)} + ур. ${charLevel})`
                : isHalfPrepared
                ? `подготавливаемых (мод. ${formatMod(spellAbilityMod)} + ⌊ур./2⌋)`
                : '';

            const charSpells = Array.isArray(activeChar.spells) ? activeChar.spells : [];
            const cantripsAdded = charSpells.filter((s) => Number(s?.level) === 0).length;
            const leveledAdded = charSpells.filter((s) => (Number(s?.level) || 0) > 0).length;

            if (cantripsMax === null && spellsAllowed === null && charSpells.length === 0) {
              return null;
            }

            return (
              <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-xl bg-slate-950/55 border border-amber-200/20 text-xs">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="text-[11px] uppercase tracking-wider text-amber-200/80 font-semibold">
                    {t('sheet.spellLimitAtLvl', 'Лимит на {n} ур.').replace('{n}', charLevel)}
                    {matchedSpellClass?.name ? ` (${matchedSpellClass.name})` : ''}:
                  </span>
                  <span className="text-slate-200">
                    {t('sheet.cantripsLabel', 'Заговоры')}:{' '}
                    <strong className={`font-mono ${cantripsMax !== null && cantripsAdded > cantripsMax ? 'text-amber-300' : 'text-amber-100'}`}>
                      {cantripsMax !== null ? `${cantripsAdded} / ${cantripsMax}` : cantripsAdded}
                    </strong>
                  </span>
                  <span className="text-slate-200">
                    {t('sheet.spellsLabel', 'Заклинания')}:{' '}
                    <strong className={`font-mono ${spellsAllowed !== null && leveledAdded > spellsAllowed ? 'text-amber-300' : 'text-amber-100'}`}>
                      {spellsAllowed !== null ? `${leveledAdded} / ${spellsAllowed}` : leveledAdded}
                    </strong>
                    {spellsFormulaLabel && (
                      <span className="text-[11px] text-slate-400 ml-1.5">
                        {spellsFormulaLabel}
                      </span>
                    )}
                  </span>
                </div>
              </div>
            );
          })()}

          {isSorcerer && (
            <SorceryPointsPanel
              sorcererLevel={sorcererLevel}
              maxPoints={sorceryPointsMax}
              usedPoints={sorceryPointsUsed}
              currentSlots={currentSlots}
              onSetUsedPoints={handleSetSorceryPointsUsed}
              onCreateSlot={handleCreateSorcerySlot}
              onConvertSlotToPoints={handleConvertSlotToPoints}
            />
          )}

          <div className="ud-ornate bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 sm:p-5 space-y-3">
            {(() => {
              const allLevels = [1, 2, 3, 4, 5, 6, 7, 8, 9];
              const activeLevels = allLevels.filter(
                (lvl) => (Number(currentSlots[lvl]?.max) || 0) > 0
              );
              const hasAnyActive = activeLevels.length > 0;
              const visibleLevels =
                showAllSpellSlots || !hasAnyActive ? allLevels : activeLevels;
              return (
                <>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-400" /> {t('sheet.spellSlots', 'Ячейки заклинаний по кругам')}
                    </h4>
                    <div className="flex items-center gap-2">
                      {hasAnyActive && activeLevels.length < 9 && (
                        <button
                          type="button"
                          onClick={() => setShowAllSpellSlots((v) => !v)}
                          className="px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-[11px] font-semibold text-purple-200 transition-colors"
                        >
                          {showAllSpellSlots
                            ? t('sheet.hideEmptySlots', 'Скрыть пустые')
                            : t('sheet.showAllSlots', 'Настроить все круги (1–9)')}
                        </button>
                      )}
                      {!hasAnyActive && (
                        <span className="text-[11px] text-slate-500">
                          {t('sheet.slotsHint', 'Укажите максимум ячеек и отмечайте потраченные кружки')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className={`ud-slot-grid grid gap-2.5 ${
                      visibleLevels.length === 1
                        ? 'grid-cols-1 sm:grid-cols-2'
                        : visibleLevels.length === 2
                        ? 'grid-cols-1 sm:grid-cols-2'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    }`}
                  >
                    {visibleLevels.map((lvl) => {
                      const slot = currentSlots[lvl] || { max: 0, used: 0 };
                      const max = Number(slot.max) || 0;
                      const used = Number(slot.used) || 0;
                      const bonus = Math.max(0, Math.min(max, Number(slot.bonus) || 0));
                      const baseMax = Math.max(0, max - bonus);
                      return (
                        <div
                          key={lvl}
                          data-has-slots={max > 0 ? 'true' : 'false'}
                          className="ud-slot-card bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="ud-slot-badge px-2 py-0.5 rounded-md bg-purple-950/70 border border-purple-500/30 text-purple-300 font-mono text-xs font-bold">
                              {t('sheet.circleFull', '{n} круг').replace('{n}', lvl)}
                            </span>
                            <div className="flex items-center gap-1 text-[11px] text-slate-400">
                              <span>{t('sheet.maxLabel', 'Макс:')}</span>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={slot.max ?? ''}
                                onFocus={(e) => e.target.select()}
                                onChange={(e) =>
                                  handleSlotMaxChange(lvl, e.target.value.replace(/\D/g, ''))
                                }
                                onBlur={() => {
                                  if (slot.max === '') handleSlotMaxChange(lvl, '0');
                                }}
                                className="w-10 py-0.5 rounded bg-slate-900 border border-slate-700 text-center font-mono text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                              />
                              {bonus > 0 && (
                                <span
                                  className="text-[10px] font-bold text-rose-300/95 whitespace-nowrap"
                                  title={t('sheet.bonusSlotTip', 'Временные доп. ячейки от единиц чародейства (исчезнут после использования или долгого отдыха)')}
                                >
                                  {t('sheet.bonusShort', '(+{n} доп.)').replace('{n}', bonus)}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="ud-slot-pips flex items-center gap-1 flex-wrap justify-end">
                            {max === 0 ? (
                              <span className="text-[11px] text-slate-600 italic">{t('sheet.noneItalic', 'нет')}</span>
                            ) : (
                              Array.from({ length: max }).map((_, idx) => {
                                const isSpent = idx < used;
                                const isBonusPip = bonus > 0 && idx >= baseMax;
                                return (
                                  <button
                                    key={idx}
                                    data-spent={isSpent ? 'true' : 'false'}
                                    data-bonus={isBonusPip ? 'true' : 'false'}
                                    onClick={() => toggleSlotPip(lvl, idx)}
                                    title={
                                      isBonusPip
                                        ? t('sheet.bonusPipTip', 'Доп. ячейка (чародейство) — исчезнет после использования или долгого отдыха')
                                        : isSpent
                                        ? t('sheet.slotSpentTip', 'Ячейка потрачена (нажмите, чтобы восстановить)')
                                        : t('sheet.slotAvailTip', 'Ячейка доступна')
                                    }
                                    className={`ud-slot-pip w-4 h-4 rounded-full border transition-all ${
                                      isBonusPip
                                        ? 'bg-gradient-to-br from-amber-300 to-rose-500 border-amber-200 shadow-sm shadow-rose-500/60 ring-1 ring-amber-400/50'
                                        : isSpent
                                        ? 'bg-slate-800 border-slate-600'
                                        : 'bg-purple-500 border-purple-300 shadow-sm shadow-purple-500/50'
                                    }`}
                                  />
                                );
                              })
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                onClick={() => setSpellLevelFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  spellLevelFilter === 'all'
                    ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {t('sheet.allSpellsFilter', 'Все')} ({spellsList.length})
              </button>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => {
                const count = spellsList.filter((s) => Number(s.level) === lvl).length;
                if (count === 0 && lvl > 3) return null;
                return (
                  <button
                    key={lvl}
                    onClick={() => setSpellLevelFilter(lvl)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all shrink-0 ${
                      spellLevelFilter === lvl
                        ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {lvl === 0
                      ? t('sheet.cantripsLabel', 'Заговоры')
                      : t('sheet.circleShort', '{n} кр.').replace('{n}', lvl)}{' '}
                    ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div
                className="flex items-center gap-0.5 bg-slate-950/90 border border-slate-800 rounded-xl p-0.5"
                role="group"
                aria-label={t('sheet.spellViewAria', 'Вид отображения заклинаний')}
              >
                {[
                  { id: 'detailed', label: t('sheet.spellViewCards', 'Карточки'), Icon: LayoutList, title: t('sheet.spellViewCards', 'Карточки') },
                  { id: 'list', label: t('sheet.spellViewList', 'Список'), Icon: List, title: t('sheet.spellViewList', 'Список') },
                  { id: 'tile', label: t('sheet.spellViewTile', 'Плитка'), Icon: LayoutGrid, title: t('sheet.spellViewTile', 'Плитка') }
                ].map(({ id, label, Icon, title }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSpellViewMode(id)}
                    title={title}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                      spellViewMode === id
                        ? 'bg-purple-500/25 border border-purple-400/60 text-purple-200'
                        : 'border border-transparent text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onOpenGrimoire?.()}
                className="ud-open-grimoire-btn px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/70 text-amber-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                title={t('sheet.openGrimoireTip', 'Открыть единый Гримуар заклинаний в Компендиуме')}
              >
                <BookOpen className="w-4 h-4" /> {t('sheet.openGrimoire', 'Открыть Гримуар')}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (showAddSpell && editingSpellId) {
                    resetSpellForm();
                  } else if (showAddSpell) {
                    setShowAddSpell(false);
                  } else {
                    resetSpellForm();
                    setShowAddSpell(true);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400 text-purple-200 font-bold text-xs flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-4 h-4" /> {t('sheet.addSpell', 'Добавить заклинание')}
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={spellSearchQuery}
                onChange={(e) => setSpellSearchQuery(e.target.value)}
                placeholder={t('sheet.searchSpellsPlaceholder', 'Поиск заклинаний по названию или описанию...')}
                className="w-full pl-8 pr-8 py-2 rounded-xl bg-slate-950/90 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-purple-400 transition-colors"
              />
              {spellSearchQuery && (
                <button
                  type="button"
                  onClick={() => setSpellSearchQuery('')}
                  aria-label={t('common.clearSearch', 'Очистить поиск')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
              <FantasySelect
                accent="purple"
                value={spellSchoolFilter}
                onChange={setSpellSchoolFilter}
                title="Школа магии"
                triggerClassName="py-2 rounded-xl min-w-[140px]"
                options={[
                  { value: 'all', label: 'Все школы' },
                  ...SPELL_SCHOOLS.map((sc) => ({ value: sc, label: sc }))
                ]}
              />

              <FantasySelect
                accent="purple"
                value={spellTagFilter}
                onChange={setSpellTagFilter}
                title="Фильтр свойств"
                triggerClassName="py-2 rounded-xl min-w-[145px]"
                align="right"
                options={[
                  { value: 'all', label: 'Все свойства' },
                  { value: 'prepared', label: 'Подготовленные' },
                  { value: 'concentration', label: 'Концентрация' },
                  { value: 'ritual', label: 'Ритуал' }
                ]}
              />

              {(spellSearchQuery.trim() || spellSchoolFilter !== 'all' || spellTagFilter !== 'all' || spellLevelFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSpellSearchQuery('');
                    setSpellSchoolFilter('all');
                    setSpellTagFilter('all');
                    setSpellLevelFilter('all');
                  }}
                  title="Сбросить фильтры"
                  className="px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 hover:text-white flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Сброс</span>
                </button>
              )}
            </div>
          </div>

          {showAddSpell && (
            <form
              ref={spellFormRef}
              onSubmit={handleAddSpell}
              className="ud-ornate bg-slate-900 border border-purple-500/40 rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-purple-300">
                  {editingSpellId
                    ? t('sheet.editSpell', 'Редактировать заклинание')
                    : t('sheet.newSpellTitle', 'Новое заклинание / Заговор')}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    resetSpellForm();
                    setShowAddSpell(false);
                  }}
                  className="p-1 text-slate-400 hover:text-white"
                  aria-label={t('common.close', 'Закрыть')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  placeholder={t('sheet.spellNamePh', 'Название (Щит, Лечащее слово...)')}
                  value={newSpell.name}
                  onChange={(e) => setNewSpell({ ...newSpell, name: e.target.value })}
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
                <FantasySelect
                  title={t('sheet.spellLevelAria', 'Круг заклинания')}
                  accent="purple"
                  value={Number(newSpell.level) || 0}
                  onChange={(val) => setNewSpell({ ...newSpell, level: Number(val) })}
                  options={[
                    { value: 0, label: t('sheet.circleCantripOpt', '0 круг (Заговор)') },
                    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => ({
                      value: l,
                      label: t('sheet.circleFull', '{n} круг').replace('{n}', l)
                    }))
                  ]}
                  className="w-full"
                  triggerClassName="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
                <FantasySelect
                  title={t('sheet.spellSchoolAria', 'Школа магии')}
                  accent="purple"
                  value={newSpell.school}
                  onChange={(val) => setNewSpell({ ...newSpell, school: val })}
                  options={SPELL_SCHOOLS.map((sc) => ({ value: sc, label: sc }))}
                  className="w-full"
                  triggerClassName="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder={t('sheet.spellTimePh', 'Время (1 действие)')}
                  value={newSpell.castingTime}
                  onChange={(e) => setNewSpell({ ...newSpell, castingTime: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
                <input
                  type="text"
                  placeholder={t('sheet.spellRangePh', 'Дистанция / Площадь (60 фт.)')}
                  value={newSpell.range}
                  onChange={(e) => setNewSpell({ ...newSpell, range: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
                <input
                  type="text"
                  placeholder={t('sheet.spellCompPh', 'Компоненты (В, С, М)')}
                  value={newSpell.components}
                  onChange={(e) => setNewSpell({ ...newSpell, components: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
                <input
                  type="text"
                  placeholder="Длительность (Мгновенная)"
                  value={newSpell.duration}
                  onChange={(e) => setNewSpell({ ...newSpell, duration: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <input
                  type="text"
                  placeholder="Кубики урона/лечения (напр. 3d8)"
                  value={newSpell.damageDice}
                  onChange={(e) => setNewSpell({ ...newSpell, damageDice: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono focus:outline-none focus:border-purple-500"
                />
                <FantasySelect
                  title="Тип урона или стихия"
                  accent="purple"
                  value={newSpell.damageType}
                  onChange={(val) => setNewSpell({ ...newSpell, damageType: val })}
                  options={[
                    { value: '', label: 'Тип урона: авто / без урона' },
                    ...DAMAGE_TYPES.map((dt) => ({ value: dt, label: dt })),
                    { value: 'Лечение', label: 'Лечение' }
                  ]}
                  className="w-full"
                  triggerClassName="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newSpell.isAttack}
                    onChange={(e) => setNewSpell({ ...newSpell, isAttack: e.target.checked })}
                    className="accent-purple-500"
                  />
                  Требует бросок атаки заклинанием
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newSpell.concentration}
                    onChange={(e) => setNewSpell({ ...newSpell, concentration: e.target.checked })}
                    className="accent-amber-500"
                  />
                  Концентрация (К)
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(newSpell.ritual)}
                    onChange={(e) => setNewSpell({ ...newSpell, ritual: e.target.checked })}
                    className="accent-sky-500"
                  />
                  Ритуал (Р)
                </label>
              </div>

              <textarea
                rows={4}
                placeholder="Описание эффекта заклинания, спасброски и масштабирование на высоких кругах..."
                value={newSpell.description}
                onChange={(e) => setNewSpell({ ...newSpell, description: e.target.value })}
                className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-purple-500"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetSpellForm();
                    setShowAddSpell(false);
                  }}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400 text-purple-200 font-bold text-xs transition-colors"
                >
                  {editingSpellId ? 'Сохранить изменения' : 'Сохранить в гримуар'}
                </button>
              </div>
            </form>
          )}

          {(() => {
            const q = spellSearchQuery.trim().toLowerCase();
            const visibleSpells = spellsList
              .filter((s) => {
                if (spellLevelFilter !== 'all' && Number(s.level) !== Number(spellLevelFilter)) {
                  return false;
                }
                if (spellSchoolFilter !== 'all' && String(s.school || '') !== spellSchoolFilter) {
                  return false;
                }
                if (spellTagFilter === 'prepared' && !s.prepared && Number(s.level) !== 0) {
                  return false;
                }
                if (spellTagFilter === 'concentration' && !s.concentration) {
                  return false;
                }
                if (spellTagFilter === 'ritual' && !s.ritual) {
                  return false;
                }
                if (q) {
                  const hay = [s.name, s.school, s.description, s.components, s.damageType]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                  if (!hay.includes(q)) return false;
                }
                return true;
              })
              .sort((a, b) => (Number(a.level) || 0) - (Number(b.level) || 0));

            if (visibleSpells.length === 0) {
              return (
                <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
                  {t('sheet.emptySpellsFilter', 'В этом фильтре пока нет заклинаний. Откройте Гримуар или создайте своё заклинание.')}
                </div>
              );
            }

            if (spellViewMode === 'list') {
              return (
                <div className="space-y-1.5">
                  {visibleSpells.map((sp) => {
                    const lvl = Number(sp.level) || 0;
                    const editable = isCustomSpell(sp);
                    const isExpanded = Boolean(expandedSpellIds[sp.id]);
                    const elemLabel = inferSpellDamageType(sp);
                    const elemStyle = elemLabel
                      ? getBreakdownSegmentStyle(elemLabel, elemLabel === 'Лечение' ? 'heal' : 'element')
                      : null;
                    return (
                      <div
                        key={sp.id}
                        className={`ud-spell-card bg-slate-900/90 border rounded-xl transition-all ${
                          sp.prepared || lvl === 0
                            ? 'border-purple-500/30'
                            : 'border-slate-800 opacity-75'
                        }`}
                      >
                        <div className="flex items-center gap-2 px-3 py-2">
                          {lvl > 0 ? (
                            <button
                              type="button"
                              onClick={() => toggleSpellPrepared(sp.id)}
                              title={sp.prepared ? 'Подготовлено' : 'Не подготовлено'}
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                                sp.prepared
                                  ? 'bg-purple-500 border-purple-300 text-white'
                                  : 'border-slate-600 hover:border-purple-400'
                              }`}
                            >
                              {sp.prepared && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </button>
                          ) : (
                            <span className="w-4 h-4 rounded-full bg-purple-500/20 border border-purple-400/40 text-purple-300 text-[9px] font-bold flex items-center justify-center shrink-0">
                              0
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => toggleSpellExpanded(sp.id)}
                            className="flex-1 min-w-0 flex items-center gap-2 text-left flex-wrap"
                          >
                            <span className="font-bold text-xs sm:text-sm text-purple-200 truncate">
                              {sp.name}
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {lvl === 0 ? 'Заговор' : `${lvl} кр.`} · {sp.school}
                            </span>
                            {sp.concentration && (
                              <span className="px-1 py-0.2 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[9px] font-mono">
                                К
                              </span>
                            )}
                            {sp.ritual && (
                              <span className="px-1 py-0.2 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[9px] font-mono">
                                Р
                              </span>
                            )}
                            {sp.damageDice && (
                              <span className="text-[11px] font-mono font-bold text-amber-300 shrink-0">
                                {sp.damageDice}
                              </span>
                            )}
                            {elemLabel && elemStyle && (
                              <span
                                className={`px-1.5 py-0.5 rounded border text-[9px] font-bold leading-none shrink-0 ${elemStyle.badge}`}
                              >
                                {elemLabel}
                              </span>
                            )}
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 text-slate-500 shrink-0 ml-auto" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0 ml-auto" />
                            )}
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCastSpell(sp)}
                              className="ud-cast-btn px-2.5 py-1 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-[11px] flex items-center gap-1"
                              title="Сотворить"
                            >
                              <Flame className="w-3 h-3 text-amber-300" />
                              <span className="hidden sm:inline">Сотворить</span>
                            </button>
                            {editable && (
                              <button
                                type="button"
                                onClick={() => openEditSpell(sp)}
                                className="p-1.5 text-slate-400 hover:text-amber-300"
                                title="Редактировать своё заклинание"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeSpell(sp.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-400"
                              title="Удалить заклинание"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="px-3 pb-3 pt-1 border-t border-slate-800/70 space-y-2">
                            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400">
                              <span>Время: <strong className="text-slate-200 font-normal">{sp.castingTime}</strong></span>
                              <span>Дист.: <strong className="text-slate-200 font-normal">{sp.range}</strong></span>
                              <span>Комп.: <strong className="text-slate-200 font-normal">{sp.components}</strong></span>
                              <span>Длит.: <strong className="text-slate-200 font-normal">{sp.duration}</strong></span>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                              <DiceFormulaText
                                text={sp.description}
                                onRoll={onRoll}
                                rollLabel={sp.name}
                              />
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            }

            if (spellViewMode === 'tile') {
              return (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 items-stretch">
                  {visibleSpells.map((sp) => {
                    const lvl = Number(sp.level) || 0;
                    const editable = isCustomSpell(sp);
                    const isExpanded = Boolean(expandedSpellIds[sp.id]);
                    const elemLabel = inferSpellDamageType(sp);
                    const elemStyle = elemLabel
                      ? getBreakdownSegmentStyle(elemLabel, elemLabel === 'Лечение' ? 'heal' : 'element')
                      : null;
                    return (
                      <div
                        key={sp.id}
                        className={`ud-spell-card bg-slate-900 border rounded-xl p-3 flex flex-col gap-2 h-full min-h-[144px] transition-all ${
                          sp.prepared || lvl === 0
                            ? 'border-purple-500/35'
                            : 'border-slate-800 opacity-75'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1.5 min-h-[22px] shrink-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {lvl > 0 && (
                              <button
                                type="button"
                                onClick={() => toggleSpellPrepared(sp.id)}
                                title={sp.prepared ? 'Подготовлено' : 'Не подготовлено'}
                                className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                                  sp.prepared
                                    ? 'bg-purple-500 border-purple-300 text-white'
                                    : 'border-slate-600 hover:border-purple-400'
                                }`}
                              >
                                {sp.prepared && <Check className="w-2 h-2 stroke-[3]" />}
                              </button>
                            )}
                            <span className="text-[10px] font-mono text-slate-400 truncate">
                              {lvl === 0 ? 'Заговор' : `${lvl} круг`}
                            </span>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            {editable && (
                              <button
                                type="button"
                                onClick={() => openEditSpell(sp)}
                                className="p-1 text-slate-400 hover:text-amber-300"
                                title="Редактировать своё заклинание"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeSpell(sp.id)}
                              className="p-1 text-slate-500 hover:text-rose-400"
                              title="Удалить"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleSpellExpanded(sp.id)}
                          className="w-full text-left flex flex-col gap-1.5 flex-1"
                        >
                          <h5 className="font-bold text-xs text-purple-200 leading-snug line-clamp-2 h-[2.15rem] overflow-hidden">
                            {sp.name}
                          </h5>
                          <div className="flex flex-wrap items-center gap-1 min-h-[18px]">
                            {sp.concentration && (
                              <span className="px-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[9px] font-mono">
                                К
                              </span>
                            )}
                            {sp.ritual && (
                              <span className="px-1 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[9px] font-mono">
                                Р
                              </span>
                            )}
                            {sp.damageDice && (
                              <span className="text-[10px] font-mono font-bold text-amber-300">
                                {sp.damageDice}
                              </span>
                            )}
                            {elemLabel && elemStyle && (
                              <span
                                className={`px-1 py-0.2 rounded border text-[9px] font-bold leading-tight ${elemStyle.badge}`}
                              >
                                {elemLabel}
                              </span>
                            )}
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="pt-1.5 border-t border-slate-800/70 space-y-1">
                            <div className="text-[10px] text-slate-400">
                              {sp.castingTime} · {sp.range}
                            </div>
                            <p className="text-[11px] text-slate-300 leading-relaxed whitespace-pre-line">
                              <DiceFormulaText
                                text={sp.description}
                                onRoll={onRoll}
                                rollLabel={sp.name}
                              />
                            </p>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => handleCastSpell(sp)}
                          className="ud-cast-btn mt-auto w-full py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-[11px] flex items-center justify-center gap-1 shrink-0"
                        >
                          <Flame className="w-3 h-3 text-amber-300" /> Сотворить
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            }

            // detailed ('Как сейчас') — masonry columns remove empty voids under shorter cards
            return (
              <div className="columns-1 md:columns-2 gap-4">
                {visibleSpells.map((sp) => {
                  const lvl = Number(sp.level) || 0;
                  const editable = isCustomSpell(sp);
                  return (
                    <div
                      key={sp.id}
                      className={`ud-spell-card break-inside-avoid mb-4 bg-slate-900 border rounded-2xl p-4 space-y-3 transition-all ${
                        sp.prepared || lvl === 0
                          ? 'border-purple-500/35'
                          : 'border-slate-800 opacity-75'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {lvl > 0 && (
                              <button
                                onClick={() => toggleSpellPrepared(sp.id)}
                                title={sp.prepared ? 'Подготовлено' : 'Не подготовлено'}
                                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                                  sp.prepared
                                    ? 'bg-purple-500 border-purple-300 text-white'
                                    : 'border-slate-600 hover:border-purple-400'
                                }`}
                              >
                                {sp.prepared && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                              </button>
                            )}
                            <div>
                              <h5 className="font-bold text-sm text-purple-200 flex items-center gap-1.5 flex-wrap">
                                {sp.name}
                                {sp.concentration && (
                                  <span
                                    className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-mono"
                                    title="Требует концентрации"
                                  >
                                    К
                                  </span>
                                )}
                                {sp.ritual && (
                                  <span
                                    className="px-1.5 py-0.2 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[10px] font-mono"
                                    title="Можно сотворить как ритуал"
                                  >
                                    Р
                                  </span>
                                )}
                                {sp.castFreeByDefault && lvl > 0 && (
                                  <span
                                    className="px-1.5 py-0.2 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-semibold"
                                    title="Сотворяется без траты ячеек (классовая способность / черта)"
                                  >
                                    Способ.
                                  </span>
                                )}
                              </h5>
                              <span className="text-[11px] text-slate-400">
                                {lvl === 0 ? 'Заговор' : `${lvl} круг`} • {sp.school}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => handleCastSpell(sp)}
                              className="ud-cast-btn px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                              title={
                                lvl > 0
                                  ? 'Выбрать круг ячейки и сотворить заклинание'
                                  : 'Сотворить заговор'
                              }
                            >
                              <Flame className="w-3.5 h-3.5 text-amber-300" /> Сотворить
                            </button>

                            {editable && (
                              <button
                                type="button"
                                onClick={() => openEditSpell(sp)}
                                className="p-1.5 text-slate-400 hover:text-amber-300"
                                title="Редактировать своё заклинание"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}

                            <button
                              onClick={() => removeSpell(sp.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-400"
                              title="Удалить заклинание"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-slate-950/70 p-2 rounded-xl border border-slate-800/80 text-slate-300">
                          <div>
                            <span className="text-slate-500">Время:</span> {sp.castingTime}
                          </div>
                          <div>
                            <span className="text-slate-500">Дистанция:</span> {sp.range}
                          </div>
                          <div>
                            <span className="text-slate-500">Комп.:</span> {sp.components}
                          </div>
                          <div>
                            <span className="text-slate-500">Длит.:</span> {sp.duration}
                          </div>
                        </div>

                        {sp.damageDice && (
                          <div className="text-xs font-mono text-amber-300 flex flex-wrap items-center gap-1.5">
                            <span>
                              Эффект / Урон: <span className="font-bold">{sp.damageDice}</span>
                            </span>
                            {(() => {
                              const elemLabel = inferSpellDamageType(sp);
                              if (!elemLabel) return null;
                              const elemStyle = getBreakdownSegmentStyle(
                                elemLabel,
                                elemLabel === 'Лечение' ? 'heal' : 'element'
                              );
                              return (
                                <span
                                  className={`px-1.5 py-0.5 rounded border text-[10px] font-sans font-bold leading-none ${elemStyle.badge}`}
                                >
                                  {elemLabel}
                                </span>
                              );
                            })()}
                            {sp.isAttack && spellAbilityKey !== 'none' && (
                              <span className="text-slate-400">
                                (Атака {formatMod(spellAttackBonus)})
                              </span>
                            )}
                          </div>
                        )}

                        <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                          <DiceFormulaText
                            text={sp.description}
                            onRoll={onRoll}
                            rollLabel={sp.name}
                          />
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}


          {castingSpell && (
            <CastSpellModal
              key={castingSpell.id}
              spell={castingSpell}
              onClose={() => setCastingSpell(null)}
              currentSlots={currentSlots}
              charLevel={charLevel}
              spellAbilityKey={spellAbilityKey}
              spellAbilityMod={spellAbilityMod}
              spellAttackBonus={spellAttackBonus}
              spellSaveDC={spellSaveDC}
              charismaMod={getModifier(activeChar?.stats?.cha)}
              isSorcerer={isSorcerer}
              sorcererLevel={sorcererLevel}
              sorceryPointsMax={sorceryPointsMax}
              sorceryPointsRemaining={sorceryPointsRemaining}
              onSpendSlot={spendSpellSlot}
              onSpendSorceryPoints={handleSpendSorceryPoints}
              onCreateSorcerySlot={handleCreateSorcerySlot}
              onToggleSpellFreeCast={handleToggleSpellFreeCast}
              onRoll={onRoll}
              showToast={showToast}
            />
          )}
        </div>
      )}

      {sheetSubTab === 'summons' && (
        <CharacterSummonsSection
          summons={activeChar.summons || []}
          onChangeSummons={(nextSummons) => onUpdateChar({ summons: nextSummons })}
          onRoll={onRoll}
          showToast={showToast}
        />
      )}

      {sheetSubTab === 'inventory' && (
        <CharacterInventoryTab
          activeChar={activeChar}
          carryCapacity={carryCapacity}
          pushDragLift={pushDragLift}
          dailyFoodWater={dailyFoodWater}
          creatureSize={creatureSize}
          onUpdateChar={onUpdateChar}
          onRoll={onRoll}
          showToast={showToast}
        />
      )}

      {sheetSubTab === 'story' && (
        <div className="ud-story-scope ud-tab-reveal space-y-5 font-serif">
          <div className="ud-ornate bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <User className="w-4 h-4" /> {t('sheet.bioAppearanceTitle', 'Описание внешности персонажа')}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { key: 'age', label: t('sheet.bioAge', 'Возраст'), placeholder: t('sheet.bioAgePh', '28 лет') },
                { key: 'height', label: t('sheet.bioHeight', 'Рост'), placeholder: t('sheet.bioHeightPh', '182 см') },
                { key: 'weight', label: t('sheet.bioWeight', 'Вес'), placeholder: t('sheet.bioWeightPh', '80 кг') },
                { key: 'eyes', label: t('sheet.bioEyes', 'Цвет глаз'), placeholder: t('sheet.bioEyesPh', 'Серые') },
                { key: 'skin', label: t('sheet.bioSkin', 'Кожа'), placeholder: t('sheet.bioSkinPh', 'Смуглая') },
                { key: 'hair', label: t('sheet.bioHair', 'Волосы'), placeholder: t('sheet.bioHairPh', 'Чёрные') }
              ].map((field) => (
                <div
                  key={field.key}
                  className="ud-story-tile bg-slate-950/75 border border-slate-800/85 rounded-xl p-2.5"
                >
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">
                    {field.label}
                  </label>
                  <input
                    type="text"
                    placeholder={field.placeholder}
                    value={activeChar.appearance?.[field.key] || ''}
                    onChange={(e) =>
                      onUpdateChar({
                        appearance: {
                          ...(activeChar.appearance || {}),
                          [field.key]: e.target.value
                        }
                      })
                    }
                    className="w-full bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="ud-ornate bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 space-y-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-amber-400 block mb-1.5">
                  {t('sheet.bioOtherProfs', 'Прочие владения (Доспехи, Оружие, Инструменты)')}
                </label>
                <RichCharacterTextBlock
                  key={`${activeChar.id}_otherProficiencies`}
                  value={activeChar.otherProficiencies || ''}
                  onChange={(val) => onUpdateChar({ otherProficiencies: val })}
                  placeholder={t('sheet.bioOtherProfsPh', 'Владение инструментами кузнеца, воровскими инструментами, щитами...')}
                  minHeight={88}
                  onRoll={onRoll}
                  rollLabel={t('sheet.bioOtherProfsRoll', 'Прочие владения')}
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-amber-400 block mb-1.5">
                  {t('sheet.bioLanguages', 'Языки')}
                </label>
                <input
                  type="text"
                  placeholder={t('sheet.bioLanguagesPh', 'Общий, Эльфийский, Дварфийский...')}
                  value={activeChar.languages || ''}
                  onChange={(e) => onUpdateChar({ languages: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800/85 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="ud-ornate bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 space-y-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-amber-400 block mb-1.5">
                  {t('sheet.bioAllies', 'Союзники и Организации')}
                </label>
                <RichCharacterTextBlock
                  key={`${activeChar.id}_allies`}
                  value={activeChar.allies || ''}
                  onChange={(val) => onUpdateChar({ allies: val })}
                  placeholder={t('sheet.bioAlliesPh', 'Гильдии, ордена, покровители, верные спутники...')}
                  minHeight={72}
                  onRoll={onRoll}
                  rollLabel={t('sheet.bioAlliesRoll', 'Союзники и Организации')}
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-amber-400 block mb-1.5">
                  {t('sheet.bioGoals', 'Цели и Задачи')}
                </label>
                <RichCharacterTextBlock
                  key={`${activeChar.id}_goals`}
                  value={activeChar.goals || ''}
                  onChange={(val) => onUpdateChar({ goals: val })}
                  placeholder={t('sheet.bioGoalsPh', 'Личные квесты, долгосрочные амбиции и текущие задачи...')}
                  minHeight={72}
                  onRoll={onRoll}
                  rollLabel={t('sheet.bioGoalsRoll', 'Цели и Задачи')}
                />
              </div>
            </div>
          </div>

          <div className="ud-ornate bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Scroll className="w-4 h-4" /> {t('sheet.bioBackstory', 'История персонажа (Предыстория и Биография)')}
            </h3>
            <RichCharacterTextBlock
              key={`${activeChar.id}_backstory`}
              value={activeChar.backstory || ''}
              onChange={(val) => onUpdateChar({ backstory: val })}
              placeholder={t('sheet.bioBackstoryPh', 'Напишите историю жизни вашего героя, его прошлое, поворотные события и причину, по которой он отправился в путь...')}
              minHeight={200}
              onRoll={onRoll}
              rollLabel={t('sheet.bioBackstoryRoll', 'История персонажа')}
            />
          </div>

          <div className="ud-ornate ud-feats-panel bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Award className="w-4 h-4" /> {t('sheet.bioFeats', 'Черты')}
              </h3>
              {Array.isArray(activeChar.featList) && activeChar.featList.length > 0 && (
                <span className="text-[11px] font-mono text-amber-200/75">
                  {activeChar.featList.length}
                </span>
              )}
            </div>

            {Array.isArray(activeChar.featList) && activeChar.featList.length > 0 && (
              <div className="space-y-2">
                {activeChar.featList.map((feat, fIdx) => {
                  const featKey = String(feat?.id || `${feat?.name || 'feat'}_${fIdx}`);
                  const isExpanded = Boolean(expandedFeatIds[featKey]);
                  const hasPrereq = feat?.prerequisite && feat.prerequisite !== 'Нет' && feat.prerequisite !== '—';
                  const benefits = Array.isArray(feat?.benefits) ? feat.benefits : [];
                  return (
                    <div
                      key={featKey}
                      className="rounded-xl border border-amber-400/25 bg-slate-950/55 overflow-hidden transition-colors hover:border-amber-400/45"
                    >
                      <div className="flex items-start justify-between gap-2 px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedFeatIds((prev) => ({
                              ...prev,
                              [featKey]: !prev[featKey]
                            }))
                          }
                          className="flex-1 min-w-0 text-left cursor-pointer space-y-0.5"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-amber-200 leading-snug">
                              {feat.name}
                            </span>
                            {(feat.category || feat.source) && (
                              <span className="text-[10.5px] text-slate-400">
                                {[feat.category, feat.source].filter(Boolean).join(' · ')}
                              </span>
                            )}
                          </div>
                          {!isExpanded && feat.summary && (
                            <p className="text-xs text-slate-300/85 line-clamp-2 leading-relaxed">
                              {feat.summary}
                            </p>
                          )}
                        </button>
                        <div className="flex items-center gap-1 shrink-0 pt-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedFeatIds((prev) => ({
                                ...prev,
                                [featKey]: !prev[featKey]
                              }))
                            }
                            className="p-1 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-slate-800/70 transition-colors cursor-pointer"
                            title={isExpanded ? t('sheet.bioFeatCollapse', 'Свернуть') : t('sheet.bioFeatExpand', 'Развернуть')}
                            aria-label={isExpanded ? t('sheet.bioFeatCollapseAria', 'Свернуть черту') : t('sheet.bioFeatExpandAria', 'Развернуть черту')}
                          >
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = activeChar.featList.filter((_, idx) => idx !== fIdx);
                              onUpdateChar({ featList: next });
                            }}
                            className="p-1 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-rose-950/40 transition-colors cursor-pointer"
                            title={t('sheet.bioFeatDelete', 'Удалить черту')}
                            aria-label={`${t('sheet.bioFeatDelete', 'Удалить черту')} ${feat.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="px-3 pb-3 pt-1 border-t border-amber-500/15 space-y-2 text-xs text-slate-200/90 leading-relaxed">
                          {hasPrereq && (
                            <p className="text-[11px] text-rose-300/90">
                              <span className="font-semibold">{t('sheet.bioFeatReq', 'Требование:')}</span> {feat.prerequisite}
                            </p>
                          )}
                          {feat.description && (
                            <p className="text-slate-300/90">{feat.description}</p>
                          )}
                          {benefits.length > 0 && (
                            <ul className="list-disc pl-4 space-y-1 text-slate-200/90">
                              {benefits.map((b, bIdx) => (
                                <li key={`${featKey}_b_${bIdx}`}>{b}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <RichCharacterTextBlock
              key={`${activeChar.id}_feats`}
              value={activeChar.feats || ''}
              onChange={(val) => onUpdateChar({ feats: val })}
              placeholder={
                Array.isArray(activeChar.featList) && activeChar.featList.length > 0
                  ? t('sheet.bioFeatsPhWithList', 'Дополнительные заметки по чертам персонажа...')
                  : t('sheet.bioFeatsPhEmpty', 'Перечислите выбранные черты персонажа или добавьте их из раздела «Черты» в Компендиуме...')
              }
              minHeight={Array.isArray(activeChar.featList) && activeChar.featList.length > 0 ? 90 : 130}
              onRoll={onRoll}
              rollLabel={t('sheet.bioFeats', 'Черты')}
            />
          </div>

          <div className="ud-ornate bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Edit3 className="w-4 h-4" /> {t('sheet.bioNotes', 'Заметки')}
            </h3>
            <RichCharacterTextBlock
              key={`${activeChar.id}_notes`}
              value={activeChar.notes || ''}
              onChange={(val) => onUpdateChar({ notes: val })}
              placeholder={t('sheet.bioNotesPh', 'Личные заметки по кампании, имена встреченных персонажей, подсказки, зацепки и важные мелочи...')}
              minHeight={160}
              onRoll={onRoll}
              rollLabel={t('sheet.bioNotesRoll', 'Заметки')}
            />
          </div>
        </div>
      )}

      {sheetSubTab === 'main' && (() => {
        const isTwoColAbilities = abilitiesLayout === 'double';
        const doubleColLeft = ['str', 'dex', 'con'];
        const doubleColRight = ['int', 'wis', 'cha'];

        const renderCompactAbilityBlock = (ab) => {
          const score = activeChar.stats?.[ab.key] ?? 10;
          const mod = getModifier(score);
          const isSaveProf = Boolean(activeChar.saveProfs?.[ab.key]);
          const saveTotal = mod + (isSaveProf ? profBonus : 0);
          const linkedSkills = SKILLS.filter((sk) => sk.ability === ab.key);

          return (
            <div key={ab.key} className="p-3 space-y-1.5">
              <div className="ud-ability-medallion bg-slate-950/90 border border-slate-800/90 rounded-xl px-3 py-2.5 min-h-[106px] flex flex-col items-center justify-center text-center">
                <span className="ud-ability-label text-[10px] font-bold tracking-wider text-slate-400 uppercase leading-tight">
                  {t(`ability.${ab.key}`, ab.label)}
                </span>

                <button
                  onClick={() => onRoll(`Проверка: ${ab.label}`, `1d20${formatMod(mod)}`)}
                  className="ud-ability-mod-btn my-1 text-2xl font-extrabold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer font-mono leading-none"
                  title={`Бросить проверку: ${ab.label}`}
                >
                  {formatMod(mod)}
                </button>

                <div className="ud-ability-score-wrap flex items-center justify-center">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={activeChar.stats?.[ab.key] ?? ''}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => handleStatChange(ab.key, e.target.value.replace(/\D/g, ''))}
                    onBlur={() => {
                      if (activeChar.stats?.[ab.key] === '') handleStatChange(ab.key, '10');
                    }}
                    className="ud-ability-score-input w-14 py-0.5 rounded-lg bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 text-center text-xs font-mono text-slate-300 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="ud-save-row flex items-center justify-between px-2 py-1 rounded-xl bg-slate-950/80 border border-slate-800/80">
                <button
                  type="button"
                  onClick={() => toggleSaveProf(ab.key)}
                  className="group/prof w-4 h-4 flex items-center justify-center shrink-0 transition-transform active:scale-90"
                  title={isSaveProf ? 'Владение спасброском (нажмите, чтобы снять)' : 'Владение спасброском'}
                >
                  <ProficiencyDiamondIcon level={isSaveProf ? 1 : 0} />
                </button>
                <span className="ud-save-label text-[11px] font-semibold text-slate-300 flex-1 ml-1.5 truncate">
                  {t('sheet.savingThrow', 'Спасбросок')}
                </span>
                <button
                  onClick={() => onRoll(`Спасбросок: ${ab.label}`, `1d20${formatMod(saveTotal)}`)}
                  className="ud-save-roll-btn font-mono text-[11px] font-bold text-amber-400 hover:underline ml-1.5 shrink-0"
                >
                  {formatMod(saveTotal)}
                </button>
              </div>

              {linkedSkills.length > 0 && (
                <div className="space-y-1">
                  {linkedSkills.map((sk) => {
                    const profLevel = activeChar.skillProfs?.[sk.key]
                      ? Number(activeChar.skillProfs[sk.key])
                      : 0;
                    const total = mod + profLevel * profBonus;

                    return (
                      <div
                        key={sk.key}
                        className="ud-skill-row flex items-center justify-between px-2 py-1 rounded-lg"
                      >
                        <button
                          type="button"
                          onClick={() => cycleSkillProf(sk.key)}
                          title={
                            profLevel === 2
                              ? 'Компетентность (×2 к бонусу мастерства)'
                              : profLevel === 1
                              ? 'Владение навыком (нажмите для компетентности ×2)'
                              : 'Нет владения (нажмите: Нет → Владение → Компетентность)'
                          }
                          className="group/prof w-4 h-4 flex items-center justify-center shrink-0 transition-transform active:scale-90"
                        >
                          <ProficiencyDiamondIcon level={profLevel} />
                        </button>

                        <span className="ud-skill-label text-[11.5px] text-slate-200 flex-1 ml-1.5 leading-tight">
                          {t(`skill.${sk.key}`, sk.label)}
                        </span>

                        <button
                          onClick={() => onRoll(`Навык: ${sk.label}`, `1d20${formatMod(total)}`)}
                          className="ud-skill-roll-btn px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] font-bold text-amber-400 hover:border-amber-500 ml-1.5 shrink-0"
                        >
                          {formatMod(total)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        };

        const renderAbilityOrnamentH = (key) => {
          const patId = `ud_ab_pat_h_${key}`;
          return (
            <div
              key={key}
              aria-hidden="true"
              className="w-full h-[11px] border-y border-amber-400/55 bg-amber-500/[0.04] select-none pointer-events-none overflow-hidden"
            >
              <svg className="w-full h-full block" aria-hidden="true">
                <defs>
                  <pattern id={patId} width="18" height="9" patternUnits="userSpaceOnUse">
                    <path
                      d="M0 4.5 L4.5 1.1 L9 4.5 L13.5 7.9 L18 4.5"
                      fill="none"
                      stroke="rgba(245,198,105,0.7)"
                      strokeWidth="0.9"
                    />
                    <path
                      d="M0 4.5 L4.5 7.9 L9 4.5 L13.5 1.1 L18 4.5"
                      fill="none"
                      stroke="rgba(245,198,105,0.45)"
                      strokeWidth="0.85"
                    />
                    <circle cx="9" cy="4.5" r="0.95" fill="#fde68a" fillOpacity="0.85" />
                    <circle cx="0" cy="4.5" r="0.7" fill="#f5c669" fillOpacity="0.6" />
                    <circle cx="18" cy="4.5" r="0.7" fill="#f5c669" fillOpacity="0.6" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill={`url(#${patId})`} />
              </svg>
            </div>
          );
        };

        const renderVerticalSpineOrnament = () => (
          <div
            aria-hidden="true"
            className="hidden sm:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-[11px] border-x border-amber-400/55 bg-amber-500/[0.04] pointer-events-none select-none z-10 overflow-hidden"
          >
            <svg className="w-full h-full block" aria-hidden="true">
              <defs>
                <pattern id="ud_ab_pat_v" width="9" height="18" patternUnits="userSpaceOnUse">
                  <path
                    d="M4.5 0 L1.1 4.5 L4.5 9 L7.9 13.5 L4.5 18"
                    fill="none"
                    stroke="rgba(245,198,105,0.7)"
                    strokeWidth="0.9"
                  />
                  <path
                    d="M4.5 0 L7.9 4.5 L4.5 9 L1.1 13.5 L4.5 18"
                    fill="none"
                    stroke="rgba(245,198,105,0.45)"
                    strokeWidth="0.85"
                  />
                  <circle cx="4.5" cy="9" r="0.95" fill="#fde68a" fillOpacity="0.85" />
                  <circle cx="4.5" cy="0" r="0.7" fill="#f5c669" fillOpacity="0.6" />
                  <circle cx="4.5" cy="18" r="0.7" fill="#f5c669" fillOpacity="0.6" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#ud_ab_pat_v)" />
            </svg>
          </div>
        );

        return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div
            ref={mainLeftColRef}
            className={`${isTwoColAbilities ? 'lg:col-span-6' : 'lg:col-span-5'} space-y-3.5`}
          >
            {isTwoColAbilities ? (
              <div className="ud-ornate relative bg-slate-900/5 backdrop-blur-xl border border-amber-200/40 rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-2">
                {renderVerticalSpineOrnament()}
                <div className="flex flex-col sm:pr-[5.5px]">
                  {doubleColLeft
                    .map((key) => ABILITIES.find((ab) => ab.key === key))
                    .filter(Boolean)
                    .map((ab, idx) => (
                      <div key={ab.key}>
                        {idx > 0 && renderAbilityOrnamentH(`l_${ab.key}`)}
                        {renderCompactAbilityBlock(ab)}
                      </div>
                    ))}
                </div>
                <div className="flex flex-col sm:pl-[5.5px]">
                  <div className="sm:hidden">{renderAbilityOrnamentH('mid_col')}</div>
                  {doubleColRight
                    .map((key) => ABILITIES.find((ab) => ab.key === key))
                    .filter(Boolean)
                    .map((ab, idx) => (
                      <div key={ab.key}>
                        {idx > 0 && renderAbilityOrnamentH(`r_${ab.key}`)}
                        {renderCompactAbilityBlock(ab)}
                      </div>
                    ))}
                </div>
              </div>
            ) : (
            <div className="ud-ornate bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl overflow-hidden">
              {ABILITIES.map((ab, abIdx) => {
                const score = activeChar.stats?.[ab.key] ?? 10;
                const mod = getModifier(score);
                const isSaveProf = Boolean(activeChar.saveProfs?.[ab.key]);
                const saveTotal = mod + (isSaveProf ? profBonus : 0);
                const linkedSkills = SKILLS.filter((sk) => sk.ability === ab.key);

                return (
                  <div key={ab.key}>
                  {abIdx > 0 && renderAbilityOrnamentH(`s_${ab.key}`)}
                  <div className="p-3.5 flex gap-3.5">
                    <div className="ud-ability-medallion w-24 shrink-0 bg-slate-950/90 border border-slate-800/90 rounded-xl p-2.5 flex flex-col items-center justify-center text-center">
                      <span className="ud-ability-label text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        {t(`ability.${ab.key}`, ab.label)}
                      </span>
                      <button
                        onClick={() => onRoll(`Проверка: ${ab.label}`, `1d20${formatMod(mod)}`)}
                        className="ud-ability-mod-btn my-1 text-2xl font-extrabold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer font-mono"
                        title={`Бросить проверку: ${ab.label}`}
                      >
                        {formatMod(mod)}
                      </button>
                      <div className="ud-ability-score-wrap flex items-center justify-center">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={activeChar.stats?.[ab.key] ?? ''}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => handleStatChange(ab.key, e.target.value.replace(/\D/g, ''))}
                          onBlur={() => {
                            if (activeChar.stats?.[ab.key] === '') handleStatChange(ab.key, '10');
                          }}
                          className="ud-ability-score-input w-14 py-0.5 rounded-lg bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 text-center text-xs font-mono text-slate-300 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    <div className="flex-1 flex flex-col justify-center space-y-1.5 min-w-0">
                      <div className="ud-save-row flex items-center justify-between px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800/80">
                        <button
                          type="button"
                          onClick={() => toggleSaveProf(ab.key)}
                          className="group/prof w-4 h-4 flex items-center justify-center shrink-0 transition-transform active:scale-90"
                          title={isSaveProf ? 'Владение спасброском (нажмите, чтобы снять)' : 'Владение спасброском'}
                        >
                          <ProficiencyDiamondIcon level={isSaveProf ? 1 : 0} />
                        </button>
                        <span className="ud-save-label text-xs font-semibold text-slate-300 flex-1 ml-2 truncate">
                          {t('sheet.savingThrow', 'Спасбросок')}
                        </span>
                        <button
                          onClick={() => onRoll(`Спасбросок: ${ab.label}`, `1d20${formatMod(saveTotal)}`)}
                          className="ud-save-roll-btn font-mono text-xs font-bold text-amber-400 hover:underline ml-2"
                        >
                          {formatMod(saveTotal)}
                        </button>
                      </div>

                      {linkedSkills.length > 0 ? (
                        <div className="space-y-1 pt-0.5">
                          {linkedSkills.map((sk) => {
                            const profLevel = activeChar.skillProfs?.[sk.key]
                              ? Number(activeChar.skillProfs[sk.key])
                              : 0;
                            const total = mod + profLevel * profBonus;

                            return (
                              <div
                                key={sk.key}
                                className="ud-skill-row flex items-center justify-between px-2.5 py-1 rounded-lg"
                              >
                                <button
                                  type="button"
                                  onClick={() => cycleSkillProf(sk.key)}
                                  title={
                                    profLevel === 2
                                      ? 'Компетентность (×2 к бонусу мастерства)'
                                      : profLevel === 1
                                      ? 'Владение навыком (нажмите для компетентности ×2)'
                                      : 'Нет владения (нажмите: Нет → Владение → Компетентность)'
                                  }
                                  className="group/prof w-4 h-4 flex items-center justify-center shrink-0 transition-transform active:scale-90"
                                >
                                  <ProficiencyDiamondIcon level={profLevel} />
                                </button>

                                <span className="ud-skill-label text-xs text-slate-200 flex-1 ml-2 truncate">
                                  {t(`skill.${sk.key}`, sk.label)}
                                </span>

                                <button
                                  onClick={() => onRoll(`Навык: ${sk.label}`, `1d20${formatMod(total)}`)}
                                  className="ud-skill-roll-btn px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-xs font-bold text-amber-400 hover:border-amber-500 ml-2"
                                >
                                  {formatMod(total)}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  </div>
                );
              })}
            </div>
            )}

            <div className="ud-ornate ud-senses-panel bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-3.5 space-y-2.5 shadow-md">
              <div className="ud-senses-title flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>{t('sheet.passiveSenses', 'Пассивные чувства')}</span>
              </div>

              <div className="ud-senses-grid grid grid-cols-3 gap-2">
                {[
                  {
                    key: 'perception',
                    shortLabel: t('skill.perception', 'Внимательность'),
                    label: t('sheet.passivePerceptionTitle', 'Пассивная Мудрость (Внимательность)'),
                    value: passivePerception,
                    icon: Eye,
                    iconColor: 'text-amber-300',
                    borderClass: 'border-amber-500/30 hover:border-amber-400/60'
                  },
                  {
                    key: 'insight',
                    shortLabel: t('skill.insight', 'Проницательность'),
                    label: t('sheet.passiveInsightTitle', 'Пассивная Мудрость (Проницательность)'),
                    value: passiveInsight,
                    icon: Brain,
                    iconColor: 'text-purple-300',
                    borderClass: 'border-purple-500/30 hover:border-purple-400/60'
                  },
                  {
                    key: 'investigation',
                    shortLabel: t('skill.investigation', 'Анализ'),
                    label: t('sheet.passiveInvestigationTitle', 'Пассивный Интеллект (Анализ)'),
                    value: passiveInvestigation,
                    icon: Search,
                    iconColor: 'text-sky-300',
                    borderClass: 'border-sky-500/30 hover:border-sky-400/60'
                  }
                ].map((sense) => {
                  const SenseIcon = sense.icon;
                  return (
                    <div
                      key={sense.key}
                      data-sense={sense.key}
                      tabIndex={0}
                      title={sense.label}
                      aria-label={`${sense.label}: ${sense.value}`}
                      className={`ud-sense-medallion group relative flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-slate-950/90 border transition-colors cursor-default focus:outline-none ${sense.borderClass}`}
                    >
                      <span className="ud-sense-icon-wrap flex items-center justify-center">
                        <SenseIcon className={`w-5 h-5 ${sense.iconColor}`} />
                      </span>
                      <span className="ud-sense-value font-mono tabular-nums text-base font-extrabold text-amber-300 leading-none">
                        {sense.value}
                      </span>
                      <span className="ud-sense-label hidden">{sense.shortLabel}</span>

                      <div
                        role="tooltip"
                        className="ud-sense-tooltip pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 rounded-lg bg-slate-950/95 border border-amber-400/40 shadow-xl text-[11px] font-serif font-semibold text-slate-100 whitespace-nowrap z-30"
                      >
                        {sense.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="ud-ornate ud-jump-panel bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-3.5 space-y-2 shadow-md">
              <div className="ud-jump-title flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                <Navigation className="w-3.5 h-3.5 shrink-0" />
                <span>{t('sheet.jumpTitle', 'Прыжки (от Силы {score})').replace('{score}', String(strScore))}</span>
              </div>

              <div className="ud-jump-grid grid grid-cols-2 gap-2 text-xs">
                <div data-jump="long" className="ud-jump-card px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800/90 space-y-1">
                  <span className="ud-jump-card-label text-[10px] uppercase tracking-wider text-slate-400 block">
                    {t('sheet.longJump', 'Прыжок в длину')}
                  </span>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-slate-400 text-[11px]">{t('sheet.runningJump', 'С разбегом (10 фт):')}</span>
                    <span className="ud-jump-val-main font-mono font-extrabold text-emerald-300 text-sm">
                      {longJumpRunning} {t('sheet.ftShort', 'фт.')}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-slate-500 text-[11px]">{t('sheet.standingJump', 'С места:')}</span>
                    <span className="ud-jump-val-sub font-mono font-bold text-slate-300 text-xs">
                      {longJumpStanding} {t('sheet.ftShort', 'фт.')}
                    </span>
                  </div>
                </div>

                <div data-jump="high" className="ud-jump-card px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800/90 space-y-1">
                  <span className="ud-jump-card-label text-[10px] uppercase tracking-wider text-slate-400 block">
                    {t('sheet.highJump', 'Прыжок в высоту')}
                  </span>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-slate-400 text-[11px]">{t('sheet.runningJump', 'С разбегом (10 фт):')}</span>
                    <span className="ud-jump-val-main font-mono font-extrabold text-sky-300 text-sm">
                      {highJumpRunning} {t('sheet.ftShort', 'фт.')}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-slate-500 text-[11px]">{t('sheet.standingJump', 'С места:')}</span>
                    <span className="ud-jump-val-sub font-mono font-bold text-slate-300 text-xs">
                      {highJumpStanding} {t('sheet.ftShort', 'фт.')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={`${isTwoColAbilities ? 'lg:col-span-6' : 'lg:col-span-7'} flex flex-col gap-5`}>
            <div ref={mainRightTopRef} className="space-y-5">
              <div className="space-y-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <button
                  type="button"
                  data-stat="conditions"
                  onClick={() => setConditionsModalOpen(true)}
                  title="Нажмите, чтобы открыть список состояний персонажа"
                  className="ud-panel-soft ud-combat-medallion bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-xl p-2.5 flex flex-col items-center cursor-pointer"
                >
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                    <Eye className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    <span>{t('sheet.conditions', 'Состояния')}</span>
                  </div>
                  <span className="mt-1 text-lg font-extrabold text-teal-300 hover:text-teal-200 transition-colors font-mono py-0.5 tabular-nums">
                    {Array.isArray(activeChar.conditions) ? activeChar.conditions.length : 0}
                  </span>
                </button>

                <div data-stat="ac" className="ud-panel-soft ud-combat-medallion bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-xl p-2.5 flex flex-col items-center">
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                    <Shield className="w-3.5 h-3.5 text-sky-400" />
                    <span>{t('sheet.ac', 'КД')}</span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={activeChar.ac ?? ''}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, '');
                      onUpdateChar({ ac: raw === '' ? '' : parseInt(raw, 10) });
                    }}
                    onBlur={() => {
                      if (activeChar.ac === '') onUpdateChar({ ac: 10 });
                    }}
                    className="w-14 mt-1 text-center text-lg font-extrabold bg-transparent border-0 rounded-lg py-0.5 text-sky-300 font-mono focus:outline-none focus:bg-slate-950/30 transition-colors"
                  />
                </div>

                <div data-stat="init" className="ud-panel-soft ud-combat-medallion bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-xl p-2.5 flex flex-col items-center">
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t('sheet.initiative', 'Инициатива')}</span>
                  </div>
                  <button
                    onClick={() => {
                      const initTotal =
                        getModifier(activeChar.stats?.dex) + (Number(activeChar.initiativeBonus) || 0);
                      onRoll('Инициатива', `1d20${formatMod(initTotal)}`);
                    }}
                    className="mt-1 text-lg font-extrabold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer font-mono py-0.5"
                    title="Бросить инициативу"
                  >
                    {formatMod(
                      getModifier(activeChar.stats?.dex) + (Number(activeChar.initiativeBonus) || 0)
                    )}
                  </button>
                </div>

                <div data-stat="speed" className="ud-panel-soft ud-combat-medallion bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-xl p-2.5 flex flex-col items-center">
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                    <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t('sheet.speed', 'Скорость')}</span>
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={activeChar.speed ?? ''}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '');
                        onUpdateChar({ speed: raw === '' ? '' : parseInt(raw, 10) });
                      }}
                      onBlur={() => {
                        if (activeChar.speed === '') onUpdateChar({ speed: 30 });
                      }}
                      className="w-14 text-center text-lg font-extrabold bg-transparent border-0 rounded-lg py-0.5 text-emerald-300 font-mono focus:outline-none focus:bg-slate-950/30 transition-colors"
                    />
                    <span className="text-[10px] text-slate-500">{t('sheet.feetShort', 'фт.')}</span>
                  </div>
                  {exhaustionLevel >= 5 ? (
                    <span className="text-[10px] text-rose-400 font-semibold mt-0.5 tabular-nums">
                      {t('sheet.totalPrefix', 'Итог:')} 0 {t('sheet.feetShort', 'фт.')}
                    </span>
                  ) : exhaustionLevel >= 2 ? (
                    <span className="text-[10px] text-amber-300 font-semibold mt-0.5 tabular-nums">
                      {t('sheet.totalPrefix', 'Итог:')} {Math.floor((Number(activeChar.speed) || 0) / 2)} {t('sheet.feetShort', 'фт.')}
                    </span>
                  ) : null}
                </div>

                <div data-stat="prof" className="ud-panel-soft ud-combat-medallion bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-xl p-2.5 flex flex-col items-center">
                  <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                    <span>{t('sheet.proficiency', 'Владение')}</span>
                  </div>
                  <button
                    onClick={() => onRoll('Проверка с бонусом владения', `1d20${formatMod(profBonus)}`)}
                    className="mt-1 text-lg font-extrabold text-purple-300 hover:scale-105 transition-transform font-mono py-0.5"
                    title={`Автоматически от уровня ${activeChar.level || 1} (нажмите для броска 1d20${formatMod(profBonus)})`}
                  >
                    {formatMod(profBonus)}
                  </button>
                </div>
              </div>

              {Array.isArray(activeChar.conditions) && activeChar.conditions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 px-1">
                  {activeChar.conditions.map((condId) => {
                    const cond = CHARACTER_CONDITIONS.find((c) => c.id === condId);
                    if (!cond) return null;
                    return (
                      <button
                        key={condId}
                        type="button"
                        onClick={() =>
                          onUpdateChar({
                            conditions: (activeChar.conditions || []).filter((id) => id !== condId)
                          })
                        }
                        title={`${cond.ruleHint} (Нажмите, чтобы снять)`}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all hover:opacity-85 cursor-pointer ${cond.badgeClass}`}
                      >
                        <span>{cond.label}</span>
                        <X className="w-3 h-3 opacity-80" />
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => onUpdateChar({ conditions: [] })}
                    className="text-[11px] text-slate-400 hover:text-rose-300 px-1.5 py-0.5 transition-colors cursor-pointer"
                    title="Снять все состояния"
                  >
                    Снять все
                  </button>
                </div>
              )}

              <div
                data-exhaustion={exhaustionLevel}
                className="ud-ornate ud-exhaustion-panel rounded-xl px-3.5 py-2.5 bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 space-y-2 transition-all"
              >
                <div className="ud-exhaustion-header flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {exhaustionLevel >= 5 ? (
                      <Skull className="ud-exhaustion-icon w-4 h-4 text-rose-400 shrink-0" />
                    ) : (
                      <Flame
                        className={`ud-exhaustion-icon w-4 h-4 shrink-0 ${
                          exhaustionLevel >= 3
                            ? 'text-orange-400'
                            : exhaustionLevel >= 1
                            ? 'text-amber-400'
                            : 'text-slate-500'
                        }`}
                      />
                    )}
                    <span
                      className={`ud-exhaustion-title text-xs font-bold ${
                        exhaustionLevel >= 5
                          ? 'text-rose-200'
                          : exhaustionLevel >= 1
                          ? 'text-amber-200'
                          : 'text-slate-300'
                      }`}
                    >
                      {t('sheet.exhaustion', 'Истощение')}
                    </span>
                    <span className="ud-exhaustion-counter text-[11px] font-mono tabular-nums text-slate-400">
                      {exhaustionLevel} / 6
                    </span>
                  </div>

                  <div className="ud-exhaustion-track flex items-center gap-1">
                    {EXHAUSTION_LEVELS.map((item) => {
                      const isActive = item.level <= exhaustionLevel;
                      const activeStyle =
                        item.level >= 5
                          ? 'bg-rose-500/90 border-rose-300 text-slate-950 shadow-sm shadow-rose-500/30'
                          : item.level >= 3
                          ? 'bg-orange-500/90 border-orange-300 text-slate-950 shadow-sm shadow-orange-500/25'
                          : 'bg-amber-400/90 border-amber-200 text-slate-950 shadow-sm shadow-amber-500/25';

                      return (
                        <button
                          key={item.level}
                          type="button"
                          data-level={item.level}
                          data-active={isActive ? 'true' : 'false'}
                          onClick={() =>
                            onUpdateChar({
                              exhaustion: exhaustionLevel === item.level ? item.level - 1 : item.level
                            })
                          }
                          title={`${item.level} ур.: ${item.effect}`}
                          className={`ud-exhaustion-seal w-7 h-7 rounded-lg border font-mono tabular-nums text-xs font-extrabold flex items-center justify-center transition-all ${
                            isActive
                              ? activeStyle
                              : 'bg-slate-950 border-slate-700/80 text-slate-400 hover:border-amber-500/50 hover:text-slate-200'
                          }`}
                        >
                          {item.level}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {exhaustionLevel > 0 && (
                  <div className="ud-exhaustion-effects space-y-1 pt-1.5 border-t border-slate-800/70">
                    {EXHAUSTION_LEVELS.filter((item) => item.level <= exhaustionLevel).map((item) => (
                      <div
                        key={item.level}
                        data-level={item.level}
                        className={`ud-exhaustion-effect-row flex items-baseline gap-2 text-[11px] leading-snug ${
                          item.level === 6
                            ? 'text-rose-300 font-bold'
                            : item.level >= 4
                            ? 'text-rose-200'
                            : item.level >= 3
                            ? 'text-orange-200'
                            : 'text-amber-200/90'
                        }`}
                      >
                        <span className="ud-exhaustion-effect-lvl font-mono tabular-nums font-bold opacity-80 w-3 shrink-0">
                          {item.level}
                        </span>
                        <span>{item.effect}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div
              data-hp-state={
                (Number(activeChar.hpCurrent) || 0) / effectiveMaxHp > 0.66
                  ? 'high'
                  : (Number(activeChar.hpCurrent) || 0) / effectiveMaxHp > 0.33
                  ? 'mid'
                  : 'low'
              }
              className="ud-ornate ud-hp-panel bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-4 space-y-3"
            >
              {(() => {
                const curHpNum = Number(activeChar.hpCurrent) || 0;
                const maxHpNum = effectiveMaxHp;
                const hpRatio = Math.max(0, Math.min(1, curHpNum / maxHpNum));
                const hpTheme =
                  hpRatio > 0.66
                    ? {
                        iconWrap:
                          'bg-emerald-500/25 border-emerald-400/75 text-emerald-300 shadow-[0_0_14px_rgba(52,211,153,0.3)]',
                        input: 'border-emerald-500/45 text-emerald-300 focus:border-emerald-400'
                      }
                    : hpRatio > 0.33
                    ? {
                        iconWrap:
                          'bg-amber-500/25 border-amber-400/75 text-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.3)]',
                        input: 'border-amber-500/45 text-amber-300 focus:border-amber-400'
                      }
                    : {
                        iconWrap:
                          'bg-rose-500/25 border-rose-400/75 text-rose-300 shadow-[0_0_14px_rgba(251,113,133,0.35)]',
                        input: 'border-rose-500/45 text-rose-300 focus:border-rose-400'
                      };

                return (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <div
                        className={`ud-hp-crest w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${hpTheme.iconWrap}`}
                      >
                        <Heart
                          className="w-5 h-5 drop-shadow-[0_0_6px_currentColor]"
                          fill="currentColor"
                          fillOpacity={0.35}
                          strokeWidth={2.3}
                        />
                      </div>
                      <div>
                        <span className="ud-hp-label text-[11px] uppercase tracking-wider text-slate-400 block">
                          {t('sheet.hpTitle', 'Пункты Здоровья (Хиты)')}
                        </span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={activeChar.hpCurrent ?? ''}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/\D/g, '');
                              if (raw === '') {
                                onUpdateChar({ hpCurrent: '' });
                                return;
                              }
                              onUpdateChar({
                                hpCurrent: Math.min(effectiveMaxHp, parseInt(raw, 10))
                              });
                            }}
                            onBlur={() => {
                              if (activeChar.hpCurrent === '') {
                                onUpdateChar({ hpCurrent: 0 });
                              } else if (Number(activeChar.hpCurrent) > effectiveMaxHp) {
                                onUpdateChar({ hpCurrent: effectiveMaxHp });
                              }
                            }}
                            className={`ud-hp-input w-16 px-2 py-0.5 rounded-lg bg-slate-950 border text-lg font-extrabold font-mono text-center focus:outline-none transition-colors ${hpTheme.input}`}
                            title="Текущие хиты"
                          />
                          <span className="text-slate-500 font-bold">/</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={activeChar.hpMax ?? ''}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/\D/g, '');
                              onUpdateChar({ hpMax: raw === '' ? '' : Math.max(1, parseInt(raw, 10)) });
                            }}
                            onBlur={() => {
                              const safeMax = Math.max(1, Number(activeChar.hpMax) || 1);
                              const nextEffMax =
                                exhaustionLevel >= 4
                                  ? Math.max(1, Math.floor(safeMax / 2))
                                  : safeMax;
                              const updates = {};
                              if (!activeChar.hpMax) updates.hpMax = 1;
                              if (Number(activeChar.hpCurrent) > nextEffMax) {
                                updates.hpCurrent = nextEffMax;
                              }
                              if (Object.keys(updates).length > 0) {
                                onUpdateChar(updates);
                              }
                            }}
                            className="ud-hp-max-input w-16 px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-base font-bold text-slate-300 font-mono text-center focus:outline-none focus:border-amber-500"
                            title="Максимум хитов"
                          />
                        </div>
                        {exhaustionLevel >= 4 && (
                          <span className="text-[10px] text-rose-300 font-semibold block mt-0.5 tabular-nums">
                            Истощение 4 (÷2): макс. {effectiveMaxHp}
                          </span>
                        )}
                      </div>

                      <div className="ud-hp-temp-wrap pl-3 border-l border-slate-800">
                        <span className="text-[11px] uppercase tracking-wider text-sky-400 block">
                          {t('sheet.tempHpShort', 'Врем. хиты')}
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={activeChar.hpTemp ?? ''}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/\D/g, '');
                            onUpdateChar({ hpTemp: raw === '' ? '' : Math.max(0, parseInt(raw, 10)) });
                          }}
                          onBlur={() => {
                            if (activeChar.hpTemp === '') onUpdateChar({ hpTemp: 0 });
                          }}
                          className="ud-hp-temp-input w-16 mt-0.5 px-2 py-0.5 rounded-lg bg-slate-950 border border-sky-500/40 text-base font-extrabold text-sky-300 font-mono text-center focus:outline-none focus:border-sky-400"
                          title={t('sheet.tempHpTooltip', 'Временные хиты (снимаются первыми при получении урона)')}
                        />
                      </div>
                    </div>

                    <div className="ud-hp-delta-group flex items-center gap-3 px-1.5 py-1">
                      {[-5, -1].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          data-kind="dmg"
                          title={`Получить урон ${Math.abs(delta)}`}
                          onClick={() => {
                            let curHp = activeChar.hpCurrent || 0;
                            let tempHp = activeChar.hpTemp || 0;
                            let dmg = Math.abs(delta);
                            if (tempHp > 0) {
                              const absorbed = Math.min(tempHp, dmg);
                              tempHp -= absorbed;
                              dmg -= absorbed;
                            }
                            curHp = Math.max(0, curHp - dmg);
                            onUpdateChar({ hpCurrent: curHp, hpTemp: tempHp });
                          }}
                          className="ud-hp-delta-btn w-7 h-7 rotate-45 rounded-[4px] flex items-center justify-center font-mono tabular-nums text-[11px] font-bold border transition-all bg-rose-950/60 border-rose-500/40 text-rose-300 hover:bg-rose-900/60 active:scale-95"
                        >
                          <span className="ud-hp-delta-text -rotate-45 inline-block leading-none">{delta}</span>
                        </button>
                      ))}
                      {[1, 5].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          data-kind="heal"
                          title={`Восстановить +${delta} ХП`}
                          onClick={() => {
                            const curHp = Math.min(effectiveMaxHp, (activeChar.hpCurrent || 0) + delta);
                            onUpdateChar({ hpCurrent: curHp, hpTemp: activeChar.hpTemp || 0 });
                          }}
                          className="ud-hp-delta-btn w-7 h-7 rotate-45 rounded-[4px] flex items-center justify-center font-mono tabular-nums text-[11px] font-bold border transition-all bg-emerald-950/60 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/60 active:scale-95"
                        >
                          <span className="ud-hp-delta-text -rotate-45 inline-block leading-none">+{delta}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="ud-hp-footer pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-400">{t('sheet.hitDice', 'Кости хитов')}:</span>
                  <div className="ud-hp-hitdice-box flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg px-1.5 py-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateChar({ hitDiceCurrent: Math.max(0, hitDiceRemaining - 1) })
                      }
                      disabled={hitDiceRemaining <= 0}
                      className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-35"
                      title="Уменьшить оставшиеся кости хитов"
                    >
                      −
                    </button>
                    <span
                      className="px-1.5 font-mono font-bold text-amber-300"
                      title={`Доступно ${hitDiceRemaining} из ${charLevel} костей хитов (растёт с уровнем, восстанавливается долгим отдыхом)`}
                    >
                      {hitDiceRemaining}/{charLevel}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateChar({ hitDiceCurrent: Math.min(charLevel, hitDiceRemaining + 1) })
                      }
                      disabled={hitDiceRemaining >= charLevel}
                      className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-35"
                      title="Увеличить оставшиеся кости хитов"
                    >
                      +
                    </button>
                  </div>
                  <FantasySelect
                    accent="gold"
                    value={String(hitDieSides)}
                    options={[6, 8, 10, 12]
                      .concat([6, 8, 10, 12].includes(hitDieSides) ? [] : [hitDieSides])
                      .sort((a, b) => a - b)
                      .map((sides) => ({
                        value: String(sides),
                        label: `к${sides}`
                      }))}
                    onChange={(val) => {
                      const nextSides = parseInt(val, 10) || 8;
                      onUpdateChar({ hitDice: `${charLevel}к${nextSides}` });
                    }}
                    title="Размер кости хитов"
                    className="min-w-[66px]"
                    triggerClassName="py-1 px-2 text-xs font-mono"
                    align="right"
                  />
                </div>

                <div className="ud-death-saves-wrap flex items-center gap-4">
                  <div className="ud-death-group flex items-center gap-2" data-kind="success">
                    <span className="ud-death-label text-emerald-400 font-semibold" data-kind="success">{t('sheet.deathSuccesses', 'Успехи:')}</span>
                    {[1, 2, 3].map((n) => {
                      const filled = (activeChar.deathSaves?.successes || 0) >= n;
                      return (
                        <button
                          key={n}
                          type="button"
                          data-kind="success"
                          data-filled={filled ? 'true' : 'false'}
                          aria-label={`Успех от смерти ${n}`}
                          title={`Успех ${n} из 3`}
                          onClick={() =>
                            onUpdateChar({
                              deathSaves: {
                                ...activeChar.deathSaves,
                                successes: activeChar.deathSaves?.successes === n ? n - 1 : n
                              }
                            })
                          }
                          className={`ud-death-pip w-3 h-3 rotate-45 rounded-[2px] border transition-all ${
                            filled
                              ? 'bg-emerald-500 border-emerald-300 shadow-sm shadow-emerald-500/40'
                              : 'bg-slate-950 border-slate-700 hover:border-emerald-500/50'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <div className="ud-death-group flex items-center gap-2" data-kind="fail">
                    <span className="ud-death-label text-rose-400 font-semibold" data-kind="fail">{t('sheet.deathFailures', 'Провалы:')}</span>
                    {[1, 2, 3].map((n) => {
                      const filled = (activeChar.deathSaves?.failures || 0) >= n;
                      return (
                        <button
                          key={n}
                          type="button"
                          data-kind="fail"
                          data-filled={filled ? 'true' : 'false'}
                          aria-label={`Провал от смерти ${n}`}
                          title={`Провал ${n} из 3`}
                          onClick={() =>
                            onUpdateChar({
                              deathSaves: {
                                ...activeChar.deathSaves,
                                failures: activeChar.deathSaves?.failures === n ? n - 1 : n
                              }
                            })
                          }
                          className={`ud-death-pip w-3 h-3 rotate-45 rounded-[2px] border transition-all ${
                            filled
                              ? 'bg-rose-500 border-rose-300 shadow-sm shadow-rose-500/40'
                              : 'bg-slate-950 border-slate-700 hover:border-rose-500/50'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="ud-ornate relative bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 space-y-3">
              <div className="ud-section-header-with-add flex items-center justify-between gap-2">
                <h3 className="ud-section-title text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 shrink-0" /> <span>{t('sheet.classResources', 'Ресурсы Класса')}</span>
                </h3>

                <button
                  type="button"
                  onClick={openCreateResourceModal}
                  title={t('sheet.addClassResource', 'Добавить ресурс класса')}
                  aria-label={t('sheet.addClassResource', 'Добавить ресурс класса')}
                  className="ud-section-add-btn w-8 h-8 rounded-xl bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/40 hover:border-amber-400 text-amber-300 hover:text-amber-200 flex items-center justify-center transition-all shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {classResourcesList.length === 0 ? (
                <div className="text-center py-4 px-3 rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-xs text-slate-500">
                  {t('sheet.noResourcesHint', 'Нет счётчиков ресурсов. Нажмите «+» справа, чтобы добавить Ярость, Ки или заряды.')}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {classResourcesList.map((res) => {
                    const cur = Math.max(0, Number(res.current) || 0);
                    const max = Math.max(1, Number(res.max) || 1);
                    const levelCap = isSpecial ? 99 : getClassResourceLevelCap(res.name, charLevel, activeChar);
                    const isShort = res.resetOn === 'short';
                    const isLong = res.resetOn === 'long';

                    const restLabel = isShort
                      ? t('sheet.restShort', 'Короткий отдых')
                      : isLong
                      ? t('sheet.restLong', 'Долгий отдых')
                      : t('sheet.restManual', 'Вручную');
                    const restTextClass = isShort
                      ? 'text-teal-300/90 hover:text-teal-200'
                      : isLong
                      ? 'text-indigo-300/90 hover:text-indigo-200'
                      : 'text-slate-400 hover:text-slate-200';
                    const bgImage = getClassResourceBgImage(res.name);

                    return (
                      <div
                        key={res.id}
                        data-has-bg={bgImage ? 'true' : 'false'}
                        className={`ud-resource-card relative overflow-hidden border border-amber-200/35 hover:border-amber-400/60 rounded-xl p-3 transition-colors ${
                          bgImage ? 'bg-slate-900' : 'bg-slate-900/5 backdrop-blur-xl'
                        }`}
                      >
                        {bgImage && (
                          <>
                            <img
                              src={bgImage}
                              alt=""
                              aria-hidden="true"
                              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
                            />
                            <div
                              aria-hidden="true"
                              className="ud-resource-scrim absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/65 to-slate-950/45 pointer-events-none"
                            />
                          </>
                        )}

                        <div className="relative z-10 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="ud-resource-title font-semibold text-sm text-slate-100 truncate drop-shadow">
                                {localizeClassResourceName(res.name, t)}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const order = ['short', 'long', 'manual'];
                                  const nextMode =
                                    order[(order.indexOf(res.resetOn || 'short') + 1) % order.length];
                                  handleUpdateResource(res.id, { resetOn: nextMode });
                                }}
                                title={t('sheet.changeRestTip', 'Нажмите, чтобы сменить условие восстановления на отдыхе')}
                                className={`text-[10px] font-normal transition-colors text-left hover:underline drop-shadow ${restTextClass}`}
                              >
                                {restLabel}
                              </button>
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              {cur < max && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateResource(res.id, { current: max })}
                                  className="p-1 text-slate-300/80 hover:text-emerald-300 transition-colors"
                                  title={t('sheet.restoreChargesTip', 'Восстановить заряды полностью')}
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditResourceModal(res)}
                                className="p-1 text-slate-300/80 hover:text-amber-400 transition-colors"
                                title={t('sheet.editResourceTip', 'Редактировать ресурс')}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveResource(res.id)}
                                className="p-1 text-slate-300/80 hover:text-rose-400 transition-colors"
                                title={t('sheet.deleteResourceTip', 'Удалить счётчик ресурса')}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                              {Array.from({ length: max }).map((_, idx) => {
                                const filled = idx < cur;
                                return (
                                    <button
                                    key={idx}
                                    type="button"
                                    data-filled={filled ? 'true' : 'false'}
                                    data-reset={res.resetOn || 'manual'}
                                    onClick={() => {
                                      const nextCur = idx < cur ? idx : idx + 1;
                                      handleUpdateResource(res.id, { current: nextCur });
                                    }}
                                    title={
                                      filled
                                        ? t('sheet.chargeAvailableTip', 'Заряд доступен (нажмите, чтобы потратить)')
                                        : t('sheet.chargeSpentTip', 'Заряд потрачен (нажмите, чтобы восстановить)')
                                    }
                                    className={`ud-resource-pip w-4 h-4 rounded-full border transition-colors ${
                                      filled
                                        ? isShort
                                          ? 'bg-teal-400/90 border-teal-200 shadow-sm shadow-teal-400/35'
                                          : isLong
                                          ? 'bg-amber-400/90 border-amber-200 shadow-sm shadow-amber-400/35'
                                          : 'bg-sky-400/90 border-sky-200 shadow-sm shadow-sky-400/35'
                                        : 'bg-slate-900/85 border-slate-600/80 hover:border-slate-400'
                                    }`}
                                  />
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextMax = Math.max(1, max - 1);
                                  handleUpdateResource(res.id, {
                                    max: nextMax,
                                    current: Math.min(cur, nextMax)
                                  });
                                }}
                                disabled={max <= 1}
                                title={t('sheet.removePip', 'Убрать кружок')}
                                aria-label={t('sheet.removePip', 'Убрать кружок')}
                                className="px-1.5 py-0.5 bg-transparent border-0 text-slate-300 hover:text-amber-300 font-mono text-sm font-bold leading-none drop-shadow transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                              >
                                −
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (max >= levelCap) return;
                                  const nextMax = Math.min(levelCap, max + 1);
                                  handleUpdateResource(res.id, {
                                    max: nextMax,
                                    current: cur === max ? nextMax : cur
                                  });
                                }}
                                disabled={max >= levelCap}
                                title={
                                  max >= levelCap
                                    ? t('sheet.addPipCapMax', 'Максимум кружков для {level} ур. по правилам D&D: {cap}')
                                        .replace('{level}', String(charLevel))
                                        .replace('{cap}', String(levelCap))
                                    : t('sheet.addPipCap', 'Добавить кружок (макс. для {level} ур.: {cap})')
                                        .replace('{level}', String(charLevel))
                                        .replace('{cap}', String(levelCap))
                                }
                                aria-label={t('sheet.addPip', 'Добавить кружок')}
                                className="px-1.5 py-0.5 bg-transparent border-0 text-amber-300 hover:text-amber-200 font-mono text-sm font-bold leading-none drop-shadow transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {showAddResource &&
              typeof document !== 'undefined' &&
              createPortal(
                <div
                  onMouseDown={() => setShowAddResource(false)}
                  className="fixed inset-0 z-[9998] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
                >
                  <form
                    onSubmit={handleAddResource}
                    onMouseDown={(e) => e.stopPropagation()}
                    className="ud-ornate ud-modal-polish w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-slate-900 border border-amber-500/40 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4 text-slate-100 font-serif"
                  >
                    <div className="relative pb-3 border-b border-amber-500/20 text-center">
                      <h3 className="ud-modal-title w-full text-sm sm:text-base font-bold uppercase text-amber-300 px-7">
                        <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>
                          {newResource.id
                            ? t('sheet.editResource', 'Редактировать ресурс')
                            : t('sheet.addResource', 'Добавить ресурс')}
                        </span>
                      </h3>
                      <div className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
                        {t('sheet.chargesCount', 'Зарядов:')}{' '}
                        <span className="text-amber-300 font-bold">
                          {newResource.max || 1}
                        </span>
                        {' · '}
                        {t('sheet.resetLabel', 'Сброс:')}{' '}
                        <span className="text-slate-200 font-semibold">
                          {newResource.resetOn === 'short'
                            ? t('sheet.restShort', 'Короткий отдых')
                            : newResource.resetOn === 'long'
                            ? t('sheet.restLong', 'Долгий отдых')
                            : t('sheet.restManual', 'Вручную')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAddResource(false)}
                        className="ud-modal-close absolute right-0 top-0 p-1.5"
                        aria-label={t('common.close', 'Закрыть')}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {!newResource.id && (
                      <div className="space-y-2 p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                        <div className="text-[11px] uppercase tracking-wider text-slate-400">
                          {t('sheet.resourcePresets', 'Готовые шаблоны способностей')}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {CLASS_RESOURCE_PRESETS.map((preset) => {
                            const presetCap = getClassResourceLevelCap(
                              preset.name,
                              charLevel,
                              activeChar
                            );
                            const presetMax = Math.max(1, Math.min(presetCap, preset.max));
                            const selected =
                              newResource.name === preset.name &&
                              Number(newResource.max) === presetMax &&
                              newResource.resetOn === preset.resetOn;
                            return (
                              <button
                                key={preset.name}
                                type="button"
                                onClick={() =>
                                  setNewResource({
                                    ...newResource,
                                    name: preset.name,
                                    max: presetMax,
                                    resetOn: preset.resetOn
                                  })
                                }
                                className={`px-2.5 py-2 rounded-xl border text-left transition-all ${
                                  selected
                                    ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                                }`}
                              >
                                <div className="text-[11px] font-semibold truncate">
                                  {PRESET_LABEL_KEYS[preset.name]
                                    ? t(PRESET_LABEL_KEYS[preset.name], preset.name)
                                    : preset.name}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono tabular-nums mt-0.5">
                                  {presetMax} {t('sheet.chargesShort', 'зар.')} ·{' '}
                                  {preset.resetOn === 'short'
                                    ? t('sheet.shortRestShort', 'Кор.')
                                    : t('sheet.longRestShort', 'Долг.')}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-3 p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                      <div>
                        <label className="text-[11px] uppercase tracking-wider text-slate-400 block mb-1.5">
                          {t('sheet.resourceName', 'Название ресурса')}
                        </label>
                        <input
                          type="text"
                          required
                          autoFocus
                          placeholder={t('sheet.resourceNamePh', 'Напр. Ярость, Очки Ки, Вдохновение барда...')}
                          value={newResource.name}
                          onChange={(e) => {
                            const nextName = e.target.value;
                            const nextCap = getClassResourceLevelCap(
                              nextName,
                              charLevel,
                              activeChar
                            );
                            setNewResource({
                              ...newResource,
                              name: nextName,
                              max: newResource.max
                                ? Math.max(1, Math.min(nextCap, Number(newResource.max) || 1))
                                : ''
                            });
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      {(() => {
                        const modalLevelCap = isSpecial
                          ? 99
                          : getClassResourceLevelCap(
                              newResource.name,
                              charLevel,
                              activeChar
                            );
                        return (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div>
                              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                                {t('sheet.maxPips', 'Максимум кружков')}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                {t('sheet.levelLimit', 'Лимит {level} ур.: {cap}')
                                  .replace('{level}', String(charLevel))
                                  .replace('{cap}', String(modalLevelCap))}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setNewResource({
                                      ...newResource,
                                      max: Math.max(1, (Number(newResource.max) || 1) - 1)
                                    })
                                  }
                                  disabled={(Number(newResource.max) || 1) <= 1}
                                  className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 text-sm font-mono font-bold text-slate-200 hover:border-amber-400 disabled:opacity-35"
                                >
                                  −
                                </button>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  value={newResource.max}
                                  onFocus={(e) => e.target.select()}
                                  onChange={(e) => {
                                    const raw = e.target.value.replace(/\D/g, '');
                                    setNewResource({
                                      ...newResource,
                                      max:
                                        raw === ''
                                          ? ''
                                          : Math.max(1, Math.min(modalLevelCap, parseInt(raw, 10)))
                                    });
                                  }}
                                  onBlur={() => {
                                    if (!newResource.max)
                                      setNewResource({ ...newResource, max: 1 });
                                  }}
                                  className="w-14 h-8 px-2 rounded-lg bg-slate-900 border border-slate-700 text-center font-mono tabular-nums text-sm font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setNewResource({
                                      ...newResource,
                                      max: Math.min(
                                        modalLevelCap,
                                        (Number(newResource.max) || 1) + 1
                                      )
                                    })
                                  }
                                  disabled={(Number(newResource.max) || 1) >= modalLevelCap}
                                  className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 text-sm font-mono font-bold text-slate-200 hover:border-amber-400 disabled:opacity-35"
                                >
                                  +
                                </button>
                              </div>

                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 5, 10].map((n) => (
                                  <button
                                    key={n}
                                    type="button"
                                    disabled={n > modalLevelCap}
                                    onClick={() =>
                                      setNewResource({
                                        ...newResource,
                                        max: Math.min(modalLevelCap, n)
                                      })
                                    }
                                    className={`px-2 py-1 rounded-lg border font-mono text-[11px] font-bold transition-colors disabled:opacity-30 ${
                                      Number(newResource.max) === n
                                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                                    }`}
                                  >
                                    {n}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    <div className="space-y-2 p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                      <div className="text-[11px] uppercase tracking-wider text-slate-400">
                        {t('sheet.restCondition', 'Условие восстановления')}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {[
                          {
                            id: 'short',
                            title: t('sheet.restShort', 'Короткий отдых'),
                            desc: t('sheet.shortRestDesc', 'Кор. и долг. отдых'),
                            activeCls: 'bg-teal-950/60 border-teal-400 text-teal-200'
                          },
                          {
                            id: 'long',
                            title: t('sheet.restLong', 'Долгий отдых'),
                            desc: t('sheet.longRestDesc', 'Только долгий отдых'),
                            activeCls: 'bg-indigo-950/60 border-indigo-400 text-indigo-200'
                          },
                          {
                            id: 'manual',
                            title: t('sheet.restManual', 'Вручную'),
                            desc: t('sheet.manualRestDesc', 'Без автосброса'),
                            activeCls: 'bg-slate-800 border-slate-500 text-slate-100'
                          }
                        ].map((opt) => {
                          const active = newResource.resetOn === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setNewResource({ ...newResource, resetOn: opt.id })
                              }
                              className={`p-2.5 rounded-xl border text-left transition-all ${
                                active
                                  ? `${opt.activeCls} shadow-sm`
                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                              }`}
                            >
                              <div className="text-xs font-bold">{opt.title}</div>
                              <div className="text-[10px] opacity-80 mt-0.5">{opt.desc}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => setShowAddResource(false)}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                      >
                        {t('common.cancel', 'Отмена')}
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/15 transition-all"
                      >
                        <Check className="w-4 h-4" />
                        <span>
                          {newResource.id
                            ? t('common.save', 'Сохранить')
                            : t('sheet.addResource', 'Добавить ресурс')}
                        </span>
                      </button>
                    </div>
                  </form>
                </div>,
                document.body
              )}

            <AttacksCombatPanel
              attacks={activeChar.attacks || []}
              stats={activeChar.stats}
              profBonus={profBonus}
              level={charLevel}
              combatModifiers={activeChar.combatModifiers || {}}
              onUpdateCombatModifiers={(nextMods) => onUpdateChar({ combatModifiers: nextMods })}
              onUpdateAttacks={(nextAttacks) => onUpdateChar({ attacks: nextAttacks })}
              onRoll={onRoll}
              showToast={showToast}
            />
            </div>

            <div
              ref={featuresPanelRef}
              className="ud-ornate ud-features-panel bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-2xl p-5 flex flex-col gap-2.5 min-h-[220px] lg:h-[var(--ud-features-h)] lg:overflow-hidden"
            >
              <div className="shrink-0 flex items-center justify-between gap-2">
                <h4 className="ud-section-title text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> {t('sheet.abilitiesFeatures', 'Способности и Умения')}
                </h4>
                {Array.isArray(activeChar.classFeatureList) && activeChar.classFeatureList.length > 0 && (
                  <span className="text-[11px] font-mono text-amber-200/75">
                    {activeChar.classFeatureList.length}
                  </span>
                )}
              </div>

              <div className="flex-1 min-h-0 flex flex-col gap-2.5 lg:overflow-y-auto lg:pr-1">
                {Array.isArray(activeChar.classFeatureList) && activeChar.classFeatureList.length > 0 && (
                  <div className="space-y-2 shrink-0">
                    {activeChar.classFeatureList.map((feat, fIdx) => {
                      const featKey = String(feat?.id || `${feat?.name || 'cf'}_${fIdx}`);
                      const isExpanded = Boolean(expandedClassFeatureIds[featKey]);
                      return (
                        <div
                          key={featKey}
                          className="rounded-xl border border-amber-400/25 bg-slate-950/55 overflow-hidden transition-colors hover:border-amber-400/45"
                        >
                          <div className="flex items-start justify-between gap-2 px-3 py-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedClassFeatureIds((prev) => ({
                                  ...prev,
                                  [featKey]: !prev[featKey]
                                }))
                              }
                              className="flex-1 min-w-0 text-left cursor-pointer space-y-0.5"
                            >
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-bold text-amber-200 leading-snug">
                                  {feat.name}
                                </span>
                                <span className="text-[10.5px] text-slate-400">
                                  {[feat.level ? `Ур. ${feat.level}` : '', feat.source]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </span>
                              </div>
                              {!isExpanded && feat.summary && (
                                <p className="text-xs text-slate-300/85 line-clamp-2 leading-relaxed">
                                  {feat.summary}
                                </p>
                              )}
                            </button>
                            <div className="flex items-center gap-1 shrink-0 pt-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedClassFeatureIds((prev) => ({
                                    ...prev,
                                    [featKey]: !prev[featKey]
                                  }))
                                }
                                className="p-1 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-slate-800/70 transition-colors cursor-pointer"
                                title={isExpanded ? 'Свернуть' : 'Развернуть'}
                                aria-label={isExpanded ? 'Свернуть умение' : 'Развернуть умение'}
                              >
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = activeChar.classFeatureList.filter(
                                    (_, idx) => idx !== fIdx
                                  );
                                  onUpdateChar({ classFeatureList: next });
                                }}
                                className="p-1 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-rose-950/40 transition-colors cursor-pointer"
                                title="Удалить умение"
                                aria-label={`Удалить умение ${feat.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {isExpanded && feat.description && (
                            <div className="px-3 pb-3 pt-2 border-t border-amber-500/15">
                              <ClassRichText text={feat.description} compact />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <RichCharacterTextBlock
                  key={`${activeChar.id}_features`}
                  value={activeChar.features || ''}
                  onChange={(val) => onUpdateChar({ features: val })}
                  placeholder={
                    Array.isArray(activeChar.classFeatureList) && activeChar.classFeatureList.length > 0
                      ? 'Дополнительные заметки, расовые особенности и прочие умения...'
                      : 'Опишите расовые особенности, классовые способности и умения архетипа...'
                  }
                  minHeight={
                    Array.isArray(activeChar.classFeatureList) && activeChar.classFeatureList.length > 0
                      ? 110
                      : 180
                  }
                  fillHeight={
                    !(Array.isArray(activeChar.classFeatureList) && activeChar.classFeatureList.length > 0)
                  }
                  onRoll={onRoll}
                  rollLabel="Способности и Умения"
                />
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      <LevelUpWizardModal
        isOpen={levelUpWizardOpen}
        onClose={() => {
          setLevelUpWizardOpen(false);
          setLevelUpWizardTargetXp(null);
        }}
        activeChar={activeChar}
        classesCatalog={classesCatalog}
        targetLevel={isSpecial ? charLevel + 1 : Math.min(20, charLevel + 1)}
        targetXp={levelUpWizardTargetXp}
        onRoll={onRoll}
        onQuickManual={() => {
          setLevelUpWizardOpen(false);
          setLevelUpWizardTargetXp(null);
          handleStepLevel(1);
        }}
        onApply={(patch, meta) => {
          onUpdateChar(patch);
          setLevelUpWizardOpen(false);
          setLevelUpWizardTargetXp(null);
          triggerLevelUpAnimation();
          const extras = [];
          if (meta.addedFeaturesCount > 0) {
            extras.push(
              t('xp.toastExtraFeatures', '+{count} умений').replace(
                '{count}',
                String(meta.addedFeaturesCount)
              )
            );
          }
          if (meta.updatedResourcesCount > 0) {
            extras.push(
              t('xp.toastExtraResources', '{count} рес. класса').replace(
                '{count}',
                String(meta.updatedResourcesCount)
              )
            );
          }
          showToast(
            t('xp.toastWizardApplied', 'Уровень повышен до {level}! (+{hp} хитов{extras})')
              .replace('{level}', String(meta.toLevel))
              .replace('{hp}', String(meta.hpGain))
              .replace('{extras}', extras.length > 0 ? `, ${extras.join(', ')}` : '')
          );
        }}
      />

      {isDM && specialModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          onMouseDown={() => setSpecialModalOpen(false)}
          className="fixed inset-0 z-[10040] bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto font-serif"
        >
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="ud-ornate ud-modal-polish relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-amber-500/35 bg-[#120f12] text-slate-100 shadow-[0_28px_80px_rgba(0,0,0,0.92),0_0_32px_rgba(212,159,66,0.1)] overflow-hidden"
          >
            {/* Ornamental antique-gold corner flourishes */}
            <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-6 h-6 border-t-2 border-l-2 border-amber-400/55 rounded-tl-sm z-20" />
            <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-6 h-6 border-t-2 border-r-2 border-amber-400/55 rounded-tr-sm z-20" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-6 h-6 border-b-2 border-l-2 border-amber-400/55 rounded-bl-sm z-20" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-6 h-6 border-b-2 border-r-2 border-amber-400/55 rounded-br-sm z-20" />

            <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 border-b border-amber-500/20 bg-gradient-to-r from-[#1f1916] via-[#151214] to-[#1a1516]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#251b2d]/90 border border-purple-400/40 flex items-center justify-center shrink-0 shadow-inner">
                  <Crown className="w-4.5 h-4.5 text-purple-300" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold tracking-wide text-purple-200 truncate">
                      {t('special.title', 'Особый режим Мастера')}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${
                        isSpecial
                          ? 'bg-purple-500/20 border-purple-400/55 text-purple-200'
                          : 'bg-slate-800/70 border-slate-600/50 text-slate-400'
                      }`}
                    >
                      {isSpecial ? t('special.stateActive', 'Активен') : t('special.stateOff', 'Выключен')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    {t('special.subtitle', 'Несколько подклассов и свободное редактирование без ограничений правил')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSpecialModalOpen(false)}
                className="ud-modal-close p-1.5 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-amber-500/10 cursor-pointer shrink-0 transition-colors"
                aria-label={t('common.close', 'Закрыть')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5 ud-homm-scroll">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <label className="rounded-lg bg-[#0d0b0d]/85 border border-amber-500/22 px-3 py-2 space-y-1 shadow-inner focus-within:border-amber-400/55 transition-colors">
                  <span className="text-[10px] uppercase tracking-[0.12em] text-amber-200/70 block text-center">
                    {t('special.fieldLevel', 'Уровень')}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={activeChar.level ?? 1}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, '');
                      if (clean === '') {
                        onUpdateChar({ level: '' });
                        return;
                      }
                      const raw = parseInt(clean, 10);
                      if (Number.isFinite(raw)) applyCharacterLevelChange(Math.max(1, Math.min(99, raw)));
                    }}
                    onBlur={() => {
                      if (!activeChar.level) applyCharacterLevelChange(1);
                    }}
                    className="w-full text-center bg-transparent border-0 text-base font-mono font-bold text-amber-200 focus:outline-none [appearance:textfield]"
                  />
                </label>

                <label className="rounded-lg bg-[#0d0b0d]/85 border border-amber-500/22 px-3 py-2 space-y-1 shadow-inner focus-within:border-amber-400/55 transition-colors">
                  <span className="text-[10px] uppercase tracking-[0.12em] text-amber-200/70 block text-center">
                    {t('sheet.proficiency', 'Владение')}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder={`+${getProficiencyBonus(activeChar.level)}`}
                    value={activeChar.profBonusOverride ?? ''}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/(?!^)-|[^0-9-]/g, '');
                      onUpdateChar({
                        profBonusOverride: clean === '' || clean === '-' ? clean : parseInt(clean, 10)
                      });
                    }}
                    className="w-full text-center bg-transparent border-0 text-base font-mono font-bold text-slate-200 placeholder:text-slate-500 placeholder:font-normal focus:outline-none [appearance:textfield]"
                  />
                </label>

                <label className="rounded-lg bg-[#0d0b0d]/85 border border-amber-500/22 px-3 py-2 space-y-1 shadow-inner focus-within:border-amber-400/55 transition-colors">
                  <span className="text-[10px] uppercase tracking-[0.12em] text-amber-200/70 block text-center">
                    {t('special.fieldMaxHp', 'Макс. хиты')}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={activeChar.hpMax ?? 10}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, '');
                      onUpdateChar({ hpMax: clean === '' ? '' : Math.max(1, parseInt(clean, 10)) });
                    }}
                    onBlur={() => {
                      if (!activeChar.hpMax) onUpdateChar({ hpMax: 1 });
                    }}
                    className="w-full text-center bg-transparent border-0 text-base font-mono font-bold text-emerald-300/85 focus:outline-none [appearance:textfield]"
                  />
                </label>

                <label className="rounded-lg bg-[#0d0b0d]/85 border border-amber-500/22 px-3 py-2 space-y-1 shadow-inner focus-within:border-amber-400/55 transition-colors">
                  <span className="text-[10px] uppercase tracking-[0.12em] text-amber-200/70 block text-center">
                    {t('sheet.ac', 'КД')}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={activeChar.ac ?? 10}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, '');
                      onUpdateChar({ ac: clean === '' ? '' : parseInt(clean, 10) });
                    }}
                    className="w-full text-center bg-transparent border-0 text-base font-mono font-bold text-slate-100 focus:outline-none [appearance:textfield]"
                  />
                </label>

                <label className="rounded-lg bg-[#0d0b0d]/85 border border-amber-500/22 px-3 py-2 space-y-1 shadow-inner focus-within:border-amber-400/55 transition-colors col-span-2 sm:col-span-1">
                  <span className="text-[10px] uppercase tracking-[0.12em] text-amber-200/70 block text-center">
                    {t('sheet.speed', 'Скорость')}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={activeChar.speed ?? 30}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, '');
                      onUpdateChar({ speed: clean === '' ? '' : parseInt(clean, 10) });
                    }}
                    className="w-full text-center bg-transparent border-0 text-base font-mono font-bold text-slate-200 focus:outline-none [appearance:textfield]"
                  />
                </label>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-500/30" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-200/85 shrink-0">
                    {t('special.abilitiesHeading', 'Характеристики без ограничений')}
                  </span>
                  <div className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-500/30" />
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {ABILITIES.map((ab) => {
                    const val = activeChar.stats?.[ab.key] ?? 10;
                    const mod = getModifier(val);
                    return (
                      <div
                        key={ab.key}
                        className="relative rounded-xl bg-gradient-to-b from-[#1c1714] via-[#131011] to-[#0b090a] border border-amber-500/30 px-2 pt-2.5 pb-2 text-center shadow-[inset_0_1px_0_rgba(245,213,138,0.12),0_4px_14px_rgba(0,0,0,0.45)] focus-within:border-amber-400/70 transition-colors"
                      >
                        <span aria-hidden="true" className="pointer-events-none absolute top-1 left-1 w-2 h-2 border-t border-l border-amber-400/35" />
                        <span aria-hidden="true" className="pointer-events-none absolute top-1 right-1 w-2 h-2 border-t border-r border-amber-400/35" />
                        <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200/75">
                          {t(`abilityShort.${ab.key}`, ab.short)}
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={val}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const clean = e.target.value.replace(/\D/g, '').slice(0, 2);
                            handleStatChange(ab.key, clean);
                          }}
                          className="w-full mt-1 text-center bg-transparent border-0 border-b border-amber-500/20 pb-1 font-mono text-lg font-extrabold text-amber-100 focus:outline-none focus:border-amber-400/60 [appearance:textfield]"
                        />
                        <div className="mt-1.5 inline-flex items-center justify-center min-w-[34px] px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-400/25 text-[11px] font-mono font-bold text-amber-200/90">
                          {formatMod(mod)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-200/85">
                    {t('special.subclassesHeading', 'Подклассы ({count})').replace('{count}', String(allSubclasses.length))}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {t('special.subclassesMultiHint', 'Можно выбрать сразу несколько')}
                  </span>
                </div>

                {allSubclasses.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {allSubclasses.map((scName) => (
                      <span
                        key={scName}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#241d17] border border-amber-400/35 text-xs font-semibold text-amber-100"
                      >
                        <span>{scName}</span>
                        <button
                          type="button"
                          onClick={() => toggleSpecialSubclass(scName)}
                          className="text-slate-400 hover:text-rose-300 cursor-pointer transition-colors"
                          title={t('special.removeSubclass', 'Убрать подкласс')}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = specialCustomSubclass.trim();
                    if (!trimmed) return;
                    if (!allSubclasses.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
                      toggleSpecialSubclass(trimmed);
                    }
                    setSpecialCustomSubclass('');
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={specialCustomSubclass}
                    onChange={(e) => setSpecialCustomSubclass(e.target.value)}
                    placeholder={t('special.customSubclassPlaceholder', 'Добавить любой подкласс вручную (или из другого класса)...')}
                    className="flex-1 px-3 py-2 rounded-lg bg-[#0d0b0d]/90 border border-amber-500/25 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-lg bg-[#241d16] hover:bg-[#30261c] border border-amber-400/40 text-xs font-bold text-amber-200 flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t('common.add', 'Добавить')}
                  </button>
                </form>

                {(() => {
                  const matchedCls = findClassEntry(
                    classesCatalog,
                    activeChar.classId,
                    activeChar.className
                  );
                  const clsSubs = Array.isArray(matchedCls?.subclasses)
                    ? matchedCls.subclasses
                    : [];
                  if (clsSubs.length === 0) return null;
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1 ud-homm-scroll">
                      {clsSubs.map((sub) => {
                        const isPicked = allSubclasses.some(
                          (s) => s.toLowerCase() === String(sub.name || '').trim().toLowerCase()
                        );
                        return (
                          <button
                            key={sub.name}
                            type="button"
                            onClick={() => toggleSpecialSubclass(sub.name)}
                            className={`px-3 py-2 rounded-lg border text-left text-xs flex items-center justify-between gap-2 transition-all cursor-pointer ${
                              isPicked
                                ? 'bg-[#2a2118] border-amber-400/55 text-amber-100 font-bold shadow-inner'
                                : 'bg-[#0d0b0d]/70 border-slate-800/90 hover:border-amber-500/35 text-slate-300 hover:text-amber-100'
                            }`}
                          >
                            <span className="truncate">
                              {localizeSubclassName(sub.name, language)}
                            </span>
                            {isPicked && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-t border-amber-500/20 bg-[#0d0b0d]/90">
              {isSpecial ? (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateChar({ isSpecial: false });
                    showToast(t('special.disabledToast', 'Особый режим Мастера отключён'));
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#241315] hover:bg-[#31191c] border border-rose-500/35 text-xs font-semibold text-rose-200/90 cursor-pointer transition-colors"
                >
                  {t('special.disableBtn', 'Отключить особый режим')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateChar({ isSpecial: true });
                    showToast(t('special.enabledToast', 'Особый режим Мастера включён — все ограничения сняты!'));
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#2a1d36] hover:bg-[#362547] border border-purple-400/55 text-xs font-bold text-purple-100 cursor-pointer transition-colors flex items-center gap-1.5"
                >
                  <Crown className="w-3.5 h-3.5 text-purple-300" />
                  <span>{t('special.enableBtn', 'Включить особый режим')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSpecialModalOpen(false)}
                className="ud-btn-gold px-5 py-2 rounded-lg text-xs font-bold cursor-pointer"
              >
                {t('common.done', 'Готово')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <ConditionsModal
        open={conditionsModalOpen}
        activeConditions={Array.isArray(activeChar.conditions) ? activeChar.conditions : []}
        onToggle={(condId) => {
          const current = Array.isArray(activeChar.conditions) ? activeChar.conditions : [];
          const next = current.includes(condId)
            ? current.filter((id) => id !== condId)
            : [...current, condId];
          onUpdateChar({ conditions: next });
        }}
        onClearAll={() => onUpdateChar({ conditions: [] })}
        onClose={() => setConditionsModalOpen(false)}
      />
    </div>
  );
}
