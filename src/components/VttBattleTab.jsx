import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  arrayUnion, collection, doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, addDoc
} from 'firebase/firestore';
import {
  LogOut, DoorOpen, Image as ImageIcon, CloudRain, CloudSun, Volume2, VolumeX, X,
  Skull, Sword, Crown, Check, Trash2, Eye,
  Users, UserPlus, EyeOff, Move, Ruler, Pencil, Circle, Triangle, Minus,
  Square, Grid, ZoomOut, ZoomIn, RotateCcw, SkipForward, MessageSquare, Settings, Crosshair,
  SlidersHorizontal, Hand, Send, Plus, Undo2, Eraser,
  Shield, FlaskConical, ArrowDownToLine, Sparkles, Ghost, CircleDot, Copy, CloudFog, BrickWall
} from 'lucide-react';
import { db, appId } from '../firebase.js';
import { useI18n } from '../i18n/useI18n.js';
import {
  AOE_COLORS,
  TOKEN_BORDER_COLORS,
  TOKEN_CONDITIONS,
  TOKEN_FRAMES,
  TOKEN_AURAS,
  TOKEN_AURA_RADII
} from '../constants/dnd.js';
import {
  DEFAULT_WEATHER_CONFIG,
  normalizeWeatherConfig,
  hasAnyWeatherEnabled,
  clearAllWeatherConfig
} from '../constants/weather.js';
import { formatMod, getModifier, getProficiencyBonus, generateCode, createUniqueId, getNowTimestamp, rollSingleDie, getBreakdownSegmentStyle } from '../utils/dndHelpers.js';
import { uploadMediaImage } from '../utils/mediaStorage.js';
import VttEnemyInspector from './vtt/VttEnemyInspector.jsx';
import VttAddCreatureModal from './vtt/VttAddCreatureModal.jsx';
import InitiativeRollOverlay from './vtt/InitiativeRollOverlay.jsx';
import VttWeatherGpuOverlay from './VttWeatherGpuOverlay.jsx';
import VttWeatherControls from './VttWeatherControls.jsx';
import TokenFrameVisual from './TokenFrameVisual.jsx';
import DiceFormulaText from './DiceFormulaText.jsx';
import SpiritualWeaponVisual from './SpiritualWeaponVisual.jsx';
import {
  SPIRITUAL_WEAPON_FORMS,
  SPIRITUAL_WEAPON_COLORS,
  getSpiritualWeaponColorMeta,
  getSpiritualWeaponDamageDice
} from '../constants/spiritualWeapon.js';
import SpiritualWeaponModal from './SpiritualWeaponModal.jsx';
import SummonVfxOverlay from './SummonVfxOverlay.jsx';
import BossEntranceOverlay from './BossEntranceOverlay.jsx';
import {
  BOSS_ENTRANCE_DURATION_MS,
  DEFAULT_BOSS_ENTRANCE_CONFIG,
  resolveBossEntranceConfig,
  shouldUseBossEntrance
} from '../utils/bossEntrance.js';
import { SUMMON_VFX_THEMES, getSummonVfxMeta } from '../constants/summonVfx.js';
import { SummonSigilIcon } from './FantasyIcons.jsx';
import { getBestiaryArtwork, getBestiaryCardImage } from '../constants/bestiaryArt.js';
import FogOfWarLayer from './vtt/FogOfWarLayer.jsx';
import WallsControlPanel from './vtt/WallsControlPanel.jsx';
import {
  FOG_MAX_SHAPES,
  FOG_MAX_WALLS,
  normalizeFogState,
  roundNorm,
  findNearestWall,
  getBlockingWallSegments,
  isTokenHiddenByFog
} from '../utils/fogOfWar.js';

function resolveEnemyTokenVisual(tok) {
  const artMeta = tok?.monsterId ? getBestiaryArtwork(tok.monsterId) : null;
  const rawAvatar = tok?.avatar || '';
  const avatar = rawAvatar || (tok?.monsterId ? getBestiaryCardImage({ id: tok.monsterId }) : '') || '';
  const isUsingBestiaryArt = Boolean(
    artMeta && (!rawAvatar || rawAvatar === artMeta.thumbUrl || rawAvatar === artMeta.url)
  );
  return {
    avatar,
    imageFit: isUsingBestiaryArt
      ? rawAvatar
        ? tok?.tokenImageFit || 'cover'
        : 'cover'
      : tok?.tokenImageFit || 'contain',
    imagePosition: isUsingBestiaryArt ? artMeta.objectPosition || '50% 22%' : '50% 50%'
  };
}

function WispToolIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.4C14.8 5.4 17.4 8.2 17.4 12C17.4 15.4 15 18 12 18.3C9 18 6.6 15.4 6.6 12C6.6 8.2 9.2 5.4 12 2.4Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12.4" r="2.6" fill="currentColor" />
      <path
        d="M9.6 19C10.9 20.5 12.8 21.3 15 21.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="5.2" cy="7.4" r="1.15" fill="currentColor" />
      <circle cx="18.8" cy="6.6" r="1.2" fill="currentColor" />
    </svg>
  );
}

function TokenConditionIcon({ id, className = 'w-3 h-3' }) {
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

function hexToRgba(hex, alpha = 1) {
  if (!hex || typeof hex !== 'string') return `rgba(251, 191, 36, ${alpha})`;
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map((ch) => ch + ch).join('')
    : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return `rgba(251, 191, 36, ${alpha})`;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function buildMonsterStatblockSnapshot(monster) {
  if (!monster) return null;
  const rawStats = monster.stats || {};
  return {
    creatureType: monster.creatureType || monster.type || 'Существо',
    size: monster.size || 'Средний',
    cr: monster.cr || '1/4',
    hpFormula: monster.hpFormula || '',
    speed: monster.speed || '30 фт.',
    stats: {
      str: Number(rawStats.str ?? 10),
      dex: Number(rawStats.dex ?? 10),
      con: Number(rawStats.con ?? 10),
      int: Number(rawStats.int ?? 10),
      wis: Number(rawStats.wis ?? 10),
      cha: Number(rawStats.cha ?? 10)
    },
    skills: monster.skills || '',
    resistances: monster.resistances || '',
    senses: monster.senses || '',
    languages: monster.languages || '',
    traits: monster.traits || '',
    actions: Array.isArray(monster.actions)
      ? monster.actions.map((act, idx) => ({
          id: act?.id || `act_${idx}`,
          name: act?.name || 'Действие',
          bonus: act?.bonus || '',
          damage: act?.damage || '',
          desc: act?.desc || ''
        }))
      : [],
    legendaryActionsMax: Math.max(0, Math.min(5, Number(monster.legendaryActionsMax) || 0)),
    bossEntrance:
      typeof monster.bossEntrance === 'boolean'
        ? monster.bossEntrance
        : Number(monster.legendaryActionsMax) > 0,
    ...(monster.bossEntranceConfig && typeof monster.bossEntranceConfig === 'object'
      ? { bossEntranceConfig: monster.bossEntranceConfig }
      : {}),
    legendaryActionsNote: monster.legendaryActionsNote || '',
    legendaryActions: Array.isArray(monster.legendaryActions)
      ? monster.legendaryActions.map((act, idx) => ({
          id: act?.id || `leg_${idx}`,
          name: act?.name || 'Легендарное действие',
          cost: Math.max(1, Math.min(3, Number(act?.cost) || 1)),
          bonus: act?.bonus || '',
          damage: act?.damage || '',
          desc: act?.desc || ''
        }))
      : [],
    spellcasting: {
      enabled: Boolean(monster.spellcasting?.enabled),
      ability: monster.spellcasting?.ability || 'int',
      saveDc: Number(monster.spellcasting?.saveDc ?? 13),
      attackBonus: monster.spellcasting?.attackBonus || '',
      slots: {
        1: Number(monster.spellcasting?.slots?.[1]) || 0,
        2: Number(monster.spellcasting?.slots?.[2]) || 0,
        3: Number(monster.spellcasting?.slots?.[3]) || 0,
        4: Number(monster.spellcasting?.slots?.[4]) || 0,
        5: Number(monster.spellcasting?.slots?.[5]) || 0,
        6: Number(monster.spellcasting?.slots?.[6]) || 0,
        7: Number(monster.spellcasting?.slots?.[7]) || 0,
        8: Number(monster.spellcasting?.slots?.[8]) || 0,
        9: Number(monster.spellcasting?.slots?.[9]) || 0
      },
      note: monster.spellcasting?.note || ''
    },
    spells: Array.isArray(monster.spells)
      ? monster.spells.map((sp, idx) => ({
          id: sp?.id || `msp_${idx}`,
          name: sp?.name || 'Заклинание',
          level: Math.max(0, Math.min(9, Number(sp?.level) || 0)),
          school: sp?.school || '',
          castingTime: sp?.castingTime || '',
          range: sp?.range || '',
          components: sp?.components || '',
          duration: sp?.duration || '',
          concentration: Boolean(sp?.concentration),
          attackBonus: sp?.attackBonus || '',
          damage: sp?.damage || '',
          usageType: sp?.usageType || (Number(sp?.level) === 0 ? 'atWill' : 'slot'),
          usesPerDay: Math.max(0, Number(sp?.usesPerDay) || 0),
          description: sp?.description || ''
        }))
      : []
  };
}

function findNearestFreeTile({
  originX,
  originY,
  sizeCells = 1,
  existingTokens = [],
  gridSize = 50,
  offsetX = 0,
  offsetY = 0,
  maxRing = 16
}) {
  const gs = Math.max(10, Number(gridSize) || 50);
  const szCells = Math.max(1, Number(sizeCells) || 1);
  const baseCol = Math.max(0, Math.round((Number(originX || 0) - offsetX) / gs));
  const baseRow = Math.max(0, Math.round((Number(originY || 0) - offsetY) / gs));
  const pad = gs * 0.12;

  const isRectFree = (cx, cy) => {
    const cRight = cx + gs * szCells;
    const cBottom = cy + gs * szCells;
    return !existingTokens.some((t) => {
      const tx = Number(t?.x) || 0;
      const ty = Number(t?.y) || 0;
      const tSize = gs * Math.max(1, Number(t?.size) || 1);
      const tRight = tx + tSize;
      const tBottom = ty + tSize;
      return (
        cx + pad < tRight &&
        cRight - pad > tx &&
        cy + pad < tBottom &&
        cBottom - pad > ty
      );
    });
  };

  const startX = baseCol * gs + offsetX;
  const startY = baseRow * gs + offsetY;
  if (isRectFree(startX, startY)) {
    return { x: Math.round(startX), y: Math.round(startY) };
  }

  for (let ring = 1; ring <= maxRing; ring++) {
    const candidates = [];
    for (let dc = -ring; dc <= ring; dc++) {
      for (let dr = -ring; dr <= ring; dr++) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== ring) continue;
        const col = baseCol + dc;
        const row = baseRow + dr;
        if (col < 0 || row < 0) continue;
        candidates.push({ col, row, distSq: dc * dc + dr * dr });
      }
    }
    candidates.sort((a, b) => a.distSq - b.distSq || a.row - b.row || a.col - b.col);
    for (const c of candidates) {
      const cx = c.col * gs + offsetX;
      const cy = c.row * gs + offsetY;
      if (isRectFree(cx, cy)) {
        return { x: Math.round(cx), y: Math.round(cy) };
      }
    }
  }

  return { x: Math.round(startX), y: Math.round(startY) };
}

export default function VttBattleTab({
  user,
  effectiveUid,
  profile,
  updateProfile,
  activeChar,
  characters = [],
  bestiaryEntries,
  roomCode,
  setRoomCode,
  roomInput,
  setRoomInput,
  roomData,
  allRoomsList,
  tokens,
  roomLogs,
  showToast,
  onRoll,
  onOpenBestiaryPicker = null,
  pendingBattleSpawns = null,
  onConsumeBattleSpawns = null
}) {
  const actorUid = effectiveUid || user?.uid || '';
  const isOwnedByActor = (ownerId) =>
    Boolean(ownerId && ((actorUid && ownerId === actorUid) || (user?.uid && ownerId === user.uid)));
  const hasRoomData = Boolean(roomData);
  const isRoomDM = Boolean(roomData?.hostId && isOwnedByActor(roomData.hostId));
  const isDmModeActive = isRoomDM && profile.role === 'dm';
  const canCreateRoom = profile.role === 'dm';

  const [pan, setPan] = useState({ x: 40, y: 40 });
  const [zoom, setZoom] = useState(1);
  const [tool, setTool] = useState('move');
  const [drawColor, setDrawColor] = useState('#f97316');
  const [aoeDrawStyle, setAoeDrawStyle] = useState(() => {
    try {
      const saved = localStorage.getItem('ultima_draconis_aoe_style');
      return saved === 'smooth' || saved === 'grid' ? saved : 'grid';
    } catch {
      return 'grid';
    }
  });
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [fogMode, setFogMode] = useState('reveal');
  const [fogShapeTool, setFogShapeTool] = useState('rect');
  const [fogBrushRadius, setFogBrushRadius] = useState(0.06);
  const [fogDraftShape, setFogDraftShape] = useState(null);
  const [fogCursorNorm, setFogCursorNorm] = useState(null);
  const fogRectOriginRef = useRef(null);
  const [wallsPanelOpen, setWallsPanelOpen] = useState(false);
  const [wallTool, setWallTool] = useState('wall');
  const [snapWallsToGrid, setSnapWallsToGrid] = useState(true);
  const [showWallsOverlay, setShowWallsOverlay] = useState(true);
  const [wallAnchorNorm, setWallAnchorNorm] = useState(null);
  const [wallCursorNorm, setWallCursorNorm] = useState(null);
  const [hoveredWallId, setHoveredWallId] = useState(null);
  const { t, language } = useI18n();
  const tr = t;
  if (!isDmModeActive && (tool === 'fog' || wallsPanelOpen)) {
    if (tool === 'fog') setTool('move');
    if (wallsPanelOpen) setWallsPanelOpen(false);
    setFogCursorNorm(null);
    setFogDraftShape(null);
    setWallAnchorNorm(null);
    setWallCursorNorm(null);
    setHoveredWallId(null);
  }
  useEffect(() => {
    if (!isDmModeActive) {
      fogRectOriginRef.current = null;
    }
  }, [isDmModeActive]);
  useEffect(() => {
    if (!wallsPanelOpen || !wallAnchorNorm) return undefined;
    const onKeyDown = (ev) => {
      if (ev.key === 'Escape') {
        setWallAnchorNorm(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [wallsPanelOpen, wallAnchorNorm]);
  const [joinCodeOpen, setJoinCodeOpen] = useState(false);
  const [createTableModalOpen, setCreateTableModalOpen] = useState(false);
  const [newTableName, setNewTableName] = useState('');
  const [editingRoomCode, setEditingRoomCode] = useState('');
  const [editingRoomName, setEditingRoomName] = useState('');
  const [copiedRoomCode, setCopiedRoomCode] = useState('');
  const [confirmDeleteRoom, setConfirmDeleteRoom] = useState(null);
  const [deletingRoomCode, setDeletingRoomCode] = useState('');
  const [localRoomNames, setLocalRoomNames] = useState({});
  const [localWeatherEnabled, setLocalWeatherEnabled] = useState(true);
  const [weatherSoundEnabled, setWeatherSoundEnabled] = useState(false);
  const [weatherSoundVolume, setWeatherSoundVolume] = useState(() => {
    try {
      const raw = Number(localStorage.getItem('ultima_draconis_weather_volume'));
      if (Number.isFinite(raw) && raw >= 0 && raw <= 1) return raw;
    } catch {}
    return 0.75;
  });

  useEffect(() => {
    try {
      localStorage.setItem('ultima_draconis_weather_volume', String(weatherSoundVolume));
    } catch {}
  }, [weatherSoundVolume]);

  useEffect(() => {
    try {
      localStorage.setItem('ultima_draconis_aoe_style', aoeDrawStyle);
    } catch {}
  }, [aoeDrawStyle]);

  const mapsList = Array.isArray(roomData?.maps) ? roomData.maps : [];
  const playersMapId = roomData?.activeMapId || '';
  const playersValidMap = playersMapId ? mapsList.find((m) => m.id === playersMapId) || null : null;
  const dmDesiredMapId = roomData?.dmMapId || playersMapId;
  const dmValidMap = dmDesiredMapId ? mapsList.find((m) => m.id === dmDesiredMapId) || null : null;
  const viewedMapObj =
    isDmModeActive && mapsList.length > 0
      ? dmValidMap || playersValidMap || null
      : playersValidMap || null;
  const viewedMapId = viewedMapObj ? viewedMapObj.id : playersMapId;
  const displayedMapImage = viewedMapObj ? viewedMapObj.image || '' : roomData?.mapImage || '';
  const isDmPreviewingMap =
    isDmModeActive && Boolean(viewedMapId) && viewedMapId !== playersMapId;

  const activeGridEnabled = viewedMapObj?.gridEnabled ?? roomData?.gridEnabled ?? true;
  const activeGridSize = Number(viewedMapObj?.gridSize ?? roomData?.gridSize) || 50;
  const activeGridOffsetX = Number(viewedMapObj?.gridOffsetX ?? roomData?.gridOffsetX) || 0;
  const activeGridOffsetY = Number(viewedMapObj?.gridOffsetY ?? roomData?.gridOffsetY) || 0;
  const activeGridColor = viewedMapObj?.gridColor || roomData?.gridColor || '#f59e0b';
  const activeGridOpacity = viewedMapObj?.gridOpacity ?? roomData?.gridOpacity ?? 0.35;
  const legacyWeatherType = viewedMapObj?.weatherType ?? roomData?.weatherType ?? 'none';
  const legacyWeatherIntensity =
    viewedMapObj?.weatherIntensity ?? roomData?.weatherIntensity ?? 0.65;
  const remoteWeatherConfig = normalizeWeatherConfig(
    viewedMapObj?.weatherConfig ?? roomData?.weatherConfig,
    legacyWeatherType,
    legacyWeatherIntensity
  );
  const weatherScopeKey = `${roomCode || ''}::${viewedMapId || 'root'}`;
  const [weatherDraft, setWeatherDraft] = useState(null);
  const weatherSyncTimerRef = useRef(null);

  const activeWeatherConfig =
    weatherDraft && weatherDraft.key === weatherScopeKey
      ? weatherDraft.config
      : remoteWeatherConfig;
  const isAnyWeatherActive = hasAnyWeatherEnabled(activeWeatherConfig);

  const mapScopedTokens = useMemo(
    () =>
      tokens.filter((t) => {
        if (t.type === 'player') {
          return !isDmPreviewingMap || (Boolean(actorUid) && t.ownerId === actorUid);
        }
        const tokenMapId = t.mapId || playersMapId || '';
        return tokenMapId === (viewedMapId || '');
      }),
    [tokens, isDmPreviewingMap, actorUid, playersMapId, viewedMapId]
  );

  const weatherAudioRef = useRef({
    ctx: null,
    masterGain: null,
    thunderBus: null,
    noiseBuffer: null,
    thunderBuffers: null,
    channels: null,
    timers: [],
    nightOn: false,
    nightIntensity: 0.55,
    soundOn: false
  });

  const stopWeatherAudioNodes = () => {
    const wa = weatherAudioRef.current;
    wa.timers.forEach((id) => {
      clearInterval(id);
      clearTimeout(id);
    });
    wa.timers = [];
    if (wa.channels) {
      wa.channels.nodes.forEach((node) => {
        try {
          if (typeof node.stop === 'function') node.stop();
          if (typeof node.disconnect === 'function') node.disconnect();
        } catch {}
      });
      wa.channels = null;
    }
  };

  const ensureWeatherAudioContext = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    const wa = weatherAudioRef.current;
    if (!wa.ctx) {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(ctx.destination);

      const thunderBus = ctx.createDynamicsCompressor();
      thunderBus.threshold.value = -12;
      thunderBus.knee.value = 10;
      thunderBus.ratio.value = 5;
      thunderBus.attack.value = 0.002;
      thunderBus.release.value = 0.28;
      thunderBus.connect(masterGain);

      const sampleRate = ctx.sampleRate;
      const length = sampleRate * 4;
      const noiseBuffer = ctx.createBuffer(1, length, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }

      // Физическое моделирование 3 стерео-буферов грома (импульсы сегментов молнии + атмосферное затухание)
      const buildThunderBuffer = () => {
        const durSec = 6.2;
        const nSamples = Math.floor(sampleRate * durSec);
        const buf = ctx.createBuffer(2, nSamples, sampleRate);
        const L = buf.getChannelData(0);
        const R = buf.getChannelData(1);

        // Огибающая прихода волн от 48 ломаных сегментов канала молнии
        const envL = new Float32Array(nSamples);
        const envR = new Float32Array(nSamples);

        // 1) Первые острые разряды лидера (треск воздуха 0..0.18с)
        for (let k = 0; k < 10; k++) {
          const tSec = Math.random() * 0.16;
          const idx = Math.floor(tSec * sampleRate);
          const len = Math.floor((0.015 + Math.random() * 0.04) * sampleRate);
          const amp = 0.55 + Math.random() * 0.75;
          const pan = 0.35 + Math.random() * 0.3;
          const rDelay = Math.floor((Math.random() - 0.5) * 0.008 * sampleRate);
          for (let j = 0; j < len && idx + j < nSamples; j++) {
            const p = j / len;
            const e = amp * Math.pow(1 - p, 2.2) * (j < 60 ? j / 60 : 1);
            envL[idx + j] += e * (1.2 - pan);
            const ri = idx + j + rDelay;
            if (ri >= 0 && ri < nSamples) envR[ri] += e * (0.4 + pan);
          }
        }

        // 2) Основная ударная волна + неровные раскаты от ветвей и облаков (0.06..5.0с)
        for (let k = 0; k < 44; k++) {
          const isMain = k < 14;
          const tSec = isMain
            ? 0.05 + Math.pow(Math.random(), 1.35) * 0.85
            : 0.75 + Math.pow(Math.random(), 1.1) * 4.1;
          const idx = Math.floor(tSec * sampleRate);
          const decaySec = isMain ? 0.22 + Math.random() * 0.38 : 0.45 + Math.random() * 0.85;
          const len = Math.floor(decaySec * sampleRate);
          const distAtten = Math.exp(-tSec * 0.36);
          const amp = (isMain ? 0.85 + Math.random() * 0.8 : 0.4 + Math.random() * 0.75) * distAtten;
          const pan = Math.random();
          const haas = Math.floor((Math.random() - 0.5) * 0.018 * sampleRate);
          for (let j = 0; j < len && idx + j < nSamples; j++) {
            const p = j / len;
            const attack = j < 240 ? j / 240 : 1;
            const e = amp * attack * Math.exp(-p * 3.4);
            envL[idx + j] += e * (1.15 - pan * 0.65);
            const ri = idx + j + haas;
            if (ri >= 0 && ri < nSamples) envR[ri] += e * (0.5 + pan * 0.65);
          }
        }

        // Заполняем хаотичным широкополосным давлением + 2-каскадное атмосферное поглощение ВЧ по дистанции
        let l1 = 0, l2 = 0, r1 = 0, r2 = 0;
        let modL = 0, modR = 0;
        let peak = 0.001;
        for (let i = 0; i < nSamples; i++) {
          const t = i / sampleRate;
          // Медленная воздушная турбулентность для живой текстуры раската
          modL = 0.9994 * modL + (Math.random() * 2 - 1) * 0.04;
          modR = 0.9994 * modR + (Math.random() * 2 - 1) * 0.04;

          const nL = (Math.random() * 2 - 1) * envL[i] * (0.75 + Math.abs(modL) * 4.5);
          const nR = (Math.random() * 2 - 1) * envR[i] * (0.75 + Math.abs(modR) * 4.5);

          // Частота среза воздуха падает с временем прихода волны (от 4500 Гц у вспышки до 70 Гц вдали)
          const cutoff = 68 + 4200 * Math.exp(-t * 2.15);
          const alpha = Math.min(0.92, (2 * Math.PI * cutoff) / (sampleRate + 2 * Math.PI * cutoff));

          l1 += alpha * (nL - l1);
          l2 += alpha * (l1 - l2);
          r1 += alpha * (nR - r1);
          r2 += alpha * (r1 - r2);

          // Добавим лёгкую асимметрию давления (реальная N-волна)
          const sL = Math.tanh(l2 * 2.2);
          const sR = Math.tanh(r2 * 2.2);
          L[i] = sL;
          R[i] = sR;
          if (Math.abs(sL) > peak) peak = Math.abs(sL);
          if (Math.abs(sR) > peak) peak = Math.abs(sR);
        }

        const norm = 0.94 / peak;
        for (let i = 0; i < nSamples; i++) {
          L[i] *= norm;
          R[i] *= norm;
        }
        return buf;
      };

      const thunderBuffers = [
        buildThunderBuffer(),
        buildThunderBuffer(),
        buildThunderBuffer()
      ];

      wa.ctx = ctx;
      wa.masterGain = masterGain;
      wa.thunderBus = thunderBus;
      wa.noiseBuffer = noiseBuffer;
      wa.thunderBuffers = thunderBuffers;
    }

    if (wa.ctx.state === 'suspended') {
      wa.ctx.resume().catch(() => {});
    }

    if (!wa.channels && wa.ctx && wa.masterGain && wa.noiseBuffer) {
      const { ctx, masterGain, noiseBuffer } = wa;
      const nodes = [];

      // 1. Канал дождя
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;
      const rainHp = ctx.createBiquadFilter();
      rainHp.type = 'highpass';
      rainHp.frequency.value = 600;
      const rainLp = ctx.createBiquadFilter();
      rainLp.type = 'lowpass';
      rainLp.frequency.value = 3800;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.0001;
      rainSrc.connect(rainHp);
      rainHp.connect(rainLp);
      rainLp.connect(rainGain);
      rainGain.connect(masterGain);
      rainSrc.start();
      nodes.push(rainSrc, rainHp, rainLp, rainGain);

      // 2. Канал ветра (с плавными порывами LFO)
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuffer;
      windSrc.loop = true;
      const windBp = ctx.createBiquadFilter();
      windBp.type = 'bandpass';
      windBp.frequency.value = 320;
      windBp.Q.value = 2.0;
      const windLfo = ctx.createOscillator();
      windLfo.type = 'sine';
      windLfo.frequency.value = 0.22;
      const windLfoGain = ctx.createGain();
      windLfoGain.gain.value = 140;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.0001;
      windLfo.connect(windLfoGain);
      windLfoGain.connect(windBp.frequency);
      windSrc.connect(windBp);
      windBp.connect(windGain);
      windGain.connect(masterGain);
      windSrc.start();
      windLfo.start();
      nodes.push(windSrc, windBp, windLfo, windLfoGain, windGain);

      // 3. Канал снега (мягкий зимний шелест)
      const snowSrc = ctx.createBufferSource();
      snowSrc.buffer = noiseBuffer;
      snowSrc.loop = true;
      const snowBp = ctx.createBiquadFilter();
      snowBp.type = 'bandpass';
      snowBp.frequency.value = 540;
      snowBp.Q.value = 2.8;
      const snowGain = ctx.createGain();
      snowGain.gain.value = 0.0001;
      snowSrc.connect(snowBp);
      snowBp.connect(snowGain);
      snowGain.connect(masterGain);
      snowSrc.start();
      nodes.push(snowSrc, snowBp, snowGain);

      // 4. Канал тумана (глубокий низинный гул)
      const fogSrc = ctx.createBufferSource();
      fogSrc.buffer = noiseBuffer;
      fogSrc.loop = true;
      const fogBp = ctx.createBiquadFilter();
      fogBp.type = 'bandpass';
      fogBp.frequency.value = 210;
      fogBp.Q.value = 3.2;
      const fogGain = ctx.createGain();
      fogGain.gain.value = 0.0001;
      fogSrc.connect(fogBp);
      fogBp.connect(fogGain);
      fogGain.connect(masterGain);
      fogSrc.start();
      nodes.push(fogSrc, fogBp, fogGain);

      // 5. Канал ночи (тихий ночной бриз + сверчки)
      const nightSrc = ctx.createBufferSource();
      nightSrc.buffer = noiseBuffer;
      nightSrc.loop = true;
      const nightLp = ctx.createBiquadFilter();
      nightLp.type = 'lowpass';
      nightLp.frequency.value = 280;
      const nightGain = ctx.createGain();
      nightGain.gain.value = 0.0001;
      nightSrc.connect(nightLp);
      nightLp.connect(nightGain);
      nightGain.connect(masterGain);
      nightSrc.start();
      nodes.push(nightSrc, nightLp, nightGain);

      const cricketTimer = setInterval(() => {
        if (!wa.ctx || !wa.soundOn || !wa.nightOn) return;
        if (Math.random() > 0.7) return;
        const now = wa.ctx.currentTime;
        const chirpLevel = 0.012 + (1 - Math.abs(wa.nightIntensity - 0.5)) * 0.015;
        for (let i = 0; i < 3; i++) {
          const startAt = now + i * 0.095;
          const chirp = wa.ctx.createOscillator();
          chirp.type = 'sine';
          chirp.frequency.setValueAtTime(3900 + Math.random() * 250, startAt);

          const cGain = wa.ctx.createGain();
          cGain.gain.setValueAtTime(0.0001, startAt);
          cGain.gain.linearRampToValueAtTime(chirpLevel, startAt + 0.016);
          cGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.065);

          chirp.connect(cGain);
          cGain.connect(masterGain);
          chirp.start(startAt);
          chirp.stop(startAt + 0.075);
        }
      }, 3600);
      wa.timers.push(cricketTimer);

      wa.channels = {
        nodes,
        rainGain,
        rainLp,
        windGain,
        windBp,
        windLfoGain,
        snowGain,
        fogGain,
        nightGain
      };
    }

    return wa;
  };

  const handleLightningAudioStrike = useCallback((lightningStrength = 0.5) => {
    const wa = weatherAudioRef.current;
    if (!wa.ctx || !wa.thunderBus || !wa.thunderBuffers?.length || !wa.soundOn) return;
    try {
      const ctx = wa.ctx;
      const bus = wa.thunderBus;
      const power = Math.max(0.3, Math.min(1.0, lightningStrength));
      const isClose = Math.random() < 0.62 || power > 0.65;
      const buf = wa.thunderBuffers[Math.floor(Math.random() * wa.thunderBuffers.length)];

      const t0 = ctx.currentTime + (isClose ? 0.02 + Math.random() * 0.05 : 0.22 + Math.random() * 0.28);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.88 + Math.random() * 0.24;

      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'lowpass';
      airFilter.frequency.setValueAtTime(isClose ? 5200 : 720, t0);
      airFilter.frequency.exponentialRampToValueAtTime(isClose ? 150 : 95, t0 + 4.8);

      const tGain = ctx.createGain();
      const peak = (isClose ? 0.96 : 0.62) * (0.45 + power * 0.55);
      tGain.gain.setValueAtTime(0.0001, t0);
      tGain.gain.linearRampToValueAtTime(peak, t0 + (isClose ? 0.015 : 0.14));
      tGain.gain.setValueAtTime(peak, t0 + 3.6);
      tGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 6.0);

      src.connect(airFilter);
      airFilter.connect(tGain);
      tGain.connect(bus);

      src.start(t0, isClose ? 0 : 0.18 + Math.random() * 0.25);
      src.stop(t0 + 6.15);
    } catch {}
  }, []);

  useEffect(() => {
    const shouldPlay =
      Boolean(roomCode) &&
      hasRoomData &&
      localWeatherEnabled &&
      weatherSoundEnabled &&
      isAnyWeatherActive;

    const wa = weatherAudioRef.current;
    wa.soundOn = shouldPlay;
    wa.nightOn = Boolean(activeWeatherConfig.night.enabled);
    wa.nightIntensity = activeWeatherConfig.night.intensity;

    if (!shouldPlay) {
      if (wa.ctx && wa.masterGain) {
        try {
          const now = wa.ctx.currentTime;
          wa.masterGain.gain.setTargetAtTime(0.0001, now, 0.26);
          if (wa.channels) {
            wa.channels.rainGain.gain.setTargetAtTime(0.0001, now, 0.25);
            wa.channels.windGain.gain.setTargetAtTime(0.0001, now, 0.25);
            wa.channels.snowGain.gain.setTargetAtTime(0.0001, now, 0.25);
            wa.channels.fogGain.gain.setTargetAtTime(0.0001, now, 0.25);
            wa.channels.nightGain.gain.setTargetAtTime(0.0001, now, 0.25);
          }
        } catch {}
      }
      return;
    }

    const ensured = ensureWeatherAudioContext();
    if (!ensured || !ensured.ctx || !ensured.masterGain || !ensured.channels) return;
    const { ctx, masterGain, channels } = ensured;
    const now = ctx.currentTime;
    const tau = 0.28; // плавная кривая переходов всех слоёв

    const rainTarget = activeWeatherConfig.rain.enabled
      ? 0.03 + activeWeatherConfig.rain.strength * 0.42
      : 0.0001;
    const windTarget = activeWeatherConfig.wind.enabled
      ? 0.04 + activeWeatherConfig.wind.strength * 0.36
      : 0.0001;
    const snowTarget = activeWeatherConfig.snow.enabled
      ? 0.02 +
        (activeWeatherConfig.snow.strength ?? 0.5) *
          (0.4 + activeWeatherConfig.snow.count * 0.6) *
          0.19
      : 0.0001;
    const fogTarget = activeWeatherConfig.fog.enabled
      ? 0.05 + activeWeatherConfig.fog.density * 0.22
      : 0.0001;
    const nightTarget = activeWeatherConfig.night.enabled
      ? 0.04 + activeWeatherConfig.night.intensity * 0.11
      : 0.0001;

    try {
      const masterTarget = Math.max(0.0001, Math.min(1, weatherSoundVolume));
      masterGain.gain.setTargetAtTime(masterTarget, now, tau);
      channels.rainGain.gain.setTargetAtTime(rainTarget, now, tau);
      channels.rainLp.frequency.setTargetAtTime(
        2200 + activeWeatherConfig.rain.strength * 2400,
        now,
        tau
      );
      channels.windGain.gain.setTargetAtTime(windTarget, now, tau);
      channels.windBp.frequency.setTargetAtTime(
        240 + activeWeatherConfig.wind.strength * 260,
        now,
        tau
      );
      channels.windLfoGain.gain.setTargetAtTime(
        40 + activeWeatherConfig.wind.gusts * 220,
        now,
        tau
      );
      channels.snowGain.gain.setTargetAtTime(snowTarget, now, tau);
      channels.fogGain.gain.setTargetAtTime(fogTarget, now, tau);
      channels.nightGain.gain.setTargetAtTime(nightTarget, now, tau);
    } catch {}
  }, [roomCode, hasRoomData, localWeatherEnabled, weatherSoundEnabled, weatherSoundVolume, isAnyWeatherActive, activeWeatherConfig]);

  useEffect(() => {
    const wa = weatherAudioRef.current;
    return () => {
      if (weatherSyncTimerRef.current) clearTimeout(weatherSyncTimerRef.current);
      stopWeatherAudioNodes();
      if (wa.ctx) {
        wa.ctx.close().catch(() => {});
        wa.ctx = null;
      }
    };
  }, []);

  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [draggingTokenId, setDraggingTokenId] = useState(null);
  const [dragOriginPos, setDragOriginPos] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [localTokenPos, setLocalTokenPos] = useState({});

  const [rulerStart, setRulerStart] = useState(null);
  const [rulerEnd, setRulerEnd] = useState(null);
  const [activeDrawing, setActiveDrawing] = useState(null);
  const [selectedDrawingId, setSelectedDrawingId] = useState(null);
  const [editingDrawingAction, setEditingDrawingAction] = useState(null);
  const [localDrawingOverride, setLocalDrawingOverride] = useState(null);
  const [wispCursorPos, setWispCursorPos] = useState(null);
  const [wispClickBurst, setWispClickBurst] = useState(false);
  const [localWisp, setLocalWisp] = useState(null);
  const [wispNow, setWispNow] = useState(getNowTimestamp);
  const WISP_DURATION_MS = 3000;

  // Реал-тайм синхронизация линейки, пинг-указателя и черновика рисования через Firestore
  const liveRuler = roomData?.liveRuler || null;
  const liveDrawing = roomData?.liveDrawing || null;
  const lastLiveSyncRef = useRef(0);
  const wispBurstTimeoutRef = useRef(null);

  const syncLiveRuler = async (payload) => {
    if (!user || !roomCode) return;
    try {
      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
      await updateDoc(roomRef, { liveRuler: payload });
    } catch {}
  };

  const syncLiveDrawing = async (payload) => {
    if (!user || !roomCode) return;
    try {
      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
      await updateDoc(roomRef, { liveDrawing: payload });
    } catch {}
  };

  const syncLiveWisp = async (payload) => {
    if (!user || !actorUid || !roomCode) return;
    try {
      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
      await updateDoc(roomRef, { [`liveWisps.${actorUid}`]: payload });
    } catch {}
  };

  const getUserWispColor = () => {
    if (isDmModeActive) return '#f59e0b';
    const ownedPlayerToken =
      tokens.find((t) => activeChar && t.id === `player_${actorUid}_${activeChar.id}`) ||
      tokens.find((t) => isOwnedByActor(t.ownerId) && t.type === 'player') ||
      null;
    return ownedPlayerToken?.color && ownedPlayerToken.color !== 'transparent'
      ? ownedPlayerToken.color
      : '#38bdf8';
  };

  const buildWispPayload = (wx, wy) => {
    const ownedPlayerToken =
      tokens.find((t) => activeChar && t.id === `player_${actorUid}_${activeChar.id}`) ||
      tokens.find((t) => isOwnedByActor(t.ownerId) && t.type === 'player') ||
      null;
    const wispName =
      !isDmModeActive && (activeChar?.name || ownedPlayerToken?.name)
        ? activeChar?.name || ownedPlayerToken?.name
        : profile.displayName || t('vtt.player', 'Игрок');
    return {
      ownerId: actorUid || 'anon',
      ownerName: wispName,
      color: getUserWispColor(),
      mapId: viewedMapId || '',
      x: Math.round(wx),
      y: Math.round(wy),
      createdAt: getNowTimestamp()
    };
  };

  const [enemyForm, setEnemyForm] = useState({
    name: t('vtt.defaultEnemyName', 'Гоблин'),
    avatar: '',
    color: '#ef4444',
    tokenFrame: 'none',
    tokenFrameScale: 1,
    tokenCustomFrame: '',
    tokenImageScale: 1,
    tokenImageX: 0,
    tokenImageY: 0,
    tokenImageFit: 'contain',
    size: 1,
    hp: 7,
    ac: 15,
    initiative: 12,
    quantity: 1,
    hiddenForPlayers: true,
    bossEntrance: false,
    bossEntranceConfig: { ...DEFAULT_BOSS_ENTRANCE_CONFIG }
  });
  const [isDraggingEnemyImage, setIsDraggingEnemyImage] = useState(false);
  const [enemyImagePanelOpen, setEnemyImagePanelOpen] = useState(false);
  const [enemyFramePanelOpen, setEnemyFramePanelOpen] = useState(false);
  const enemyImageDragRef = useRef(null);
  const enemyPreviewStageRef = useRef(null);
  const enemyAvatarInputRef = useRef(null);
  const processedSpawnNonceRef = useRef(null);

  const [editingMapId, setEditingMapId] = useState(null);
  const [editingMapTitle, setEditingMapTitle] = useState('');
  const [selectedQueueTokenId, setSelectedQueueTokenId] = useState(null);
  const [selectedMapTokenId, setSelectedMapTokenId] = useState(null);
  const [expandedEnemySpellId, setExpandedEnemySpellId] = useState(null);
  const [hoveredTokenId, setHoveredTokenId] = useState(null);
  const [leftDockPanel, setLeftDockPanel] = useState(null);
  const [lobbyInviteCopied, setLobbyInviteCopied] = useState(false);
  const lobbyInviteTimerRef = useRef(null);

  useEffect(() => () => {
    if (lobbyInviteTimerRef.current) clearTimeout(lobbyInviteTimerRef.current);
  }, []);

  const handleCopyLobbyInvite = useCallback(() => {
    if (!roomCode) return;
    const done = () => {
      setLobbyInviteCopied(true);
      if (lobbyInviteTimerRef.current) clearTimeout(lobbyInviteTimerRef.current);
      lobbyInviteTimerRef.current = setTimeout(() => setLobbyInviteCopied(false), 2200);
      showToast(t('vtt.inviteCopied', 'Код приглашения скопирован — отправьте его игрокам!'));
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(roomCode).then(done).catch(() => {
        try {
          const ta = document.createElement('textarea');
          ta.value = roomCode;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          done();
        } catch {
          showToast(t('vtt.inviteCopyFailed', 'Не удалось скопировать код'));
        }
      });
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = roomCode;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch {
        showToast(t('vtt.inviteCopyFailed', 'Не удалось скопировать код'));
      }
    }
  }, [roomCode, showToast, t]);
  const [mapSettingsTab, setMapSettingsTab] = useState('maps');
  const [weatherSubTab, setWeatherSubTab] = useState(null);
  const [enemyModalOpen, setEnemyModalOpen] = useState(false);
  const [spiritualWeaponModalOpen, setSpiritualWeaponModalOpen] = useState(false);
  const [swAnimTick, setSwAnimTick] = useState(getNowTimestamp);
  const [queuePopoverPos, setQueuePopoverPos] = useState({ bottom: 96, left: 0 });
  const [nowTick, setNowTick] = useState(getNowTimestamp);
  const [mapImageBoundsEntry, setMapImageBoundsEntry] = useState(null);
  const [mapTransition, setMapTransition] = useState(null);
  const [tokensRevealKey, setTokensRevealKey] = useState(null);
  const [smoothCamera, setSmoothCamera] = useState(false);
  const [secretRequestOpen, setSecretRequestOpen] = useState(false);
  const [playerRequestText, setPlayerRequestText] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [roundBanner, setRoundBanner] = useState(null);
  const [initiativeRollEvent, setInitiativeRollEvent] = useState(null);
  const seenInitRollIdRef = useRef('');
  const dismissedInitRollIdRef = useRef('');
  const tokenClickCandidateRef = useRef(null);
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  const pinchRef = useRef(null);
  const viewportRef = useRef(null);
  const mapImgRef = useRef(null);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    panRef.current = pan;
  }, [pan]);

  // Native non-passive touch listeners for smooth 2-finger pinch-to-zoom + midpoint pan
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return undefined;

    const getTouchMetrics = (touches) => {
      const rect = el.getBoundingClientRect();
      const t0 = touches[0];
      const t1 = touches[1];
      const dist = Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
      const midX = (t0.clientX + t1.clientX) / 2 - rect.left;
      const midY = (t0.clientY + t1.clientY) / 2 - rect.top;
      return { dist, midX, midY };
    };

    const onTouchStart = (e) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        const { dist, midX, midY } = getTouchMetrics(e.touches);
        const startZoom = zoomRef.current;
        const startPan = panRef.current;
        pinchRef.current = {
          startDist: dist,
          startZoom,
          worldAnchor: {
            x: (midX - startPan.x) / startZoom,
            y: (midY - startPan.y) / startZoom
          }
        };
        tokenClickCandidateRef.current = null;
        setDraggingTokenId(null);
        setDragOriginPos(null);
        setIsPanning(false);
        setActiveDrawing(null);
        setRulerStart(null);
        setRulerEnd(null);
      }
    };

    const onTouchMove = (e) => {
      if (e.touches.length === 2 && pinchRef.current) {
        e.preventDefault();
        const { dist, midX, midY } = getTouchMetrics(e.touches);
        const { startDist, startZoom, worldAnchor } = pinchRef.current;
        const ratio = dist / startDist;
        const nextZoom = Math.max(0.25, Math.min(3, Number((startZoom * ratio).toFixed(3))));
        const nextPan = {
          x: midX - worldAnchor.x * nextZoom,
          y: midY - worldAnchor.y * nextZoom
        };
        zoomRef.current = nextZoom;
        panRef.current = nextPan;
        setZoom(nextZoom);
        setPan(nextPan);
      }
    };

    const onTouchEnd = (e) => {
      if (e.touches.length < 2) {
        pinchRef.current = null;
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [roomCode, hasRoomData]);

  const [hasUnreadLogs, setHasUnreadLogs] = useState(false);
  const [clearingLogs, setClearingLogs] = useState(false);
  const pendingCenterKeyRef = useRef('');
  const lastMapKeyRef = useRef('');
  const prevMapSnapshotRef = useRef(null);
  const committedCameraRef = useRef({ pan: { x: 40, y: 40 }, zoom: 1 });
  const activeGridSizeRef = useRef(activeGridSize);
  const mapTransitionTimerRef = useRef(null);
  const tokensRevealTimerRef = useRef(null);
  const smoothCameraTimerRef = useRef(null);
  const roundBannerTimerRef = useRef(null);
  const prevCombatTrackerRef = useRef({
    roomKey: '',
    initialized: false,
    combatActive: false,
    round: 1
  });
  const prevLogCountTrackerRef = useRef({
    roomKey: '',
    initialized: false,
    count: 0
  });
  const signalAudioCtxRef = useRef(null);
  const seenLogIdsRef = useRef(new Set());
  const logsSoundRoomRef = useRef('');
  const roomEnteredAtRef = useRef(0);

  useEffect(() => {
    const rawWisps = roomData?.liveWisps || {};
    const hasAnyWisp = Boolean(localWisp) || Object.keys(rawWisps).length > 0;
    if (!hasAnyWisp) return;
    const id = setInterval(() => {
      const now = getNowTimestamp();
      setWispNow(now);
      if (localWisp && now - (localWisp.createdAt || 0) >= WISP_DURATION_MS + 150) {
        setLocalWisp(null);
      }
    }, 120);
    return () => clearInterval(id);
  }, [roomData?.liveWisps, localWisp]);

  useEffect(() => {
    if (!isDraggingEnemyImage) return;
    const handleMove = (e) => {
      const dragInfo = enemyImageDragRef.current;
      if (!dragInfo) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const basePx = dragInfo.sizePx || 128;
      const dxPct = Math.round(((clientX - dragInfo.startX) / basePx) * 100);
      const dyPct = Math.round(((clientY - dragInfo.startY) / basePx) * 100);
      setEnemyForm((prev) => ({
        ...prev,
        tokenImageX: Math.max(-80, Math.min(80, dragInfo.origX + dxPct)),
        tokenImageY: Math.max(-80, Math.min(80, dragInfo.origY + dyPct))
      }));
    };
    const handleUp = () => {
      enemyImageDragRef.current = null;
      setIsDraggingEnemyImage(false);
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
  }, [isDraggingEnemyImage]);

  const hasEnemyAvatar = Boolean(enemyForm.avatar);
  useEffect(() => {
    const el = enemyPreviewStageRef.current;
    if (!enemyModalOpen || !hasEnemyAvatar || !el) return;
    const handleWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const step = e.deltaY < 0 ? 0.08 : -0.08;
      setEnemyForm((prev) => ({
        ...prev,
        tokenImageScale: Math.max(
          0.5,
          Math.min(4, Number(((prev.tokenImageScale ?? 1) + step).toFixed(2)))
        )
      }));
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [enemyModalOpen, hasEnemyAvatar]);

  const centerMapInViewport = (w, h, animate = false) => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const targetW = w || 1400;
    const targetH = h || 1000;
    const pad = rect.width < 640 ? 24 : 56;
    const fitZoom = Math.min(1, (rect.width - pad) / targetW, (rect.height - pad) / targetH);
    const nextZoom = Math.max(0.25, Math.min(1, Number(fitZoom.toFixed(2))));
    if (animate) {
      if (smoothCameraTimerRef.current) clearTimeout(smoothCameraTimerRef.current);
      setSmoothCamera(true);
      smoothCameraTimerRef.current = setTimeout(() => setSmoothCamera(false), 550);
    }
    setZoom(nextZoom);
    setPan({
      x: Math.round((rect.width - targetW * nextZoom) / 2),
      y: Math.round((rect.height - targetH * nextZoom) / 2)
    });
  };

  const playActionRequestChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!signalAudioCtxRef.current) {
        signalAudioCtxRef.current = new AudioCtx();
      }
      const ctx = signalAudioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      const notes = [
        { freq: 587.33, start: 0, dur: 0.16, peak: 0.14 },
        { freq: 880, start: 0.085, dur: 0.24, peak: 0.16 }
      ];
      notes.forEach(({ freq, start, dur, peak }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(0.0001, now + start);
        gain.gain.exponentialRampToValueAtTime(peak, now + start + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.02);
      });
    } catch {}
  }, []);

  useEffect(() => {
    if (!roomCode || !hasRoomData) {
      logsSoundRoomRef.current = '';
      seenLogIdsRef.current.clear();
      roomEnteredAtRef.current = 0;
      return;
    }

    if (logsSoundRoomRef.current !== roomCode) {
      logsSoundRoomRef.current = roomCode;
      roomEnteredAtRef.current = getNowTimestamp();
      seenLogIdsRef.current = new Set(roomLogs.map((l) => l.id));
      return;
    }

    const seen = seenLogIdsRef.current;
    const enteredAt = roomEnteredAtRef.current;
    let hasNewPublicRequest = false;

    roomLogs.forEach((l) => {
      if (!seen.has(l.id)) {
        seen.add(l.id);
        if (l.type === 'action_request' && (Number(l.timestamp) || 0) >= enteredAt - 1000) {
          hasNewPublicRequest = true;
        }
      }
    });

    if (hasNewPublicRequest) {
      playActionRequestChime();
    }
  }, [roomCode, hasRoomData, roomLogs, playActionRequestChime]);

  const visibleRoomLogs = roomLogs.filter((log) => {
    if (log.type === 'secret_request' || log.isSecret) {
      return isRoomDM;
    }
    return true;
  });

  useEffect(() => {
    let tid = null;
    if (!roomCode || !hasRoomData) {
      prevLogCountTrackerRef.current = { roomKey: '', initialized: false, count: 0 };
      tid = setTimeout(() => setHasUnreadLogs(false), 0);
      return () => {
        if (tid) clearTimeout(tid);
      };
    }

    const tracker = prevLogCountTrackerRef.current;
    const count = visibleRoomLogs.length;
    if (!tracker.initialized || tracker.roomKey !== roomCode) {
      prevLogCountTrackerRef.current = { roomKey: roomCode, initialized: true, count };
      return;
    }

    if (leftDockPanel === 'table_log') {
      prevLogCountTrackerRef.current.count = count;
      tid = setTimeout(() => setHasUnreadLogs(false), 0);
      return () => {
        if (tid) clearTimeout(tid);
      };
    }

    if (count > tracker.count) {
      tid = setTimeout(() => setHasUnreadLogs(true), 0);
    }
    prevLogCountTrackerRef.current.count = count;
    return () => {
      if (tid) clearTimeout(tid);
    };
  }, [roomCode, hasRoomData, visibleRoomLogs.length, leftDockPanel]);

  const isCombatActive = Boolean(roomData?.combatActive);
  const currentCombatRound = Number(roomData?.round) || 1;

  useEffect(() => {
    let triggerTid = null;
    if (!roomCode || !hasRoomData) {
      prevCombatTrackerRef.current = {
        roomKey: '',
        initialized: false,
        combatActive: false,
        round: 1
      };
      if (roundBannerTimerRef.current) clearTimeout(roundBannerTimerRef.current);
      triggerTid = setTimeout(() => setRoundBanner(null), 0);
      return () => {
        if (triggerTid) clearTimeout(triggerTid);
      };
    }

    const tracker = prevCombatTrackerRef.current;
    if (!tracker.initialized || tracker.roomKey !== roomCode) {
      prevCombatTrackerRef.current = {
        roomKey: roomCode,
        initialized: true,
        combatActive: isCombatActive,
        round: currentCombatRound
      };
      return;
    }

    const combatJustStarted = !tracker.combatActive && isCombatActive;
    const roundAdvanced = isCombatActive && tracker.combatActive && currentCombatRound !== tracker.round;

    prevCombatTrackerRef.current = {
      roomKey: roomCode,
      initialized: true,
      combatActive: isCombatActive,
      round: currentCombatRound
    };

    if (combatJustStarted || roundAdvanced) {
      if (roundBannerTimerRef.current) clearTimeout(roundBannerTimerRef.current);
      const nextRoundVal = currentCombatRound;
      const startedNow = combatJustStarted;
      triggerTid = setTimeout(() => {
        setRoundBanner({
          key: `${Date.now()}_${nextRoundVal}`,
          round: nextRoundVal,
          isStart: startedNow
        });
        roundBannerTimerRef.current = setTimeout(() => {
          setRoundBanner(null);
        }, 2350);
      }, 0);
    } else if (!isCombatActive && tracker.combatActive) {
      if (roundBannerTimerRef.current) clearTimeout(roundBannerTimerRef.current);
      triggerTid = setTimeout(() => setRoundBanner(null), 0);
    }

    return () => {
      if (triggerTid) clearTimeout(triggerTid);
    };
  }, [roomCode, hasRoomData, isCombatActive, currentCombatRound]);

  const remoteInitRollSeq = roomData?.initiativeRollSeq || null;
  const remoteInitRollId = remoteInitRollSeq?.id ? String(remoteInitRollSeq.id) : '';
  const remoteInitRollPhase = remoteInitRollSeq?.phase || '';
  useEffect(() => {
    if (!roomCode || !hasRoomData) {
      seenInitRollIdRef.current = '';
      dismissedInitRollIdRef.current = '';
      const clearTid = setTimeout(() => setInitiativeRollEvent(null), 0);
      return () => clearTimeout(clearTid);
    }
    if (!remoteInitRollId) return undefined;

    if (remoteInitRollPhase === 'done' || remoteInitRollPhase === 'cancelled') {
      seenInitRollIdRef.current = remoteInitRollId;
      const closeTid = setTimeout(() => setInitiativeRollEvent(null), 0);
      return () => clearTimeout(closeTid);
    }

    if (remoteInitRollPhase === 'rolling') {
      if (dismissedInitRollIdRef.current === remoteInitRollId) return undefined;
      seenInitRollIdRef.current = remoteInitRollId;
      const syncTid = setTimeout(() => setInitiativeRollEvent(remoteInitRollSeq), 0);
      return () => clearTimeout(syncTid);
    }

    // Legacy fallback for roll sequences without explicit phase
    if (!seenInitRollIdRef.current) {
      const ageMs = Date.now() - Number(remoteInitRollSeq?.startedAt || 0);
      seenInitRollIdRef.current = remoteInitRollId;
      if (ageMs >= 0 && ageMs < 8000) {
        const tid = setTimeout(() => setInitiativeRollEvent(remoteInitRollSeq), 0);
        return () => clearTimeout(tid);
      }
      return undefined;
    }
    if (seenInitRollIdRef.current !== remoteInitRollId) {
      seenInitRollIdRef.current = remoteInitRollId;
      const tid = setTimeout(() => setInitiativeRollEvent(remoteInitRollSeq), 0);
      return () => clearTimeout(tid);
    }
    return undefined;
  }, [roomCode, hasRoomData, remoteInitRollId, remoteInitRollPhase, remoteInitRollSeq]);

  const handleSendPlayerRequest = async (mode, customText = '') => {
    if (!user || !roomCode || sendingRequest) return;
    const trimmed = customText.trim();
    const isSecret = mode === 'secret';
    if (isSecret && !trimmed) {
      showToast(t('vtt.secretRequestEmpty', 'Напишите текст скрытой заявки для Мастера.'));
      return;
    }

    setSendingRequest(true);
    try {
      const actorName = activeChar?.name || profile.displayName || t('vtt.player', 'Игрок');
      const logsCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_logs_${roomCode}`);
      await addDoc(logsCol, {
        id: createUniqueId(isSecret ? 'sreq' : 'req'),
        type: isSecret ? 'secret_request' : 'action_request',
        roller: actorName,
        senderUid: actorUid || '',
        label: trimmed || t('vtt.defaultRequestLabel', 'Делает заявку на действие!'),
        total: null,
        isSecret,
        timestamp: getNowTimestamp()
      });
      setPlayerRequestText('');
      setSecretRequestOpen(false);
      if (isSecret) {
        showToast(t('vtt.secretRequestSent', 'Скрытая заявка отправлена Мастеру.'));
      } else {
        showToast(t('vtt.requestSent', 'Заявка отправлена в лог стола!'));
      }
    } catch (err) {
      console.error('Ошибка отправки заявки:', err);
      showToast(t('vtt.requestFailed', 'Не удалось отправить заявку.'));
    } finally {
      setSendingRequest(false);
    }
  };

  const handleClearRoomLogs = async () => {
    if (!user || !roomCode || clearingLogs) return;
    setClearingLogs(true);
    try {
      const logsCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_logs_${roomCode}`);
      const snap = await getDocs(logsCol);
      const targets = snap.docs.filter((d) => {
        if (isRoomDM) return true;
        const data = d.data();
        return data?.type !== 'secret_request' && !data?.isSecret;
      });
      await Promise.all(targets.map((d) => deleteDoc(d.ref)));
      setHasUnreadLogs(false);
      showToast(t('vtt.logCleared', 'Лог стола очищен.'));
    } catch (err) {
      console.error('Ошибка очистки лога стола:', err);
      showToast(t('vtt.logClearFailed', 'Не удалось очистить лог стола.'));
    } finally {
      setClearingLogs(false);
    }
  };

  useEffect(() => {
    const sigAudio = signalAudioCtxRef;
    return () => {
      if (mapTransitionTimerRef.current) clearTimeout(mapTransitionTimerRef.current);
      if (tokensRevealTimerRef.current) clearTimeout(tokensRevealTimerRef.current);
      if (smoothCameraTimerRef.current) clearTimeout(smoothCameraTimerRef.current);
      if (roundBannerTimerRef.current) clearTimeout(roundBannerTimerRef.current);
      if (wispBurstTimeoutRef.current) clearTimeout(wispBurstTimeoutRef.current);
      if (sigAudio.current) {
        sigAudio.current.close().catch(() => {});
        sigAudio.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!selectedMapTokenId && !leftDockPanel && !enemyModalOpen && !secretRequestOpen && !editingMapId) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        if (editingMapId) {
          setEditingMapId(null);
          setEditingMapTitle('');
          return;
        }
        setSelectedMapTokenId(null);
        setLeftDockPanel(null);
        setEnemyModalOpen(false);
        setSecretRequestOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [selectedMapTokenId, leftDockPanel, enemyModalOpen, secretRequestOpen, editingMapId]);

  const currentMapKey = roomCode && hasRoomData ? `${viewedMapId}::${displayedMapImage}` : '';
  const mapImageBounds =
    displayedMapImage && mapImageBoundsEntry?.key === currentMapKey
      ? mapImageBoundsEntry.bounds
      : null;

  useEffect(() => {
    activeGridSizeRef.current = activeGridSize;
  }, [activeGridSize]);

  useEffect(() => {
    if (!currentMapKey) {
      lastMapKeyRef.current = '';
      pendingCenterKeyRef.current = '';
      prevMapSnapshotRef.current = null;
      return;
    }
    if (lastMapKeyRef.current === currentMapKey) return;

    const prevSnap = prevMapSnapshotRef.current;
    const prevCamera = committedCameraRef.current || { pan: { x: 40, y: 40 }, zoom: 1 };
    const mapKeyForFrame = currentMapKey;
    if (prevSnap && prevSnap.key && prevSnap.key !== mapKeyForFrame) {
      const transitionId = createUniqueId('tr');
      const rect = viewportRef.current?.getBoundingClientRect();
      const vw = Math.max(320, Math.round(rect?.width || 1280));
      const vh = Math.max(240, Math.round(rect?.height || 720));
      const rawStep = (activeGridSizeRef.current || 50) * (prevCamera.zoom || 1);
      let cellPx = Math.max(96, Math.min(160, Math.round(rawStep * 2)));
      while (Math.ceil(vw / cellPx) * Math.ceil(vh / cellPx) > 56) {
        cellPx += 16;
      }
      const cols = Math.max(1, Math.ceil(vw / cellPx));
      const rows = Math.max(1, Math.ceil(vh / cellPx));
      const cx = (cols - 1) / 2;
      const cy = (rows - 1) / 2;
      const maxDist = Math.max(1, Math.hypot(cx, cy));
      const tiles = [];
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const radial = Math.hypot(c - cx, r - cy) / maxDist;
          const hash = ((((c * 73856093) ^ (r * 19349663)) >>> 0) % 100) / 100;
          const delay = 220 + Math.round((radial * 0.65 + hash * 0.35) * 920);
          tiles.push({
            key: `${r}_${c}`,
            x: c * cellPx,
            y: r * cellPx,
            size: cellPx,
            delay
          });
        }
      }

      requestAnimationFrame(() => {
        if (mapTransitionTimerRef.current) clearTimeout(mapTransitionTimerRef.current);
        if (tokensRevealTimerRef.current) clearTimeout(tokensRevealTimerRef.current);
        setTokensRevealKey(null);
        setMapTransition({
          id: transitionId,
          prevImage: prevSnap.image,
          prevPan: prevCamera.pan,
          prevZoom: prevCamera.zoom,
          tiles
        });
        mapTransitionTimerRef.current = setTimeout(() => {
          setMapTransition((cur) => (cur?.id === transitionId ? null : cur));
          setTokensRevealKey(transitionId);
          tokensRevealTimerRef.current = setTimeout(() => {
            setTokensRevealKey((cur) => (cur === transitionId ? null : cur));
          }, 1500);
        }, 1700);
      });
    }

    lastMapKeyRef.current = mapKeyForFrame;
    prevMapSnapshotRef.current = {
      key: mapKeyForFrame,
      image: displayedMapImage
    };

    if (!displayedMapImage) {
      pendingCenterKeyRef.current = '';
      requestAnimationFrame(() => {
        setSelectedMapTokenId(null);
        setSelectedQueueTokenId(null);
        setSelectedDrawingId(null);
        setHoveredTokenId(null);
        centerMapInViewport(1400, 1000);
      });
      return;
    }

    pendingCenterKeyRef.current = mapKeyForFrame;
    const imgEl = mapImgRef.current;
    if (
      imgEl &&
      imgEl.complete &&
      imgEl.naturalWidth > 0 &&
      imgEl.getAttribute('src') === displayedMapImage
    ) {
      const dims = { width: imgEl.naturalWidth, height: imgEl.naturalHeight };
      pendingCenterKeyRef.current = '';
      requestAnimationFrame(() => {
        setSelectedMapTokenId(null);
        setSelectedQueueTokenId(null);
        setSelectedDrawingId(null);
        setHoveredTokenId(null);
        setMapImageBoundsEntry({ key: mapKeyForFrame, bounds: dims });
        centerMapInViewport(dims.width, dims.height);
      });
    } else {
      requestAnimationFrame(() => {
        setSelectedMapTokenId(null);
        setSelectedQueueTokenId(null);
        setSelectedDrawingId(null);
        setHoveredTokenId(null);
      });
    }
  }, [currentMapKey, displayedMapImage]);

  useEffect(() => {
    if (lastMapKeyRef.current === currentMapKey) {
      committedCameraRef.current = { pan, zoom };
    }
  }, [pan, zoom, currentMapKey]);

  useEffect(() => {
    if (!roomCode || !hasRoomData) return;
    const id = setInterval(() => setNowTick(getNowTimestamp()), 20000);
    return () => clearInterval(id);
  }, [roomCode, hasRoomData]);

  useEffect(() => {
    if (!selectedQueueTokenId) return;
    const handleCloseQueuePopover = (e) => {
      if (
        !e.target.closest?.('[data-queue-token-btn]') &&
        !e.target.closest?.('[data-queue-token-popover]')
      ) {
        setSelectedQueueTokenId(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedQueueTokenId(null);
    };
    document.addEventListener('mousedown', handleCloseQueuePopover);
    document.addEventListener('touchstart', handleCloseQueuePopover);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleCloseQueuePopover);
      document.removeEventListener('touchstart', handleCloseQueuePopover);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedQueueTokenId]);

  const persistActiveRoom = async (code) => {
    if (!user || !actorUid) return;
    try {
      if (code) {
        window.localStorage?.setItem(`arcane_vtt_room_${appId}_${actorUid}`, code);
      } else {
        window.localStorage?.removeItem(`arcane_vtt_room_${appId}_${actorUid}`);
      }
    } catch {}
    const nextSaved = code
      ? Array.from(new Set([code, ...(profile.savedRooms || [])])).slice(0, 8)
      : profile.savedRooms || [];
    await updateProfile({ activeRoomId: code, savedRooms: nextSaved });
  };

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || !roomCode || !hasRoomData) return;

    const handleNativeWheel = (e) => {
      if (e.target?.closest?.('[data-vtt-ui]')) return;
      e.preventDefault();
      e.stopPropagation();

      const rect = el.getBoundingClientRect();
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.12 : 0.89;

      setZoom((prevZoom) => {
        const nextZoom = Math.max(0.25, Math.min(3, Number((prevZoom * factor).toFixed(3))));
        if (nextZoom === prevZoom) return prevZoom;

        setPan((prevPan) => {
          const worldX = (pointerX - prevPan.x) / prevZoom;
          const worldY = (pointerY - prevPan.y) / prevZoom;
          return {
            x: pointerX - worldX * nextZoom,
            y: pointerY - worldY * nextZoom
          };
        });
        return nextZoom;
      });
    };

    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleNativeWheel);
    };
  }, [roomCode, hasRoomData]);

  const handleCreateRoom = async (customName = '') => {
    if (!user || !canCreateRoom) {
      showToast(t('battle.dmOnlyToast', 'Создавать комнаты может только пользователь в роли Мастера.'));
      return;
    }
    const code = generateCode();
    const cleanedName = String(customName || '').trim().slice(0, 60) || t('battle.defaultDmTableName', 'Стол Мастера');
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', code);
    await setDoc(roomRef, {
      code,
      name: cleanedName,
      hostId: actorUid,
      hostName: profile.displayName,
      mapImage: '',
      activeMapId: '',
      dmMapId: '',
      maps: [],
      gridEnabled: true,
      gridType: 'square',
      gridSize: 50,
      gridOffsetX: 0,
      gridOffsetY: 0,
      gridColor: '#f59e0b',
      gridOpacity: 0.35,
      weatherConfig: DEFAULT_WEATHER_CONFIG,
      combatActive: false,
      activeTurnIndex: 0,
      round: 1,
      drawings: [],
      liveRuler: null,
      liveDrawing: null,
      memberIds: [actorUid],
      members: {
        [actorUid]: {
          uid: actorUid,
          name: profile.displayName,
          role: 'dm',
          characterId: '',
          joinedAt: getNowTimestamp(),
          online: true
        }
      },
      createdAt: getNowTimestamp()
    });
    setLocalRoomNames((prev) => ({ ...prev, [code]: cleanedName }));
    setCreateTableModalOpen(false);
    setNewTableName('');
    setRoomCode(code);
    setRoomInput(code);
    await persistActiveRoom(code);
    showToast(`«${cleanedName}» — ${t('battle.tableCreated', 'стол создан!')}`);
  };

  const handleRenameRoom = async (code, rawName) => {
    const trimmed = String(rawName || '').trim().slice(0, 60);
    setEditingRoomCode('');
    setEditingRoomName('');
    if (!code || !trimmed) return;
    setLocalRoomNames((prev) => ({ ...prev, [code]: trimmed }));
    try {
      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', code);
      await updateDoc(roomRef, { name: trimmed });
      showToast(t('battle.renamedToast', 'Название стола обновлено!'));
    } catch {
      showToast(t('vtt.renameFailed', 'Не удалось переименовать стол.'));
    }
  };

  const handleDeleteRoomFromMenu = async (targetRoom) => {
    const code = targetRoom?.code;
    if (!user || !code || !isOwnedByActor(targetRoom?.hostId)) return;
    setDeletingRoomCode(code);
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', code));
      const nextSaved = (profile.savedRooms || []).filter((c) => c !== code);
      try {
        if (window.localStorage?.getItem(`arcane_vtt_room_${appId}_${actorUid}`) === code) {
          window.localStorage.removeItem(`arcane_vtt_room_${appId}_${actorUid}`);
        }
      } catch {}
      const profilePatch = { savedRooms: nextSaved };
      if (profile.activeRoomId === code) {
        profilePatch.activeRoomId = '';
      }
      await updateProfile(profilePatch);
      if (roomCode === code) {
        setRoomCode('');
      }
      setConfirmDeleteRoom(null);
      showToast(t('battle.tableDeleted', 'Стол удалён для всех участников.'));
    } catch {
      showToast(t('battle.tableDeleteError', 'Не удалось удалить стол.'));
    } finally {
      setDeletingRoomCode('');
    }
  };

  const handleCopyInviteCode = (code) => {
    if (!code) return;
    const markDone = () => {
      setCopiedRoomCode(code);
      setTimeout(() => setCopiedRoomCode((prev) => (prev === code ? '' : prev)), 2000);
      showToast(t('battle.inviteCopied', 'Код приглашения скопирован!'));
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(markDone).catch(() => {
        try {
          const ta = document.createElement('textarea');
          ta.value = code;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          markDone();
        } catch {}
      });
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        markDone();
      } catch {}
    }
  };

  const joinRoomByCode = async (rawCode) => {
    if (!user || !actorUid || !rawCode?.trim()) return;
    const code = rawCode.trim().toUpperCase();
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', code);
    const snap = await getDoc(roomRef);
    if (!snap.exists()) {
      showToast(t('vtt.roomNotFound', 'Комната с кодом {code} не найдена!').replace('{code}', code));
      return;
    }

    const targetRoom = snap.data();
    const isHost = targetRoom.hostId === actorUid;
    const playerName = profile.displayName || t('vtt.player', 'Игрок');
    const charName = activeChar?.name || '';

    await updateDoc(roomRef, {
      memberIds: arrayUnion(actorUid),
      [`members.${actorUid}`]: {
        uid: actorUid,
        name: isHost ? playerName : charName || playerName,
        playerName,
        characterName: isHost ? '' : charName,
        role: isHost ? 'dm' : 'player',
        characterId: isHost ? '' : activeChar?.id || '',
        joinedAt: targetRoom.members?.[actorUid]?.joinedAt || getNowTimestamp(),
        lastSeen: getNowTimestamp(),
        online: true
      }
    });

    setRoomCode(code);
    setRoomInput(code);
    await persistActiveRoom(code);

    if (!isHost && activeChar) {
      const tokenId = `player_${actorUid}_${activeChar.id}`;
      const tokensCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_tokens_${code}`);
      const tokenRef = doc(tokensCol, tokenId);
      const existing = await getDoc(tokenRef);
      const dexMod = getModifier(activeChar.stats?.dex);
      const autoInit = rollSingleDie(20) + dexMod + (Number(activeChar.initiativeBonus) || 0);

      let spawnPos = existing.exists()
        ? { x: existing.data().x ?? 100, y: existing.data().y ?? 100 }
        : { x: 100, y: 100 };

      if (!existing.exists()) {
        const targetMaps = Array.isArray(targetRoom?.maps) ? targetRoom.maps : [];
        const targetActiveMapId = targetRoom?.activeMapId || '';
        const targetMapObj = targetActiveMapId
          ? targetMaps.find((m) => m.id === targetActiveMapId) || null
          : null;
        const targetGs = Number(targetMapObj?.gridSize ?? targetRoom?.gridSize) || 50;
        const targetOx = Number(targetMapObj?.gridOffsetX ?? targetRoom?.gridOffsetX) || 0;
        const targetOy = Number(targetMapObj?.gridOffsetY ?? targetRoom?.gridOffsetY) || 0;
        let existingTokens = [];
        try {
          const tokensSnap = await getDocs(tokensCol);
          existingTokens = tokensSnap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((t) => {
              if (t.type === 'player') return true;
              const tMapId = t.mapId || targetActiveMapId || '';
              return tMapId === targetActiveMapId;
            });
        } catch (err) {
          console.error('Ошибка проверки занятых клеток при входе:', err);
        }
        spawnPos = findNearestFreeTile({
          originX: 100,
          originY: 100,
          sizeCells: 1,
          existingTokens,
          gridSize: targetGs,
          offsetX: targetOx,
          offsetY: targetOy
        });
      }

      await setDoc(
        tokenRef,
        {
          ownerId: actorUid,
          type: 'player',
          name: activeChar.name,
          avatar: activeChar.avatar || '',
          color: activeChar.tokenColor || '#38bdf8',
          tokenFrame: activeChar.tokenFrame || 'default',
          tokenFrameScale: activeChar.tokenFrameScale ?? 1,
          tokenCustomFrame: activeChar.tokenCustomFrame || '',
          tokenImageScale: activeChar.tokenImageScale ?? 1,
          tokenImageX: activeChar.tokenImageX ?? 0,
          tokenImageY: activeChar.tokenImageY ?? 0,
          tokenImageFit: activeChar.tokenImageFit || 'contain',
          tokenShowName: activeChar.tokenShowName ?? true,
          tokenShowHp: activeChar.tokenShowHp ?? true,
          isSpecial: Boolean(activeChar.isSpecial),
          size: 1,
          hpCurrent: activeChar.hpCurrent ?? 10,
          hpMax: activeChar.hpMax ?? 10,
          ac: activeChar.ac ?? 10,
          speed: Number(activeChar.speed) || 30,
          initBonus: dexMod + (Number(activeChar.initiativeBonus) || 0),
          initiative: existing.exists() ? existing.data().initiative : autoInit,
          x: spawnPos.x,
          y: spawnPos.y
        },
        { merge: true }
      );
    }
    showToast(t('vtt.joinedLobby', 'Вы подключены к лобби {code}').replace('{code}', code));
  };

  const spawnMyActiveToken = async (charOverride = null) => {
    const targetChar = charOverride && charOverride.id ? charOverride : activeChar;
    if (!user || !actorUid || !roomCode || !targetChar) return;
    const tokenId = `player_${actorUid}_${targetChar.id}`;
    const tokenRef = doc(db, 'artifacts', appId, 'public', 'data', `vtt_tokens_${roomCode}`, tokenId);
    const existing = await getDoc(tokenRef);
    const dexMod = getModifier(targetChar.stats?.dex);
    const autoInit = rollSingleDie(20) + dexMod + (Number(targetChar.initiativeBonus) || 0);

    let spawnPos = existing.exists()
      ? { x: existing.data().x ?? 100, y: existing.data().y ?? 100 }
      : { x: 100, y: 100 };

    if (!existing.exists()) {
      let originX = 100;
      let originY = 100;
      if (viewportRef.current) {
        const rect = viewportRef.current.getBoundingClientRect();
        originX = Math.max(0, (rect.width / 2 - pan.x) / zoom - activeGridSize / 2);
        originY = Math.max(0, (rect.height / 2 - pan.y) / zoom - activeGridSize / 2);
      }
      spawnPos = findNearestFreeTile({
        originX,
        originY,
        sizeCells: 1,
        existingTokens: mapScopedTokens,
        gridSize: activeGridSize,
        offsetX: activeGridOffsetX,
        offsetY: activeGridOffsetY
      });
    }

    try {
      await setDoc(
        tokenRef,
        {
          ownerId: actorUid,
          type: 'player',
          name: targetChar.name,
          avatar: targetChar.avatar || '',
          color: targetChar.tokenColor || '#38bdf8',
          tokenFrame: targetChar.tokenFrame || 'default',
          tokenFrameScale: targetChar.tokenFrameScale ?? 1,
          tokenCustomFrame: targetChar.tokenCustomFrame || '',
          tokenImageScale: targetChar.tokenImageScale ?? 1,
          tokenImageX: targetChar.tokenImageX ?? 0,
          tokenImageY: targetChar.tokenImageY ?? 0,
          tokenImageFit: targetChar.tokenImageFit || 'contain',
          tokenShowName: targetChar.tokenShowName ?? true,
          tokenShowHp: targetChar.tokenShowHp ?? true,
          isSpecial: Boolean(targetChar.isSpecial),
          size: 1,
          hpCurrent: targetChar.hpCurrent ?? 10,
          hpMax: targetChar.hpMax ?? 10,
          ac: targetChar.ac ?? 10,
          speed: Number(targetChar.speed) || 30,
          initBonus: dexMod + (Number(targetChar.initiativeBonus) || 0),
          initiative: existing.exists() ? existing.data().initiative : autoInit,
          x: spawnPos.x,
          y: spawnPos.y
        },
        { merge: true }
      );
      focusTokenOnMap({ id: tokenId, x: spawnPos.x, y: spawnPos.y, size: 1 });
      showToast(t('vtt.tokenAddedToMap', 'Токен «{name}» добавлен на карту!').replace('{name}', targetChar.name));
    } catch (err) {
      console.error('Ошибка добавления токена персонажа:', err);
      showToast(t('vtt.saveError', 'Не удалось сохранить изменения'));
    }
  };

  const removeLobbyMember = async (memberUid) => {
    if (!isRoomDM || !roomCode || !memberUid || memberUid === roomData?.hostId) return;
    try {
      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
      const nextMembers = { ...(roomData?.members || {}) };
      delete nextMembers[memberUid];
      await updateDoc(roomRef, { members: nextMembers });
      showToast(t('vtt.memberRemoved', 'Игрок убран из списка лобби'));
    } catch (err) {
      console.error('Ошибка удаления участника:', err);
    }
  };

  const focusTokenOnMap = (token) => {
    if (!token || !viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const gsCur = activeGridSize;
    const pos = localTokenPos[token.id] || { x: token.x || 100, y: token.y || 100 };
    const half = (gsCur * (token.size || 1)) / 2;
    setPan({
      x: Math.round(rect.width / 2 - (pos.x + half) * zoom),
      y: Math.round(rect.height / 2 - (pos.y + half) * zoom)
    });
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    await joinRoomByCode(roomInput);
  };

  const handleLeaveLobbyPermanently = async () => {
    if (!user || !actorUid || !roomCode) return;
    const code = roomCode;
    try {
      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', code);
      const snap = await getDoc(roomRef);
      if (snap.exists()) {
        const nextMembers = { ...(snap.data().members || {}) };
        delete nextMembers[actorUid];
        if (user?.uid) delete nextMembers[user.uid];
        await updateDoc(roomRef, { members: nextMembers });
      }
      const myTokens = tokens.filter((t) => isOwnedByActor(t.ownerId) && t.type === 'player');
      await Promise.all(
        myTokens.map((t) => deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `vtt_tokens_${code}`, t.id)))
      );
    } catch (err) {
      console.error('Ошибка при выходе из лобби:', err);
    }
    const nextSaved = (profile.savedRooms || []).filter((c) => c !== code);
    try {
      window.localStorage?.removeItem(`arcane_vtt_room_${appId}_${actorUid}`);
    } catch {}
    await updateProfile({ activeRoomId: '', savedRooms: nextSaved });
    setRoomCode('');
    showToast(t('vtt.leftLobby', 'Вы вышли из лобби.'));
  };

  const handleStepOutToMenu = () => {
    setRoomCode('');
    showToast(t('vtt.sessionSaved', 'Сессия сохранена. Вы можете вернуться в неё в любой момент.'));
  };

  const updateRoomSettings = async (patch) => {
    if (!user || !roomCode || !isRoomDM) return;
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
    await updateDoc(roomRef, patch);
  };

  const updateActiveMapSettings = async (patch) => {
    if (!isRoomDM) return;
    if (viewedMapId && mapsList.length > 0) {
      const nextMaps = mapsList.map((m) => (m.id === viewedMapId ? { ...m, ...patch } : m));
      const roomPatch = { maps: nextMaps };
      if (viewedMapId === playersMapId) {
        Object.assign(roomPatch, patch);
      }
      await updateRoomSettings(roomPatch);
    } else {
      await updateRoomSettings(patch);
    }
  };

  const commitWeatherUpdate = (updater) => {
    if (!isRoomDM) return;
    const baseCfg =
      weatherDraft && weatherDraft.key === weatherScopeKey
        ? weatherDraft.config
        : remoteWeatherConfig;
    const nextConfig =
      typeof updater === 'function' ? updater(baseCfg) : { ...baseCfg, ...updater };
    setWeatherDraft({ key: weatherScopeKey, config: nextConfig });
    if (weatherSyncTimerRef.current) clearTimeout(weatherSyncTimerRef.current);
    weatherSyncTimerRef.current = setTimeout(() => {
      updateActiveMapSettings({ weatherConfig: nextConfig });
    }, 120);
  };

  const handleClearAllWeather = () => {
    commitWeatherUpdate((prev) => clearAllWeatherConfig(prev));
  };

  const saveMapToLibrary = async (imageUrl, customTitle = '') => {
    if (!isRoomDM || !imageUrl?.trim()) return;
    const existingMaps = Array.isArray(roomData?.maps) ? roomData.maps : [];
    const cleanTitle =
      customTitle.trim() || t('vtt.defaultMapTitle', 'Карта #{n}').replace('{n}', existingMaps.length + 1);
    const newMapItem = {
      id: createUniqueId('map'),
      title: cleanTitle,
      image: imageUrl.trim(),
      gridEnabled: roomData?.gridEnabled ?? true,
      gridSize: roomData?.gridSize ?? 50,
      gridOffsetX: 0,
      gridOffsetY: 0,
      gridColor: roomData?.gridColor || '#f59e0b',
      gridOpacity: roomData?.gridOpacity ?? 0.35,
      weatherConfig: DEFAULT_WEATHER_CONFIG
    };
    const nextMaps = [...existingMaps, newMapItem];
    await updateRoomSettings({
      maps: nextMaps,
      dmMapId: newMapItem.id
    });
    showToast(
      t('vtt.mapOpenedForPrep', 'Карта «{title}» открыта для подготовки. Нажмите «Показать игрокам», когда всё будет готово.').replace('{title}', cleanTitle)
    );
  };

  const handleRenameSavedMap = async (mapId) => {
    if (!isRoomDM || !mapId) return;
    const trimmed = editingMapTitle.trim();
    if (!trimmed) {
      showToast(t('vtt.enterMapTitle', 'Введите название карты'));
      return;
    }
    const existingMaps = Array.isArray(roomData?.maps) ? roomData.maps : [];
    const nextMaps = existingMaps.map((m) => (m.id === mapId ? { ...m, title: trimmed } : m));
    await updateRoomSettings({ maps: nextMaps });
    setEditingMapId(null);
    setEditingMapTitle('');
    showToast(t('vtt.mapRenamed', 'Название карты обновлено'));
  };

  const handlePreviewSavedMap = async (mapItem) => {
    if (!isRoomDM || !mapItem) return;
    if (viewedMapId === mapItem.id) {
      centerMapInViewport(mapImageBounds?.width || 1400, mapImageBounds?.height || 1000, true);
      return;
    }
    await updateRoomSettings({ dmMapId: mapItem.id });
  };

  const handlePublishMapToPlayers = async (mapItem) => {
    if (!isRoomDM || !mapItem) return;
    await updateRoomSettings({
      activeMapId: mapItem.id,
      mapImage: mapItem.image || '',
      dmMapId: mapItem.id,
      gridEnabled: mapItem.gridEnabled ?? roomData?.gridEnabled ?? true,
      gridSize: mapItem.gridSize ?? roomData?.gridSize ?? 50,
      gridOffsetX: mapItem.gridOffsetX ?? 0,
      gridOffsetY: mapItem.gridOffsetY ?? 0,
      gridColor: mapItem.gridColor || roomData?.gridColor || '#f59e0b',
      gridOpacity: mapItem.gridOpacity ?? roomData?.gridOpacity ?? 0.35,
      weatherConfig: normalizeWeatherConfig(
        mapItem.weatherConfig,
        mapItem.weatherType,
        mapItem.weatherIntensity
      )
    });
    showToast(t('vtt.mapNowVisible', 'Карта «{title}» теперь видна всем игрокам!').replace('{title}', mapItem.title));
  };

  const handleDeleteSavedMap = async (mapId) => {
    if (!isRoomDM) return;
    const existingMaps = Array.isArray(roomData?.maps) ? roomData.maps : [];
    const nextMaps = existingMaps.filter((m) => m.id !== mapId);
    const fallback = nextMaps[0] || null;
    const patch = { maps: nextMaps };
    if (roomData?.activeMapId === mapId) {
      patch.activeMapId = fallback ? fallback.id : '';
      patch.mapImage = fallback ? fallback.image : '';
      if (fallback) {
        patch.gridEnabled = fallback.gridEnabled ?? roomData?.gridEnabled ?? true;
        patch.gridSize = fallback.gridSize ?? roomData?.gridSize ?? 50;
        patch.gridOffsetX = fallback.gridOffsetX ?? 0;
        patch.gridOffsetY = fallback.gridOffsetY ?? 0;
        patch.gridColor = fallback.gridColor || roomData?.gridColor || '#f59e0b';
        patch.gridOpacity = fallback.gridOpacity ?? roomData?.gridOpacity ?? 0.35;
        patch.weatherConfig = normalizeWeatherConfig(
          fallback.weatherConfig,
          fallback.weatherType,
          fallback.weatherIntensity
        );
      }
    }
    if (roomData?.dmMapId === mapId) {
      patch.dmMapId = patch.activeMapId ?? roomData?.activeMapId ?? (fallback ? fallback.id : '');
    }
    await updateRoomSettings(patch);
    if (editingMapId === mapId) {
      setEditingMapId(null);
      setEditingMapTitle('');
    }
    showToast(t('vtt.mapDeleted', 'Карта удалена из набора лобби'));
  };

  const handleMapFileUpload = async (e) => {
    if (!isRoomDM) return;
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { url, warning } = await uploadMediaImage(file, {
        folder: 'map',
        ownerId: actorUid,
        maxDim: 1600,
        quality: 0.82,
        maxMb: 10
      });
      await saveMapToLibrary(url, file.name.replace(/\.[^.]+$/, ''));
      if (warning === 'storage_unavailable') {
        showToast(t('vtt.mapCompressedFallback', 'Карта сжата и добавлена (резервное сохранение в базе).'));
      }
    } catch (err) {
      showToast(err?.message || t('vtt.mapUploadFailed', 'Не удалось загрузить карту.'));
    }
  };

  const spawnEnemyBatch = useCallback(
    async ({
      baseName,
      avatar = '',
      color = '#ef4444',
      tokenFrame = 'none',
      tokenFrameScale = 1,
      tokenCustomFrame = '',
      tokenImageScale = 1,
      tokenImageX = 0,
      tokenImageY = 0,
      tokenImageFit = 'contain',
      size = 1,
      hp = 10,
      ac = 12,
      initiativeBase = null,
      dexMod = 0,
      quantity = 1,
      hiddenForPlayers = true,
      bossEntrance = null,
      bossEntranceConfig = null,
      monster = null
    }) => {
      if (!user || !roomCode || !isRoomDM) return 0;
      const count = Math.max(1, Math.min(12, Number(quantity) || 1));
      const tokenSizeCells = Math.max(1, Number(size) || 1);
      let originX = 150;
      let originY = 150;
      if (viewportRef.current) {
        const rect = viewportRef.current.getBoundingClientRect();
        originX = Math.max(
          0,
          (rect.width / 2 - pan.x) / zoom - (activeGridSize * tokenSizeCells) / 2
        );
        originY = Math.max(
          0,
          (rect.height / 2 - pan.y) / zoom - (activeGridSize * tokenSizeCells) / 2
        );
      }

      const fallbackCreatureName = t('vtt.creature', 'Существо');
      const cleanBaseName = String(baseName || fallbackCreatureName).trim() || fallbackCreatureName;
      const existingSamePrefix = mapScopedTokens.filter((t) => {
        const tn = String(t?.name || '').trim();
        return tn === cleanBaseName || tn.startsWith(`${cleanBaseName} `);
      }).length;

      const statblockSnapshot = monster ? buildMonsterStatblockSnapshot(monster) : null;
      const tokensCol = collection(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        `vtt_tokens_${roomCode}`
      );
      const placedTokens = [...mapScopedTokens];

      for (let i = 0; i < count; i++) {
        const freePos = findNearestFreeTile({
          originX,
          originY,
          sizeCells: tokenSizeCells,
          existingTokens: placedTokens,
          gridSize: activeGridSize,
          offsetX: activeGridOffsetX,
          offsetY: activeGridOffsetY
        });
        placedTokens.push({ x: freePos.x, y: freePos.y, size: tokenSizeCells });

        const displayName =
          count > 1 || existingSamePrefix > 0
            ? `${cleanBaseName} ${existingSamePrefix + i + 1}`
            : cleanBaseName;
        const initValue =
          initiativeBase !== null && initiativeBase !== undefined
            ? Number(initiativeBase) || 10
            : rollSingleDie(20) + dexMod;

        await addDoc(tokensCol, {
          ownerId: actorUid,
          type: 'enemy',
          mapId: viewedMapId || '',
          ...(monster
            ? {
                monsterId: monster.id,
                statblock: statblockSnapshot,
                ...(statblockSnapshot?.legendaryActionsMax > 0
                  ? { legendaryActionsRemaining: statblockSnapshot.legendaryActionsMax }
                  : {}),
                monsterSpellSlotsUsed: {},
                monsterInnateUsesUsed: {}
              }
            : {}),
          name: displayName,
          avatar: avatar || '',
          color: color || '#ef4444',
          tokenFrame: tokenFrame === 'default' ? 'none' : tokenFrame || 'none',
          tokenFrameScale: Number(tokenFrameScale) || 1,
          tokenCustomFrame: tokenCustomFrame || '',
          tokenImageScale: Number(tokenImageScale) || 1,
          tokenImageX: Number(tokenImageX) || 0,
          tokenImageY: Number(tokenImageY) || 0,
          tokenImageFit: tokenImageFit || 'contain',
          tokenContourOnNone: true,
          tokenShowName: true,
          tokenShowHp: true,
          size: tokenSizeCells,
          hpCurrent: Math.max(1, Number(hp) || 10),
          hpMax: Math.max(1, Number(hp) || 10),
          ac: Math.max(0, Number(ac) || 12),
          initiative: initValue,
          conditions: [],
          hideStats: true,
          hiddenForPlayers: Boolean(hiddenForPlayers),
          ...(() => {
            const effectiveBoss =
              typeof bossEntrance === 'boolean'
                ? bossEntrance
                : monster && typeof monster.bossEntrance === 'boolean'
                ? monster.bossEntrance
                : Number(statblockSnapshot?.legendaryActionsMax) > 0;
            const resolvedCfg =
              bossEntranceConfig && typeof bossEntranceConfig === 'object'
                ? bossEntranceConfig
                : monster?.bossEntranceConfig && typeof monster.bossEntranceConfig === 'object'
                ? monster.bossEntranceConfig
                : null;
            return {
              ...(typeof bossEntrance === 'boolean' || (monster && typeof monster.bossEntrance === 'boolean')
                ? { bossEntrance: effectiveBoss }
                : {}),
              ...(resolvedCfg ? { bossEntranceConfig: resolvedCfg } : {}),
              bossRevealAt: !hiddenForPlayers && effectiveBoss ? getNowTimestamp() : 0
            };
          })(),
          x: freePos.x,
          y: freePos.y
        });
      }
      return count;
    },
    [
      user,
      roomCode,
      isRoomDM,
      pan.x,
      pan.y,
      zoom,
      activeGridSize,
      activeGridOffsetX,
      activeGridOffsetY,
      mapScopedTokens,
      actorUid,
      viewedMapId,
      t
    ]
  );

  // Обработка существа, выбранного из общего Бестиария Компендиума
  useEffect(() => {
    if (!pendingBattleSpawns?.monster || !pendingBattleSpawns?.nonce) return;
    if (processedSpawnNonceRef.current === pendingBattleSpawns.nonce) return;
    if (!user || !roomCode || !hasRoomData) return;
    if (!isRoomDM) {
      processedSpawnNonceRef.current = pendingBattleSpawns.nonce;
      showToast(t('vtt.dmOnlyAdd', 'Только Мастер комнаты может добавлять существ на стол.'));
      onConsumeBattleSpawns?.();
      return;
    }

    processedSpawnNonceRef.current = pendingBattleSpawns.nonce;
    const { monster, quantity = 1, hiddenForPlayers = true } = pendingBattleSpawns;
    const dexMod = getModifier(monster.stats?.dex ?? 10);
    const sizeNum =
      monster.size === 'Огромный' || monster.size === 'Громадный'
        ? 3
        : monster.size === 'Большой'
        ? 2
        : 1;

    const monsterArtUrl = getBestiaryCardImage(monster) || '';
    const hasDefaultBestiaryArt = !monster.avatar && Boolean(monsterArtUrl);

    spawnEnemyBatch({
      baseName: monster.name || t('vtt.creature', 'Существо'),
      avatar: monsterArtUrl,
      color: '#ef4444',
      tokenFrame: 'none',
      tokenFrameScale: 1,
      tokenCustomFrame: '',
      tokenImageScale: 1,
      tokenImageX: 0,
      tokenImageY: 0,
      tokenImageFit: hasDefaultBestiaryArt ? 'cover' : 'contain',
      size: sizeNum,
      hp: Number(monster.hp) || 10,
      ac: Number(monster.ac) || 12,
      initiativeBase: null,
      dexMod,
      quantity,
      hiddenForPlayers,
      bossEntrance:
        typeof monster.bossEntrance === 'boolean'
          ? monster.bossEntrance
          : Number(monster.legendaryActionsMax) > 0,
      bossEntranceConfig:
        monster.bossEntranceConfig && typeof monster.bossEntranceConfig === 'object'
          ? monster.bossEntranceConfig
          : null,
      monster
    })
      .then((addedCount) => {
        const suffix = addedCount > 1 ? ` ×${addedCount}` : '';
        const visLabel = hiddenForPlayers ? t('vtt.hiddenSuffix', ' (скрыто от игроков)') : '';
        showToast(
          t('vtt.addedToMap', 'На карту добавлено: {name}{suffix}{vis}')
            .replace('{name}', monster.name)
            .replace('{suffix}', suffix)
            .replace('{vis}', visLabel)
        );
      })
      .catch((err) => {
        console.error('Ошибка добавления существа из Бестиария:', err);
        showToast(t('vtt.addCreatureFailed', 'Не удалось добавить существо на карту.'));
      })
      .finally(() => {
        onConsumeBattleSpawns?.();
      });
  }, [
    pendingBattleSpawns,
    user,
    roomCode,
    hasRoomData,
    isRoomDM,
    spawnEnemyBatch,
    showToast,
    onConsumeBattleSpawns,
    t
  ]);

  const handleAddEnemyToken = async (e) => {
    e.preventDefault();
    if (!user || !roomCode || !isRoomDM || !enemyForm.name.trim()) return;
    const qty = Math.max(1, Math.min(12, Number(enemyForm.quantity) || 1));
    const hidden = enemyForm.hiddenForPlayers !== false;
    await spawnEnemyBatch({
      baseName: enemyForm.name,
      avatar: enemyForm.avatar || '',
      color: enemyForm.color || '#ef4444',
      tokenFrame: enemyForm.tokenFrame || 'none',
      tokenFrameScale: enemyForm.tokenFrameScale ?? 1,
      tokenCustomFrame: enemyForm.tokenCustomFrame || '',
      tokenImageScale: enemyForm.tokenImageScale ?? 1,
      tokenImageX: enemyForm.tokenImageX ?? 0,
      tokenImageY: enemyForm.tokenImageY ?? 0,
      tokenImageFit: enemyForm.tokenImageFit || 'contain',
      size: Number(enemyForm.size) || 1,
      hp: Number(enemyForm.hp) || 10,
      ac: Number(enemyForm.ac) || 12,
      initiativeBase: Number(enemyForm.initiative) || 10,
      quantity: qty,
      hiddenForPlayers: hidden,
      bossEntrance: Boolean(enemyForm.bossEntrance),
      bossEntranceConfig: enemyForm.bossEntrance
        ? enemyForm.bossEntranceConfig || DEFAULT_BOSS_ENTRANCE_CONFIG
        : null,
      monster: null
    });
    setEnemyForm((prev) => ({
      ...prev,
      avatar: '',
      tokenImageScale: 1,
      tokenImageX: 0,
      tokenImageY: 0,
      tokenImageFit: 'contain',
      quantity: 1
    }));
    setEnemyImagePanelOpen(false);
    setEnemyFramePanelOpen(false);
    setEnemyModalOpen(false);
    showToast(
      t('vtt.addedToMap', 'На карту добавлено: {name}{suffix}{vis}')
        .replace('{name}', enemyForm.name)
        .replace('{suffix}', qty > 1 ? ` ×${qty}` : '')
        .replace('{vis}', hidden ? t('vtt.hiddenSuffix', ' (скрыто от игроков)') : '')
    );
  };

  const processEnemyAvatarFile = async (file) => {
    if (!file) return;
    try {
      const { url } = await uploadMediaImage(file, {
        folder: 'avatar',
        ownerId: actorUid,
        maxDim: 512,
        quality: 0.85,
        maxMb: 5
      });
      setEnemyForm((prev) => ({
        ...prev,
        avatar: url,
        tokenImageScale: 1,
        tokenImageX: 0,
        tokenImageY: 0,
        tokenImageFit: 'contain'
      }));
      showToast(t('vtt.enemyPortraitLoaded', 'Портрет врага загружен без обрезки!'));
    } catch (err) {
      showToast(err?.message || t('vtt.imageProcessFailed', 'Не удалось обработать изображение.'));
    }
  };

  const handleEnemyAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      await processEnemyAvatarFile(file);
    }
    e.target.value = '';
  };

  const handleEnemyCustomFrameUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { url } = await uploadMediaImage(file, {
        folder: 'frame',
        ownerId: actorUid,
        maxDim: 256,
        quality: 0.9,
        preserveAlpha: true,
        maxMb: 3
      });
      setEnemyForm((prev) => ({
        ...prev,
        tokenFrame: 'custom',
        tokenCustomFrame: url
      }));
      showToast(t('vtt.customFrameLoaded', 'Своя прозрачная рамка врага загружена!'));
    } catch (err) {
      showToast(err?.message || t('vtt.frameProcessFailed', 'Не удалось обработать PNG-рамку.'));
    }
  };

  const saveDrawingsToRoom = async (nextDrawings) => {
    if (!user || !roomCode) return;
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
    await updateDoc(roomRef, { drawings: nextDrawings });
  };

  const fogMapKey = (viewedMapId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  const activeFogState = normalizeFogState(roomData?.fogByMap?.[fogMapKey]);
  const getFogMapDims = () => ({
    width: displayedMapImage ? mapImageBounds?.width || 1400 : 1400,
    height: displayedMapImage ? mapImageBounds?.height || 1000 : 1000
  });
  const worldToFogNorm = (worldPt) => {
    const dims = getFogMapDims();
    return {
      x: Math.max(0, Math.min(1, worldPt.x / Math.max(1, dims.width))),
      y: Math.max(0, Math.min(1, worldPt.y / Math.max(1, dims.height)))
    };
  };
  const snapWallWorldToNorm = (rawWorld) => {
    const targetWorld = snapWallsToGrid ? snapToGridCorner(rawWorld) : rawWorld;
    const norm = worldToFogNorm(targetWorld);
    return { x: roundNorm(norm.x), y: roundNorm(norm.y) };
  };
  const fogMapDims = getFogMapDims();
  const fogBlockingSegments = activeFogState.dynamicVision
    ? getBlockingWallSegments(activeFogState.walls, fogMapDims.width, fogMapDims.height)
    : [];
  const fogVisionOrigins = activeFogState.dynamicVision
    ? mapScopedTokens
        .filter((tok) => tok?.type === 'player')
        .map((tok) => {
          const p = localTokenPos[tok.id] || { x: tok.x || 0, y: tok.y || 0 };
          const tokenPx = activeGridSize * (Number(tok.size) || 1);
          return {
            x: (Number(p.x) || 0) + tokenPx / 2,
            y: (Number(p.y) || 0) + tokenPx / 2
          };
        })
    : [];
  const shouldHideTokenByFog = (tok, pos) => {
    if (isDmModeActive || !activeFogState.enabled) return false;
    if (isOwnedByActor(tok?.ownerId)) return false;
    return isTokenHiddenByFog(
      tok,
      pos,
      activeGridSize,
      activeFogState,
      fogMapDims.width,
      fogMapDims.height,
      activeFogState.dynamicVision ? fogVisionOrigins : null,
      activeFogState.dynamicVision ? fogBlockingSegments : null
    );
  };
  const saveFogState = async (nextFog) => {
    if (!isDmModeActive || !user || !roomCode) return;
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
    const cleaned = normalizeFogState(nextFog);
    try {
      await updateDoc(roomRef, { [`fogByMap.${fogMapKey}`]: cleaned });
    } catch (err) {
      console.error('Ошибка сохранения тумана войны:', err);
      showToast(t('vtt.saveError', 'Не удалось сохранить изменения'));
    }
  };
  const handleToggleFog = async () => {
    if (!isDmModeActive) return;
    const nextEnabled = !activeFogState.enabled;
    const hasExisting = Boolean(roomData?.fogByMap?.[fogMapKey]);
    await saveFogState({
      ...activeFogState,
      enabled: nextEnabled,
      baseHidden: hasExisting ? activeFogState.baseHidden : true,
      shapes: hasExisting ? activeFogState.shapes : []
    });
  };
  const handleFogCoverAll = async () => {
    if (!isDmModeActive) return;
    await saveFogState({
      ...activeFogState,
      enabled: true,
      baseHidden: true,
      shapes: []
    });
    showToast(t('vtt.fogCoveredToast', 'Карта полностью скрыта туманом войны'));
  };
  const handleFogRevealAll = async () => {
    if (!isDmModeActive) return;
    await saveFogState({
      ...activeFogState,
      enabled: false,
      baseHidden: false,
      shapes: []
    });
    showToast(t('vtt.fogRevealedToast', 'Туман войны полностью снят'));
  };
  const handleFogUndo = async () => {
    if (!isDmModeActive || activeFogState.shapes.length === 0) return;
    await saveFogState({
      ...activeFogState,
      shapes: activeFogState.shapes.slice(0, -1)
    });
  };
  const handleFogOpacityChange = async (value) => {
    if (!isDmModeActive) return;
    const clamped = Math.max(0.25, Math.min(0.9, Number(value) || 0.62));
    await saveFogState({
      ...activeFogState,
      opacityDm: clamped
    });
  };
  const handleToggleDynamicVision = async () => {
    if (!isDmModeActive) return;
    const nextDyn = !activeFogState.dynamicVision;
    await saveFogState({
      ...activeFogState,
      enabled: nextDyn ? true : activeFogState.enabled,
      dynamicVision: nextDyn
    });
    showToast(
      nextDyn
        ? t('vtt.dynamicVisionOnToast', 'Динамический обзор от токенов игроков включён')
        : t('vtt.dynamicVisionOffToast', 'Динамический обзор выключен')
    );
  };
  const handleChangeVisionRange = async (cells) => {
    if (!isDmModeActive) return;
    const clamped = Math.max(2, Math.min(40, Math.round(Number(cells) || 12)));
    await saveFogState({
      ...activeFogState,
      visionRangeCells: clamped
    });
  };
  const handleToggleDoorById = async (doorId) => {
    if (!isDmModeActive || !doorId) return;
    const nextWalls = activeFogState.walls.map((w) =>
      w.id === doorId && w.type === 'door' ? { ...w, open: !w.open } : w
    );
    await saveFogState({
      ...activeFogState,
      walls: nextWalls
    });
  };
  const handleUndoWall = async () => {
    if (!isDmModeActive || activeFogState.walls.length === 0) return;
    setWallAnchorNorm(null);
    await saveFogState({
      ...activeFogState,
      walls: activeFogState.walls.slice(0, -1)
    });
  };
  const handleClearWalls = async () => {
    if (!isDmModeActive || activeFogState.walls.length === 0) return;
    setWallAnchorNorm(null);
    setHoveredWallId(null);
    await saveFogState({
      ...activeFogState,
      walls: []
    });
    showToast(t('vtt.wallsClearedToast', 'Все стены и двери на карте удалены'));
  };

  const handleClearMyDrawings = async () => {
    const current = roomData?.drawings || [];
    const targetMap = viewedMapId || '';
    const filtered = current.filter(
      (d) => (d.mapId || playersMapId || '') !== targetMap || !isOwnedByActor(d.ownerId)
    );
    await saveDrawingsToRoom(filtered);
    showToast(t('vtt.myDrawingsCleared', 'Ваши рисунки и шаблоны на этой карте очищены.'));
  };

  const handleClearAllDrawings = async () => {
    if (!isRoomDM) return;
    setSelectedDrawingId(null);
    const current = roomData?.drawings || [];
    const targetMap = viewedMapId || '';
    const remaining = current.filter((d) => (d.mapId || playersMapId || '') !== targetMap);
    await saveDrawingsToRoom(remaining);
    showToast(t('vtt.allDrawingsCleared', 'Все рисунки на текущей карте очищены Мастером.'));
  };

  const handleUndoLastDrawing = async () => {
    const current = roomData?.drawings || [];
    if (current.length === 0) return;
    const targetMap = viewedMapId || '';

    let idxToRemove = -1;
    for (let i = current.length - 1; i >= 0; i--) {
      const matchesMap = (current[i].mapId || playersMapId || '') === targetMap;
      if (!matchesMap) continue;
      if (isRoomDM || isOwnedByActor(current[i].ownerId)) {
        idxToRemove = i;
        break;
      }
    }

    if (idxToRemove === -1) {
      showToast(t('vtt.noDrawingsToUndo', 'На этой карте нет рисунков для отмены.'));
      return;
    }

    const removed = current[idxToRemove];
    if (selectedDrawingId === removed?.id) {
      setSelectedDrawingId(null);
    }
    const next = current.filter((_, idx) => idx !== idxToRemove);
    await saveDrawingsToRoom(next);
    showToast(t('vtt.lastDrawingRemoved', 'Последний рисунок удалён.'));
  };

  const handleDeleteSingleDrawing = async (drawingId) => {
    const current = roomData?.drawings || [];
    const target = current.find((d) => d.id === drawingId);
    if (!target) return;
    if (!isRoomDM && !isOwnedByActor(target.ownerId)) return;
    if (selectedDrawingId === drawingId) setSelectedDrawingId(null);
    await saveDrawingsToRoom(current.filter((d) => d.id !== drawingId));
  };

  const handleToggleDrawingAoeStyle = async (drawingId) => {
    const current = roomData?.drawings || [];
    const target = current.find((d) => d.id === drawingId);
    if (!target || (target.type !== 'circle' && target.type !== 'cone')) return;
    if (!isRoomDM && !isOwnedByActor(target.ownerId)) return;
    const nextStyle = (target.aoeStyle || 'grid') === 'grid' ? 'smooth' : 'grid';
    const next = current.map((d) =>
      d.id === drawingId ? { ...d, aoeStyle: nextStyle } : d
    );
    await saveDrawingsToRoom(next);
    showToast(
      nextStyle === 'grid'
        ? t('vtt.templateModeGrid', 'Шаблон переключён: по квадратам')
        : t('vtt.templateModeNormal', 'Шаблон переключён: нормально')
    );
  };

  const updateToken = async (tokenId, patch) => {
    if (!user || !roomCode) return;
    const target = tokens.find((t) => t.id === tokenId);
    if (!target) return;
    if (!isRoomDM && !isOwnedByActor(target.ownerId)) return;

    const safePatch = { ...patch };
    if (!isRoomDM) {
      delete safePatch.size;
      delete safePatch.ownerId;
      delete safePatch.type;
    }

    const tokenRef = doc(db, 'artifacts', appId, 'public', 'data', `vtt_tokens_${roomCode}`, tokenId);
    await updateDoc(tokenRef, safePatch);
  };

  const deleteToken = async (tokenId) => {
    if (!user || !roomCode || !isRoomDM) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `vtt_tokens_${roomCode}`, tokenId));
  };

  const toggleTokenCondition = async (token, conditionId) => {
    if (!user || !roomCode || !token) return;
    if (!isRoomDM && !isOwnedByActor(token.ownerId)) return;
    const current = Array.isArray(token.conditions) ? token.conditions : [];
    const exists = current.includes(conditionId);
    const next = exists
      ? current.filter((c) => c !== conditionId)
      : [...current, conditionId];
    await updateToken(token.id, { conditions: next });
  };

  const toggleTokenAura = async (token, auraPreset) => {
    if (!user || !roomCode || !token || !auraPreset) return;
    if (!isRoomDM && !isOwnedByActor(token.ownerId)) return;
    const current = Array.isArray(token.auras) ? token.auras : [];
    const exists = current.some((a) => a && a.id === auraPreset.id);
    const next = exists
      ? current.filter((a) => a && a.id !== auraPreset.id)
      : [
          ...current,
          {
            id: auraPreset.id,
            radiusFt: auraPreset.defaultRadiusFt || 10,
            color: auraPreset.color || '#fbbf24'
          }
        ];
    await updateToken(token.id, { auras: next });
  };

  const updateTokenAuraRadius = async (token, auraId, radiusFt) => {
    if (!user || !roomCode || !token || !auraId) return;
    if (!isRoomDM && !isOwnedByActor(token.ownerId)) return;
    const current = Array.isArray(token.auras) ? token.auras : [];
    const safeRadius = Math.max(5, Math.min(1000, Math.round(Number(radiusFt) || 10)));
    const next = current.map((a) =>
      a && a.id === auraId ? { ...a, radiusFt: safeRadius } : a
    );
    await updateToken(token.id, { auras: next });
  };

  const handleCloseRoom = async () => {
    if (!user || !roomCode || !isDmModeActive) return;
    const code = roomCode;
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', code));
    const nextSaved = (profile.savedRooms || []).filter((c) => c !== code);
    try {
      window.localStorage?.removeItem(`arcane_vtt_room_${appId}_${actorUid}`);
    } catch {}
    await updateProfile({ activeRoomId: '', savedRooms: nextSaved });
    setRoomCode('');
    showToast(t('vtt.lobbyClosedAll', 'Лобби закрыто и удалено для всех участников.'));
  };

  const hasSpiritualWeaponSpell = Boolean(
    Array.isArray(activeChar?.spells) &&
      activeChar.spells.some((s) => {
        const sid = String(s?.id || s?.spellId || '').toLowerCase();
        const sname = String(s?.name || '').toLowerCase();
        return (
          sid === 'spiritual_weapon' ||
          /духовное\s+оружие|spiritual\s+weapon/i.test(sname)
        );
      })
  );
  const swProfBonus = getProficiencyBonus(activeChar?.level || 1);
  const swAbilityKey =
    activeChar?.spellcastingAbility && activeChar.spellcastingAbility !== 'none'
      ? activeChar.spellcastingAbility
      : 'wis';
  const swAbilityMod = getModifier(activeChar?.stats?.[swAbilityKey] ?? 10);
  const swAttackBonus = swProfBonus + swAbilityMod;
  const customSummons = Array.isArray(activeChar?.summons) ? activeChar.summons : [];
  const hasAnySummonOption = hasSpiritualWeaponSpell || customSummons.length > 0;
  const myActiveSummonTokens = mapScopedTokens.filter(
    (t) => t.type === 'summon' && isOwnedByActor(t.ownerId)
  );
  const mySpiritualWeaponToken =
    myActiveSummonTokens.find((t) => t.summonKind === 'spiritual_weapon') || null;

  useEffect(() => {
    const animatedTokens = mapScopedTokens.filter(
      (t) => t.type === 'summon' || (t.type === 'enemy' && Number(t.bossRevealAt) > 0)
    );
    if (animatedTokens.length === 0) return;
    const now = getNowTimestamp();
    let maxRemaining = 0;
    animatedTokens.forEach((t) => {
      if (t.type === 'summon') {
        const summonRem = 1550 - (now - (Number(t.summonedAt) || 0));
        const attackRem = 620 - (now - (Number(t.attackedAt) || 0));
        maxRemaining = Math.max(maxRemaining, summonRem, attackRem);
      } else if (t.type === 'enemy' && !t.hiddenForPlayers) {
        const bossRem = BOSS_ENTRANCE_DURATION_MS + 100 - (now - (Number(t.bossRevealAt) || 0));
        maxRemaining = Math.max(maxRemaining, bossRem);
      }
    });
    if (maxRemaining <= 0) return;
    const timer = setTimeout(() => {
      setSwAnimTick(getNowTimestamp());
    }, maxRemaining + 40);
    return () => clearTimeout(timer);
  }, [mapScopedTokens, swAnimTick]);

  const handleSummonSpiritualWeapon = async ({ form, color, slotLevel, name }) => {
    if (!user || !actorUid || !roomCode) return;
    const tokensCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_tokens_${roomCode}`);

    // Replace existing Spiritual Weapon for this caster on the room (PHB rule)
    const oldTokens = tokens.filter(
      (t) =>
        t.type === 'summon' &&
        t.summonKind === 'spiritual_weapon' &&
        isOwnedByActor(t.ownerId)
    );
    for (const old of oldTokens) {
      try {
        await deleteDoc(doc(tokensCol, old.id));
      } catch (err) {
        console.error('Ошибка замены Духовного оружия:', err);
      }
    }

    const casterHeroToken = mapScopedTokens.find(
      (t) => t.type === 'player' && isOwnedByActor(t.ownerId)
    );
    let originX = casterHeroToken ? Number(casterHeroToken.x) || 100 : 150;
    let originY = casterHeroToken ? Number(casterHeroToken.y) || 100 : 150;
    if (!casterHeroToken && viewportRef.current) {
      const rect = viewportRef.current.getBoundingClientRect();
      originX = Math.max(0, (rect.width / 2 - pan.x) / zoom - activeGridSize / 2);
      originY = Math.max(0, (rect.height / 2 - pan.y) / zoom - activeGridSize / 2);
    }

    const freePos = findNearestFreeTile({
      originX,
      originY,
      sizeCells: 1,
      existingTokens: mapScopedTokens.filter((t) => !oldTokens.some((o) => o.id === t.id)),
      gridSize: activeGridSize,
      offsetX: activeGridOffsetX,
      offsetY: activeGridOffsetY
    });

    const nowTs = getNowTimestamp();
    const damageDice = getSpiritualWeaponDamageDice(slotLevel);
    const createdRef = await addDoc(tokensCol, {
      ownerId: actorUid,
      ownerName: activeChar?.name || profile.displayName || t('vtt.player', 'Игрок'),
      type: 'summon',
      summonKind: 'spiritual_weapon',
      mapId: viewedMapId || '',
      name: name || t('vtt.swTitle', 'Духовное оружие'),
      weaponForm: form || 'halberd',
      color: color || SPIRITUAL_WEAPON_COLORS[0].hex,
      slotLevel: Number(slotLevel) || 2,
      attackBonus: swAttackBonus,
      abilityMod: swAbilityMod,
      damageDice,
      summonedAt: nowTs,
      attackedAt: 0,
      size: 1,
      hpCurrent: 1,
      hpMax: 1,
      ac: 0,
      initiative: -999,
      conditions: [],
      hideStats: false,
      hiddenForPlayers: false,
      tokenShowName: true,
      tokenShowHp: false,
      x: freePos.x,
      y: freePos.y
    });

    setSwAnimTick(nowTs);
    setSpiritualWeaponModalOpen(false);
    setSelectedMapTokenId(createdRef.id);
    const formObj = SPIRITUAL_WEAPON_FORMS.find((f) => f.id === form);
    const formLabel = formObj
      ? t(`spiritual.form.${formObj.id}.label`, formObj.label)
      : t('vtt.weaponDefault', 'Оружие');
    const swDisplayName = name || t('vtt.swTitle', 'Духовное оружие');
    showToast(
      t('vtt.swSummonedToast', 'Призвано «{name}» ({form}, {level} круг)!')
        .replace('{name}', swDisplayName)
        .replace('{form}', formLabel)
        .replace('{level}', slotLevel)
    );

    try {
      const logsCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_logs_${roomCode}`);
      await addDoc(logsCol, {
        type: 'system',
        author: activeChar?.name || profile.displayName || t('vtt.player', 'Игрок'),
        text: t('vtt.swSummonedLog', 'Призывает «{name}» ({form}, {level} круг)!')
          .replace('{name}', swDisplayName)
          .replace('{form}', formLabel)
          .replace('{level}', slotLevel),
        timestamp: nowTs
      });
    } catch {}
  };

  const handleSummonCustomPet = async (tpl) => {
    if (!user || !actorUid || !roomCode || !tpl) return;
    const tokensCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_tokens_${roomCode}`);
    const sz = Math.max(1, Math.min(3, Number(tpl.size) || 1));

    const casterHeroToken = mapScopedTokens.find(
      (t) => t.type === 'player' && isOwnedByActor(t.ownerId)
    );
    let originX = casterHeroToken ? Number(casterHeroToken.x) || 100 : 150;
    let originY = casterHeroToken ? Number(casterHeroToken.y) || 100 : 150;
    if (!casterHeroToken && viewportRef.current) {
      const rect = viewportRef.current.getBoundingClientRect();
      originX = Math.max(0, (rect.width / 2 - pan.x) / zoom - (activeGridSize * sz) / 2);
      originY = Math.max(0, (rect.height / 2 - pan.y) / zoom - (activeGridSize * sz) / 2);
    }

    const freePos = findNearestFreeTile({
      originX,
      originY,
      sizeCells: sz,
      existingTokens: mapScopedTokens,
      gridSize: activeGridSize,
      offsetX: activeGridOffsetX,
      offsetY: activeGridOffsetY
    });

    const vfxMeta = getSummonVfxMeta(tpl.vfxTheme);
    const inInit = Boolean(tpl.inInitiative);
    const rolledInit = inInit ? rollSingleDie(20) + (Number(tpl.initiativeBonus) || 0) : -999;
    const nowTs = getNowTimestamp();

    const createdRef = await addDoc(tokensCol, {
      ownerId: actorUid,
      ownerName: activeChar?.name || profile.displayName || t('vtt.player', 'Игрок'),
      type: 'summon',
      summonKind: 'custom',
      templateId: tpl.id || '',
      mapId: viewedMapId || '',
      name: tpl.name || t('vtt.summonDefault', 'Призыв'),
      avatar: tpl.avatar || '',
      color: vfxMeta.hex,
      vfxTheme: vfxMeta.id,
      tokenFrame: 'default',
      tokenImageFit: 'contain',
      tokenImageScale: Math.max(0.4, Math.min(3, Number(tpl.tokenImageScale) || 1)),
      tokenImageX: Math.max(-100, Math.min(100, Number(tpl.tokenImageX) || 0)),
      tokenImageY: Math.max(-100, Math.min(100, Number(tpl.tokenImageY) || 0)),
      tokenShowName: true,
      tokenShowHp: true,
      size: sz,
      hpCurrent: Math.max(1, Number(tpl.hp) || 10),
      hpMax: Math.max(1, Number(tpl.hp) || 10),
      ac: Number(tpl.ac) || 10,
      speed: Number(tpl.speed) || 30,
      inInitiative: inInit,
      initiative: rolledInit,
      traits: tpl.traits || '',
      actions: Array.isArray(tpl.actions) ? tpl.actions : [],
      conditions: [],
      hideStats: false,
      hiddenForPlayers: false,
      summonedAt: nowTs,
      attackedAt: 0,
      x: freePos.x,
      y: freePos.y
    });

    setSwAnimTick(nowTs);
    setLeftDockPanel(null);
    setSelectedMapTokenId(createdRef.id);
    showToast(
      t('vtt.summonToast', 'Призвано «{name}»{initPart}!')
        .replace('{name}', tpl.name)
        .replace(
          '{initPart}',
          inInit ? t('vtt.initPartParens', ' (инициатива {n})').replace('{n}', rolledInit) : ''
        )
    );

    try {
      const logsCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_logs_${roomCode}`);
      await addDoc(logsCol, {
        type: 'system',
        author: activeChar?.name || profile.displayName || t('vtt.player', 'Игрок'),
        text: t('vtt.summonLog', 'Призывает «{name}» ({vfx}){initPart}!')
          .replace('{name}', tpl.name)
          .replace('{vfx}', t(`summonVfx.${vfxMeta.id}.label`, vfxMeta.label))
          .replace(
            '{initPart}',
            inInit ? t('vtt.initPartDash', ' — инициатива {n}').replace('{n}', rolledInit) : ''
          ),
        timestamp: nowTs
      });
    } catch {}
  };

  const handleDismissSpiritualWeapon = async (
    tokenId,
    label = t('vtt.swDismissed', 'Духовное оружие развеяно.')
  ) => {
    if (!roomCode || !tokenId) return;
    try {
      const tokenRef = doc(db, 'artifacts', appId, 'public', 'data', `vtt_tokens_${roomCode}`, tokenId);
      await deleteDoc(tokenRef);
      if (selectedMapTokenId === tokenId) setSelectedMapTokenId(null);
      showToast(label);
    } catch (err) {
      console.error('Ошибка удаления призыва:', err);
    }
  };

  const sortedCombatants = [...mapScopedTokens]
    .filter((t) => !(t.type === 'summon' && !t.inInitiative))
    .sort(
      (a, b) =>
        (Number(b.initiative) || 0) - (Number(a.initiative) || 0) ||
        (a.name || '').localeCompare(b.name || '') ||
        String(a.id).localeCompare(String(b.id))
    );

  const normalizedTurnIndex =
    sortedCombatants.length > 0
      ? (((roomData?.activeTurnIndex || 0) % sortedCombatants.length) + sortedCombatants.length) %
        sortedCombatants.length
      : 0;

  const rotatedCombatants =
    sortedCombatants.length > 0
      ? [
          ...sortedCombatants.slice(normalizedTurnIndex),
          ...sortedCombatants.slice(0, normalizedTurnIndex)
        ]
      : [];

  const activeCombatantId = rotatedCombatants[0]?.id || null;

  const nextTurn = async () => {
    if (!isDmModeActive || sortedCombatants.length === 0) return;
    let nextIdx = normalizedTurnIndex + 1;
    let nextRound = roomData?.round || 1;
    if (nextIdx >= sortedCombatants.length) {
      nextIdx = 0;
      nextRound += 1;
    }
    const nextToken = sortedCombatants[nextIdx];
    await updateRoomSettings({ activeTurnIndex: nextIdx, round: nextRound });
    // D&D 5e rule: Legendary actions refresh at the start of the creature's own turn
    if (nextToken && nextToken.type === 'enemy') {
      const liveM = nextToken.monsterId
        ? (bestiaryEntries || []).find((m) => m.id === nextToken.monsterId) || null
        : null;
      const maxLA = Number(liveM?.legendaryActionsMax ?? nextToken.statblock?.legendaryActionsMax ?? 0);
      if (maxLA > 0) {
        const curLA = Number(nextToken.legendaryActionsRemaining ?? maxLA);
        if (curLA < maxLA) {
          await updateToken(nextToken.id, { legendaryActionsRemaining: maxLA });
          showToast(
            t('vtt.laRestored', '«{name}»: легендарные действия восстановлены ({max}/{max})')
              .replace('{name}', nextToken.name)
              .replaceAll('{max}', maxLA)
          );
        }
      }
    }
  };

  const resetCombatRounds = async () => {
    if (!isDmModeActive) return;
    await updateRoomSettings({ activeTurnIndex: 0, round: 1 });
    showToast(t('vtt.roundsReset', 'Раунды и порядок хода сброшены (Раунд 1).'));
  };

  const handleInitRollEntry = async (entryId) => {
    if (!user || !roomCode) return;
    const baseSeq = roomData?.initiativeRollSeq || initiativeRollEvent;
    const entry = Array.isArray(baseSeq?.entries)
      ? baseSeq.entries.find((e) => e.id === entryId)
      : null;
    if (!entry) return;
    if (!isRoomDM && !isOwnedByActor(entry.ownerId)) return;

    const bonus = Number(entry.bonus) || 0;
    const nat = rollSingleDie(20);
    const result = {
      nat,
      total: nat + bonus,
      ready: true,
      manual: false,
      rolledAt: getNowTimestamp()
    };

    setInitiativeRollEvent((prev) =>
      prev
        ? {
            ...prev,
            results: { ...(prev.results || {}), [entryId]: result }
          }
        : prev
    );
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
    await updateDoc(roomRef, { [`initiativeRollSeq.results.${entryId}`]: result });
  };

  const handleInitManualEntry = async (entryId, totalValue) => {
    if (!user || !roomCode) return;
    const parsed = parseInt(String(totalValue), 10);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(-10, Math.min(99, parsed));
    const baseSeq = roomData?.initiativeRollSeq || initiativeRollEvent;
    const entry = Array.isArray(baseSeq?.entries)
      ? baseSeq.entries.find((e) => e.id === entryId)
      : null;
    if (!entry) return;
    if (!isRoomDM && !isOwnedByActor(entry.ownerId)) return;

    const result = {
      nat: null,
      total: clamped,
      ready: true,
      manual: true,
      rolledAt: getNowTimestamp()
    };

    setInitiativeRollEvent((prev) =>
      prev
        ? {
            ...prev,
            results: { ...(prev.results || {}), [entryId]: result }
          }
        : prev
    );
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
    await updateDoc(roomRef, { [`initiativeRollSeq.results.${entryId}`]: result });
  };

  const handleInitRollAll = async () => {
    if (!isDmModeActive || !user || !roomCode) return;
    const baseSeq = roomData?.initiativeRollSeq || initiativeRollEvent;
    const rawEntries = Array.isArray(baseSeq?.entries) ? baseSeq.entries : [];
    if (rawEntries.length === 0) return;

    const curResults = baseSeq?.results && typeof baseSeq.results === 'object' ? baseSeq.results : {};
    const hasUnrolled = rawEntries.some((e) => !curResults[e.id]?.ready);
    const nowTs = getNowTimestamp();
    const patch = {};
    const nextResults = { ...curResults };

    rawEntries.forEach((entry) => {
      if (hasUnrolled && curResults[entry.id]?.ready) return;
      const bonus = Number(entry.bonus) || 0;
      const nat = rollSingleDie(20);
      const res = {
        nat,
        total: nat + bonus,
        ready: true,
        manual: false,
        rolledAt: nowTs
      };
      nextResults[entry.id] = res;
      patch[`initiativeRollSeq.results.${entry.id}`] = res;
    });

    if (Object.keys(patch).length === 0) return;
    setInitiativeRollEvent((prev) => (prev ? { ...prev, results: nextResults } : prev));
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
    await updateDoc(roomRef, patch);
  };

  const handleInitStartCombat = async () => {
    if (!isDmModeActive || !user || !roomCode) return;
    const baseSeq = roomData?.initiativeRollSeq || initiativeRollEvent;
    const nowTs = getNowTimestamp();
    const rawEntries = Array.isArray(baseSeq?.entries) ? baseSeq.entries : [];
    const curResults = baseSeq?.results && typeof baseSeq.results === 'object' ? baseSeq.results : {};
    const finalResults = { ...curResults };

    const tokenUpdates = rawEntries.map((entry) => {
      const existing = curResults[entry.id];
      let res = existing;
      if (!existing?.ready || existing.total === null || existing.total === undefined) {
        const bonus = Number(entry.bonus) || 0;
        const nat = rollSingleDie(20);
        res = {
          nat,
          total: nat + bonus,
          ready: true,
          manual: false,
          rolledAt: nowTs
        };
        finalResults[entry.id] = res;
      }
      return updateToken(entry.id, { initiative: Number(res.total) || 0 });
    });

    await Promise.all(tokenUpdates);

    const closedSeq = baseSeq
      ? { ...baseSeq, results: finalResults, phase: 'done', completedAt: nowTs }
      : null;
    setInitiativeRollEvent(null);
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
    await updateDoc(roomRef, {
      combatActive: true,
      activeTurnIndex: 0,
      round: 1,
      ...(closedSeq ? { initiativeRollSeq: closedSeq } : {})
    });
  };

  const handleCloseInitiativeRoll = useCallback(async () => {
    const baseSeq = roomData?.initiativeRollSeq || initiativeRollEvent;
    if (isDmModeActive && user && roomCode && baseSeq?.phase === 'rolling') {
      setInitiativeRollEvent(null);
      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
      await updateDoc(roomRef, {
        'initiativeRollSeq.phase': 'cancelled'
      });
      return;
    }
    if (baseSeq?.id) {
      dismissedInitRollIdRef.current = String(baseSeq.id);
    }
    setInitiativeRollEvent(null);
  }, [isDmModeActive, user, roomCode, roomData?.initiativeRollSeq, initiativeRollEvent]);

  const toggleCombatMode = async () => {
    if (!isDmModeActive) return;
    if (isCombatActive) {
      await updateRoomSettings({ combatActive: false });
    } else {
      const participants = [...sortedCombatants];
      if (participants.length > 0) {
        const rollEntries = participants.map((tok) => {
          let bonus = 0;
          if (tok.type === 'player' && isOwnedByActor(tok.ownerId) && activeChar) {
            bonus = getModifier(activeChar.stats?.dex) + (Number(activeChar.initiativeBonus) || 0);
          } else if (typeof tok.initBonus === 'number') {
            bonus = tok.initBonus;
          } else if (tok.statblock?.stats?.dex !== undefined) {
            bonus = getModifier(tok.statblock.stats.dex);
          }
          const tokVisual = resolveEnemyTokenVisual(tok);
          return {
            id: tok.id,
            ownerId: tok.ownerId || '',
            name: tok.name || t('vtt.fighterDefault', 'Боец'),
            avatar: tokVisual.avatar,
            objectPosition: tokVisual.imagePosition,
            color: tok.color || (tok.type === 'enemy' ? '#ef4444' : '#38bdf8'),
            type: tok.type || 'enemy',
            hiddenForPlayers: tok.type === 'enemy' && Boolean(tok.hiddenForPlayers),
            bonus
          };
        });

        const nowTs = getNowTimestamp();
        const seqPayload = {
          id: createUniqueId('init'),
          startedAt: nowTs,
          phase: 'rolling',
          entries: rollEntries,
          results: {}
        };
        seenInitRollIdRef.current = seqPayload.id;
        dismissedInitRollIdRef.current = '';
        setInitiativeRollEvent(seqPayload);
        await updateRoomSettings({
          initiativeRollSeq: seqPayload
        });
      } else {
        await updateRoomSettings({ combatActive: true, activeTurnIndex: 0, round: 1 });
      }
    }
  };

  const screenToWorld = (clientX, clientY) => {
    if (!viewportRef.current) return { x: 0, y: 0 };
    const rect = viewportRef.current.getBoundingClientRect();
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom
    };
  };

  const triggerWispPing = (wx, wy) => {
    const payload = buildWispPayload(wx, wy);
    setLocalWisp(payload);
    setWispNow(payload.createdAt);
    setWispClickBurst(true);
    if (wispBurstTimeoutRef.current) clearTimeout(wispBurstTimeoutRef.current);
    wispBurstTimeoutRef.current = setTimeout(() => {
      setWispClickBurst(false);
    }, 220);
    syncLiveWisp(payload);
  };

  const snapToGridCellCenter = (pos) => {
    const gsCur = activeGridSize;
    const ox = activeGridOffsetX;
    const oy = activeGridOffsetY;
    const col = Math.floor((pos.x - ox) / gsCur);
    const row = Math.floor((pos.y - oy) / gsCur);
    return {
      x: Math.round(ox + (col + 0.5) * gsCur),
      y: Math.round(oy + (row + 0.5) * gsCur)
    };
  };

  const snapToGridCorner = (pos) => {
    const gsCur = activeGridSize;
    const ox = activeGridOffsetX;
    const oy = activeGridOffsetY;
    return {
      x: Math.round(ox + Math.round((pos.x - ox) / gsCur) * gsCur),
      y: Math.round(oy + Math.round((pos.y - oy) / gsCur) * gsCur)
    };
  };

  const snapEndByGridStep = (start, targetPos, shapeType) => {
    const gsCur = activeGridSize;
    if (shapeType === 'square') {
      return snapToGridCorner(targetPos);
    }
    if (shapeType === 'ruler') {
      const dCol = Math.round((targetPos.x - start.x) / gsCur);
      const dRow = Math.round((targetPos.y - start.y) / gsCur);
      return {
        x: Math.round(start.x + dCol * gsCur),
        y: Math.round(start.y + dRow * gsCur)
      };
    }
    if (shapeType === 'circle' || shapeType === 'cone') {
      const dx = targetPos.x - start.x;
      const dy = targetPos.y - start.y;
      const rCells = Math.round(Math.hypot(dx, dy) / gsCur);
      if (rCells <= 0) return { x: start.x, y: start.y };
      const angle = Math.atan2(dy, dx);
      return {
        x: Math.round(start.x + rCells * gsCur * Math.cos(angle)),
        y: Math.round(start.y + rCells * gsCur * Math.sin(angle))
      };
    }
    return { x: Math.round(targetPos.x), y: Math.round(targetPos.y) };
  };

  const handlePointerDownCanvas = (e) => {
    if (e.touches && e.touches.length >= 2) return;
    const isRightClick = e.button === 2 && e.type !== 'touchstart';
    if (isRightClick && isDmModeActive && wallsPanelOpen && wallAnchorNorm) {
      e.preventDefault();
      setWallAnchorNorm(null);
      return;
    }
    if (e.button !== 0 && e.type !== 'touchstart') return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const rawWorld = screenToWorld(clientX, clientY);
    const worldPos = { x: Math.round(rawWorld.x), y: Math.round(rawWorld.y) };

    if (isDmModeActive && wallsPanelOpen && wallTool !== 'pan') {
      if (wallTool === 'toggle_door') {
        const hitDoor = findNearestWall(
          activeFogState.walls,
          rawWorld.x,
          rawWorld.y,
          fogMapDims.width,
          fogMapDims.height,
          18 / Math.max(0.35, zoom),
          'door'
        );
        if (hitDoor) {
          handleToggleDoorById(hitDoor.id);
        }
        return;
      }
      if (wallTool === 'erase') {
        const hit = findNearestWall(
          activeFogState.walls,
          rawWorld.x,
          rawWorld.y,
          fogMapDims.width,
          fogMapDims.height,
          14 / Math.max(0.35, zoom)
        );
        if (hit) {
          setHoveredWallId(null);
          saveFogState({
            ...activeFogState,
            walls: activeFogState.walls.filter((w) => w.id !== hit.id)
          });
        }
        return;
      }
      const ptNorm = snapWallWorldToNorm(rawWorld);
      if (!wallAnchorNorm) {
        setWallAnchorNorm(ptNorm);
        setWallCursorNorm(ptNorm);
      } else {
        const dist = Math.hypot(ptNorm.x - wallAnchorNorm.x, ptNorm.y - wallAnchorNorm.y);
        if (dist >= 0.002) {
          const newWall = {
            id: createUniqueId('wall'),
            x1: wallAnchorNorm.x,
            y1: wallAnchorNorm.y,
            x2: ptNorm.x,
            y2: ptNorm.y,
            type: wallTool === 'door' || wallTool === 'window' ? wallTool : 'wall',
            open: false
          };
          saveFogState({
            ...activeFogState,
            walls: [...activeFogState.walls, newWall].slice(-FOG_MAX_WALLS)
          });
          if (wallTool === 'wall') {
            setWallAnchorNorm(ptNorm);
          } else {
            setWallAnchorNorm(null);
          }
        } else {
          setWallAnchorNorm(null);
        }
      }
      return;
    }

    if (tool === 'move' && selectedDrawingId) {
      setSelectedDrawingId(null);
    }
    if (selectedMapTokenId) {
      setSelectedMapTokenId(null);
    }

    if (tool === 'fog' && isDmModeActive) {
      const norm = worldToFogNorm(rawWorld);
      if (fogShapeTool === 'rect') {
        fogRectOriginRef.current = norm;
        setFogDraftShape({
          id: createUniqueId('fog'),
          kind: 'rect',
          mode: fogMode,
          x: roundNorm(norm.x),
          y: roundNorm(norm.y),
          w: 0,
          h: 0
        });
      } else {
        setFogDraftShape({
          id: createUniqueId('fog'),
          kind: 'brush',
          mode: fogMode,
          r: roundNorm(fogBrushRadius),
          points: [{ x: roundNorm(norm.x), y: roundNorm(norm.y) }]
        });
      }
      return;
    }

    if (tool === 'wisp') {
      triggerWispPing(worldPos.x, worldPos.y);
      return;
    }

    if (tool === 'ruler') {
      const snappedStart = snapToGridCellCenter(rawWorld);
      setRulerStart(snappedStart);
      setRulerEnd(snappedStart);
      lastLiveSyncRef.current = getNowTimestamp();
      syncLiveRuler({
        ownerId: actorUid || 'anon',
        ownerName: profile.displayName,
        mapId: viewedMapId || '',
        start: snappedStart,
        end: snappedStart
      });
      return;
    }

    if (['freehand', 'circle', 'cone', 'line', 'square'].includes(tool)) {
      const isAoeCircleOrCone = tool === 'circle' || tool === 'cone';
      const useGridSnapStart = tool === 'square' || (isAoeCircleOrCone && aoeDrawStyle === 'grid');
      const startPos = useGridSnapStart ? snapToGridCorner(rawWorld) : worldPos;
      const draft = {
        id: createUniqueId('draw'),
        ownerId: actorUid || 'anon',
        ownerName: profile.displayName,
        mapId: viewedMapId || '',
        type: tool,
        color: drawColor,
        ...(isAoeCircleOrCone ? { aoeStyle: aoeDrawStyle } : {}),
        start: startPos,
        end: startPos,
        points: [startPos]
      };
      setActiveDrawing(draft);
      lastLiveSyncRef.current = getNowTimestamp();
      syncLiveDrawing(draft);
      return;
    }

    setIsPanning(true);
    setPanStart({ x: clientX - pan.x, y: clientY - pan.y });
  };

  const handlePointerDownToken = (e, token) => {
    if (e.touches && e.touches.length >= 2) return;
    if ((tool === 'fog' || (wallsPanelOpen && wallTool !== 'pan')) && isDmModeActive) {
      handlePointerDownCanvas(e);
      return;
    }
    e.stopPropagation();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const curPos = localTokenPos[token.id] || { x: token.x || 0, y: token.y || 0 };
    const gsCur = activeGridSize;
    const tokenPx = gsCur * (token.size || 1);
    const tokenCenter = {
      x: Math.round(curPos.x + tokenPx / 2),
      y: Math.round(curPos.y + tokenPx / 2)
    };

    if (tool === 'wisp') {
      const rawWorld = screenToWorld(clientX, clientY);
      triggerWispPing(rawWorld.x, rawWorld.y);
      return;
    }

    if (tool === 'ruler') {
      setRulerStart(tokenCenter);
      setRulerEnd(tokenCenter);
      lastLiveSyncRef.current = getNowTimestamp();
      syncLiveRuler({
        ownerId: actorUid || 'anon',
        ownerName: profile.displayName,
        mapId: viewedMapId || '',
        start: tokenCenter,
        end: tokenCenter
      });
      return;
    }

    if (['freehand', 'circle', 'cone', 'line', 'square'].includes(tool)) {
      const rawWorld = screenToWorld(clientX, clientY);
      const isAoeCircleOrCone = tool === 'circle' || tool === 'cone';
      const useGridSnapStart = tool === 'square' || (isAoeCircleOrCone && aoeDrawStyle === 'grid');
      const startPos = useGridSnapStart
        ? snapToGridCorner(rawWorld)
        : { x: Math.round(rawWorld.x), y: Math.round(rawWorld.y) };
      const draft = {
        id: createUniqueId('draw'),
        ownerId: actorUid || 'anon',
        ownerName: profile.displayName,
        mapId: viewedMapId || '',
        type: tool,
        color: drawColor,
        ...(isAoeCircleOrCone ? { aoeStyle: aoeDrawStyle } : {}),
        start: startPos,
        end: startPos,
        points: [startPos]
      };
      setActiveDrawing(draft);
      lastLiveSyncRef.current = getNowTimestamp();
      syncLiveDrawing(draft);
      return;
    }

    if (tool !== 'move') return;
    if (!isRoomDM && !isOwnedByActor(token.ownerId)) {
      showToast(t('vtt.moveOwnOnly', 'Вы можете перемещать только своего персонажа.'));
      return;
    }
    const worldPos = screenToWorld(clientX, clientY);

    tokenClickCandidateRef.current = {
      id: token.id,
      type: token.type,
      startX: clientX,
      startY: clientY,
      moved: false
    };
    setDraggingTokenId(token.id);
    setDragOriginPos({ x: curPos.x, y: curPos.y });
    setDragOffset({ x: worldPos.x - curPos.x, y: worldPos.y - curPos.y });
  };

  const handlePointerDownDrawing = (e, drawing, mode = 'move') => {
    e.stopPropagation();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    if (tool === 'wisp') {
      const rawWorld = screenToWorld(clientX, clientY);
      triggerWispPing(rawWorld.x, rawWorld.y);
      return;
    }
    if (tool !== 'move') return;
    if (!isRoomDM && !isOwnedByActor(drawing.ownerId)) {
      showToast(t('vtt.editOwnDrawingsOnly', 'Вы можете изменять только свои рисунки.'));
      return;
    }
    const worldPos = {
      x: Math.round(screenToWorld(clientX, clientY).x),
      y: Math.round(screenToWorld(clientX, clientY).y)
    };

    setSelectedDrawingId(drawing.id);
    setEditingDrawingAction({
      id: drawing.id,
      mode,
      pointerStart: worldPos,
      original: JSON.parse(JSON.stringify(drawing))
    });
    setLocalDrawingOverride(JSON.parse(JSON.stringify(drawing)));
  };

  const handlePointerMove = (e) => {
    if (e.touches && e.touches.length >= 2) return;
    if (pinchRef.current) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const rawWorld = screenToWorld(clientX, clientY);
    const worldPos = { x: Math.round(rawWorld.x), y: Math.round(rawWorld.y) };

    if (isDmModeActive && wallsPanelOpen && wallTool !== 'pan') {
      const overUi = Boolean(e.target?.closest?.('[data-vtt-ui]'));
      if (overUi) {
        if (wallCursorNorm) setWallCursorNorm(null);
        if (hoveredWallId) setHoveredWallId(null);
      } else if (wallTool === 'erase' || wallTool === 'toggle_door') {
        if (wallCursorNorm) setWallCursorNorm(null);
        const hit = findNearestWall(
          activeFogState.walls,
          rawWorld.x,
          rawWorld.y,
          fogMapDims.width,
          fogMapDims.height,
          (wallTool === 'toggle_door' ? 18 : 14) / Math.max(0.35, zoom),
          wallTool === 'toggle_door' ? 'door' : null
        );
        const nextId = hit ? hit.id : null;
        if (nextId !== hoveredWallId) setHoveredWallId(nextId);
      } else {
        if (hoveredWallId) setHoveredWallId(null);
        if (!e.touches) {
          setWallCursorNorm(snapWallWorldToNorm(rawWorld));
        }
      }
      return;
    }

    if (tool === 'fog' && isDmModeActive) {
      const overUi = Boolean(e.target?.closest?.('[data-vtt-ui]'));
      if (overUi && !fogDraftShape) {
        if (fogCursorNorm) setFogCursorNorm(null);
      } else {
        const norm = worldToFogNorm(rawWorld);
        if (fogShapeTool === 'brush' && !e.touches) {
          setFogCursorNorm(norm);
        } else if (fogCursorNorm) {
          setFogCursorNorm(null);
        }
        if (fogDraftShape) {
          if (fogDraftShape.kind === 'rect' && fogRectOriginRef.current) {
            const origin = fogRectOriginRef.current;
            const x = Math.min(origin.x, norm.x);
            const y = Math.min(origin.y, norm.y);
            const w = Math.abs(norm.x - origin.x);
            const h = Math.abs(norm.y - origin.y);
            setFogDraftShape({
              ...fogDraftShape,
              x: roundNorm(x),
              y: roundNorm(y),
              w: roundNorm(w),
              h: roundNorm(h)
            });
          } else if (fogDraftShape.kind === 'brush') {
            setFogDraftShape((prev) => {
              if (!prev || prev.kind !== 'brush') return prev;
              const lastPt = prev.points[prev.points.length - 1];
              const lastX = lastPt ? (Array.isArray(lastPt) ? Number(lastPt[0]) : Number(lastPt.x)) : 0;
              const lastY = lastPt ? (Array.isArray(lastPt) ? Number(lastPt[1]) : Number(lastPt.y)) : 0;
              const dist = lastPt ? Math.hypot(norm.x - lastX, norm.y - lastY) : 1;
              if (dist < Math.max(0.008, fogBrushRadius * 0.25)) return prev;
              return {
                ...prev,
                points: [...prev.points, { x: roundNorm(norm.x), y: roundNorm(norm.y) }]
              };
            });
          }
          return;
        }
      }
    }

    if (tool === 'wisp' && !e.touches && viewportRef.current) {
      const overUi = Boolean(e.target?.closest?.('[data-vtt-ui]'));
      if (overUi) {
        if (wispCursorPos) setWispCursorPos(null);
      } else {
        const rect = viewportRef.current.getBoundingClientRect();
        setWispCursorPos({
          x: Math.round(clientX - rect.left),
          y: Math.round(clientY - rect.top)
        });
      }
    }

    if (editingDrawingAction) {
      const { mode, pointerStart, original } = editingDrawingAction;
      const rawDx = worldPos.x - pointerStart.x;
      const rawDy = worldPos.y - pointerStart.y;
      const isGridShape =
        original.type === 'square' ||
        ((original.type === 'circle' || original.type === 'cone') &&
          (original.aoeStyle || 'grid') === 'grid');
      const gsCur = activeGridSize;
      const dx = isGridShape && mode === 'move' ? Math.round(rawDx / gsCur) * gsCur : rawDx;
      const dy = isGridShape && mode === 'move' ? Math.round(rawDy / gsCur) * gsCur : rawDy;
      let updated = { ...original };

      if (mode === 'move') {
        updated.start = { x: original.start.x + dx, y: original.start.y + dy };
        updated.end = { x: (original.end?.x ?? original.start.x) + dx, y: (original.end?.y ?? original.start.y) + dy };
        if (Array.isArray(original.points)) {
          updated.points = original.points.map((pt) => ({ x: pt.x + dx, y: pt.y + dy }));
        }
      } else if (mode === 'resize') {
        if (original.type === 'freehand' && Array.isArray(original.points) && original.points.length > 0) {
          const origEnd = original.end || original.points[original.points.length - 1];
          const origDist = Math.max(10, Math.hypot(origEnd.x - original.start.x, origEnd.y - original.start.y));
          const newDist = Math.max(10, Math.hypot(worldPos.x - original.start.x, worldPos.y - original.start.y));
          const scale = newDist / origDist;
          updated.points = original.points.map((pt) => ({
            x: Math.round(original.start.x + (pt.x - original.start.x) * scale),
            y: Math.round(original.start.y + (pt.y - original.start.y) * scale)
          }));
          updated.end = updated.points[updated.points.length - 1];
        } else if (isGridShape) {
          updated.end = snapEndByGridStep(original.start, rawWorld, original.type);
        } else {
          updated.end = { x: worldPos.x, y: worldPos.y };
        }
      }

      setLocalDrawingOverride(updated);
      return;
    }

    if (tool === 'ruler' && rulerStart) {
      const snappedEnd = snapEndByGridStep(rulerStart, rawWorld, 'ruler');
      setRulerEnd(snappedEnd);
      const now = getNowTimestamp();
      if (now - lastLiveSyncRef.current >= 65) {
        lastLiveSyncRef.current = now;
        syncLiveRuler({
          ownerId: actorUid || 'anon',
          ownerName: profile.displayName,
          mapId: viewedMapId || '',
          start: rulerStart,
          end: snappedEnd
        });
      }
      return;
    }

    if (activeDrawing) {
      let nextDraft = null;
      if (activeDrawing.type === 'freehand') {
        const lastPt = activeDrawing.points[activeDrawing.points.length - 1];
        if (!lastPt || Math.hypot(worldPos.x - lastPt.x, worldPos.y - lastPt.y) >= 6) {
          nextDraft = {
            ...activeDrawing,
            end: worldPos,
            points: [...activeDrawing.points, worldPos]
          };
          setActiveDrawing(nextDraft);
        }
      } else {
        const isGridDraft =
          activeDrawing.type === 'square' ||
          ((activeDrawing.type === 'circle' || activeDrawing.type === 'cone') &&
            (activeDrawing.aoeStyle || 'grid') === 'grid');
        const nextEnd = isGridDraft
          ? snapEndByGridStep(activeDrawing.start, rawWorld, activeDrawing.type)
          : worldPos;
        nextDraft = {
          ...activeDrawing,
          end: nextEnd
        };
        setActiveDrawing(nextDraft);
      }

      if (nextDraft) {
        const now = getNowTimestamp();
        if (now - lastLiveSyncRef.current >= 75) {
          lastLiveSyncRef.current = now;
          const compactDraft =
            nextDraft.type === 'freehand' && nextDraft.points.length > 80
              ? {
                  ...nextDraft,
                  points: nextDraft.points.filter((_, i) => i % 2 === 0 || i === nextDraft.points.length - 1)
                }
              : nextDraft;
          syncLiveDrawing(compactDraft);
        }
      }
      return;
    }

    if (draggingTokenId) {
      if (
        tokenClickCandidateRef.current &&
        tokenClickCandidateRef.current.id === draggingTokenId &&
        !tokenClickCandidateRef.current.moved
      ) {
        const dist = Math.hypot(
          clientX - tokenClickCandidateRef.current.startX,
          clientY - tokenClickCandidateRef.current.startY
        );
        if (dist > 8) {
          tokenClickCandidateRef.current.moved = true;
          if (selectedMapTokenId) setSelectedMapTokenId(null);
        }
      }

      const rawNx = rawWorld.x - dragOffset.x;
      const rawNy = rawWorld.y - dragOffset.y;
      const draggedToken = mapScopedTokens.find((item) => item.id === draggingTokenId);
      const shouldClampSpeed = draggedToken?.type !== 'player';
      const speedFt = shouldClampSpeed ? getTokenSpeedFt(draggedToken) : null;
      const clampedPos =
        shouldClampSpeed && dragOriginPos && speedFt !== null
          ? clampPosToSpeed(dragOriginPos, { x: rawNx, y: rawNy }, speedFt)
          : { x: rawNx, y: rawNy };

      setLocalTokenPos((prev) => ({ ...prev, [draggingTokenId]: clampedPos }));
      return;
    }

    if (isPanning) {
      setPan({ x: clientX - panStart.x, y: clientY - panStart.y });
    }
  };

  const getTokenSpeedFt = (token) => {
    if (!token) return null;
    if (token.type === 'summon' && token.summonKind === 'spiritual_weapon') return 20;
    if (token.type === 'summon' && token.summonKind === 'custom') return Number(token.speed) || 30;
    if (token.type === 'player' && isOwnedByActor(token.ownerId) && activeChar?.speed) {
      const parsed = parseInt(String(activeChar.speed), 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 30;
    }
    if (token.type === 'enemy' && token.statblock?.speed) {
      const parsed = parseInt(String(token.statblock.speed), 10);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    if (token.speed !== undefined && token.speed !== null && token.speed !== '') {
      const parsed = parseInt(String(token.speed), 10);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    return null;
  };

  const getMoveDistanceMetrics = (fromPos, toPos) => {
    if (!fromPos || !toPos) return { cells: 0, feet: 0 };
    const gsCur = activeGridSize;
    const dCol = Math.round(Math.abs(toPos.x - fromPos.x) / gsCur);
    const dRow = Math.round(Math.abs(toPos.y - fromPos.y) / gsCur);
    const cells = Math.max(dCol, dRow);
    return { cells, feet: cells * 5 };
  };

  const clampPosToSpeed = (originPos, targetPos, speedFt) => {
    if (!originPos || !targetPos || speedFt === null || speedFt <= 0) return targetPos;
    const maxCells = Math.floor(speedFt / 5);
    const gsCur = activeGridSize;
    const maxPx = maxCells * gsCur;
    const dx = targetPos.x - originPos.x;
    const dy = targetPos.y - originPos.y;
    const clampedDx = Math.max(-maxPx, Math.min(maxPx, dx));
    const clampedDy = Math.max(-maxPx, Math.min(maxPx, dy));
    return { x: originPos.x + clampedDx, y: originPos.y + clampedDy };
  };

  const getSnappedTokenPos = (x, y) => {
    if (snapToGrid && activeGridEnabled) {
      const gsCur = activeGridSize;
      const ox = activeGridOffsetX;
      const oy = activeGridOffsetY;
      return {
        x: Math.round((x - ox) / gsCur) * gsCur + ox,
        y: Math.round((y - oy) / gsCur) * gsCur + oy
      };
    }
    return { x: Math.round(x), y: Math.round(y) };
  };

  const handlePointerUp = async () => {
    if (editingDrawingAction) {
      const finishedEdit = localDrawingOverride;
      setEditingDrawingAction(null);
      setLocalDrawingOverride(null);
      if (finishedEdit) {
        const current = roomData?.drawings || [];
        const nextList = current.map((item) => (item.id === finishedEdit.id ? finishedEdit : item));
        await saveDrawingsToRoom(nextList);
      }
      return;
    }
    if (draggingTokenId) {
      const finalPos = localTokenPos[draggingTokenId];
      const originForDrop = dragOriginPos;
      const id = draggingTokenId;
      const draggedToken = mapScopedTokens.find((item) => item.id === id);
      const shouldClampSpeed = draggedToken?.type !== 'player';
      const speedFt = shouldClampSpeed ? getTokenSpeedFt(draggedToken) : null;
      const clickInfo =
        tokenClickCandidateRef.current && tokenClickCandidateRef.current.id === id
          ? tokenClickCandidateRef.current
          : null;
      tokenClickCandidateRef.current = null;
      setDraggingTokenId(null);
      setDragOriginPos(null);

      if (clickInfo && !clickInfo.moved) {
        setLocalTokenPos((prev) => {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        });
        if (
          (isRoomDM && clickInfo.type === 'enemy') ||
          (clickInfo.type === 'summon' && (isRoomDM || isOwnedByActor(tokens.find((t) => t.id === id)?.ownerId)))
        ) {
          setSelectedMapTokenId((prev) => (prev === id ? null : id));
        } else if (selectedMapTokenId) {
          setSelectedMapTokenId(null);
        }
      } else if (finalPos) {
        const clampedRaw =
          shouldClampSpeed && originForDrop && speedFt !== null
            ? clampPosToSpeed(originForDrop, finalPos, speedFt)
            : finalPos;
        let snapped = getSnappedTokenPos(clampedRaw.x, clampedRaw.y);
        if (shouldClampSpeed && originForDrop && speedFt !== null) {
          const check = getMoveDistanceMetrics(originForDrop, snapped);
          if (check.feet > speedFt) {
            const clampedSnapped = clampPosToSpeed(originForDrop, snapped, speedFt);
            snapped = { x: Math.round(clampedSnapped.x), y: Math.round(clampedSnapped.y) };
          }
        }
        setLocalTokenPos((prev) => ({ ...prev, [id]: snapped }));
        await updateToken(id, { x: Math.round(snapped.x), y: Math.round(snapped.y) });
        setLocalTokenPos((prev) => {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        });
      }
    }
    if (fogDraftShape && isDmModeActive) {
      const finishedFog = fogDraftShape;
      fogRectOriginRef.current = null;
      setFogDraftShape(null);
      const validRect =
        finishedFog.kind === 'rect' && (finishedFog.w >= 0.005 || finishedFog.h >= 0.005);
      const validBrush =
        finishedFog.kind === 'brush' &&
        Array.isArray(finishedFog.points) &&
        finishedFog.points.length > 0;
      if (validRect || validBrush) {
        let compactShape = finishedFog;
        if (finishedFog.kind === 'brush' && finishedFog.points.length > 90) {
          compactShape = {
            ...finishedFog,
            points: finishedFog.points.filter(
              (_, i) => i % 2 === 0 || i === finishedFog.points.length - 1
            )
          };
        }
        const nextShapes = [...activeFogState.shapes, compactShape].slice(-FOG_MAX_SHAPES);
        await saveFogState({
          ...activeFogState,
          enabled: true,
          shapes: nextShapes
        });
      }
      return;
    }
    if (activeDrawing) {
      const finished = activeDrawing;
      setActiveDrawing(null);
      await syncLiveDrawing(null);
      const dist = Math.hypot(
        (finished.end?.x || 0) - (finished.start?.x || 0),
        (finished.end?.y || 0) - (finished.start?.y || 0)
      );
      if (finished.type === 'freehand' ? finished.points.length > 1 : dist > 6) {
        const current = roomData?.drawings || [];
        await saveDrawingsToRoom([...current.slice(-39), finished]);
        setSelectedDrawingId(finished.id);
      }
    }
    setIsPanning(false);
    if (tool === 'ruler') {
      setRulerStart(null);
      setRulerEnd(null);
      await syncLiveRuler(null);
    }
  };

  const buildGridCellsOutlinePath = (cells, gsPx, offX, offY) => {
    const cellSet = new Set(cells.map((c) => `${c.col},${c.row}`));
    const segments = [];
    for (const { col, row } of cells) {
      const x1 = offX + col * gsPx;
      const y1 = offY + row * gsPx;
      const x2 = x1 + gsPx;
      const y2 = y1 + gsPx;
      if (!cellSet.has(`${col},${row - 1}`)) segments.push(`M${x1} ${y1}H${x2}`);
      if (!cellSet.has(`${col + 1},${row}`)) segments.push(`M${x2} ${y1}V${y2}`);
      if (!cellSet.has(`${col},${row + 1}`)) segments.push(`M${x1} ${y2}H${x2}`);
      if (!cellSet.has(`${col - 1},${row}`)) segments.push(`M${x1} ${y1}V${y2}`);
    }
    return segments.join(' ');
  };

  const renderDrawingShape = (rawD, isPreview = false) => {
    const d = !isPreview && localDrawingOverride?.id === rawD.id ? localDrawingOverride : rawD;
    if (!d || !d.start) return null;
    const gs = activeGridSize;
    const gOffX = activeGridOffsetX;
    const gOffY = activeGridOffsetY;
    const sx = d.start.x;
    const sy = d.start.y;
    const ex = d.end?.x ?? sx;
    const ey = d.end?.y ?? sy;
    const dx = ex - sx;
    const dy = ey - sy;
    const distPx = Math.hypot(dx, dy);
    const distFeet = Math.round((distPx / gs) * 5);
    const color = d.color || '#f97316';
    const canEdit = !isPreview && tool === 'move' && (isRoomDM || isOwnedByActor(d.ownerId));
    const isSelected = !isPreview && selectedDrawingId === d.id && canEdit;

    const isActivelyResizing =
      !isPreview &&
      editingDrawingAction?.id === d.id &&
      editingDrawingAction?.mode === 'resize';
    const showSizeLabel = isPreview || isActivelyResizing;

    let handleX = ex;
    let handleY = ey;
    if (d.type === 'freehand' && Array.isArray(d.points) && d.points.length > 0) {
      const lastPt = d.points[d.points.length - 1];
      handleX = lastPt.x;
      handleY = lastPt.y;
    }

    const renderEditControls = () => {
      if (!isSelected) return null;
      return (
        <g>
          <line
            x1={sx}
            y1={sy}
            x2={handleX}
            y2={handleY}
            stroke="#fbbf24"
            strokeWidth="1.5"
            strokeDasharray="5 4"
            strokeOpacity="0.65"
          />
          <g
            transform={`translate(${sx}, ${sy})`}
            onMouseDown={(e) => handlePointerDownDrawing(e, d, 'move')}
            onTouchStart={(e) => handlePointerDownDrawing(e, d, 'move')}
            className="cursor-move group/handle"
          >
            <circle r="15" fill="#f59e0b" fillOpacity="0.14" />
            <circle
              r="11"
              fill="#020617"
              fillOpacity="0.92"
              stroke="#fbbf24"
              strokeWidth="1.8"
            />
            <circle
              r="8.5"
              fill="none"
              stroke="#fde68a"
              strokeOpacity="0.28"
              strokeWidth="0.75"
            />
            <path
              d="M0 -5.2 L0 5.2 M-5.2 0 L5.2 0 M-1.8 -3.4 L0 -5.2 L1.8 -3.4 M-1.8 3.4 L0 5.2 L1.8 3.4 M-3.4 -1.8 L-5.2 0 L-3.4 1.8 M3.4 -1.8 L5.2 0 L3.4 1.8"
              fill="none"
              stroke="#fcd34d"
              strokeWidth="1.45"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <g
            transform={`translate(${handleX}, ${handleY})`}
            onMouseDown={(e) => handlePointerDownDrawing(e, d, 'resize')}
            onTouchStart={(e) => handlePointerDownDrawing(e, d, 'resize')}
            className="cursor-nwse-resize group/handle"
          >
            <circle r="15" fill="#38bdf8" fillOpacity="0.14" />
            <circle
              r="11"
              fill="#020617"
              fillOpacity="0.92"
              stroke="#38bdf8"
              strokeWidth="1.8"
            />
            <circle
              r="8.5"
              fill="none"
              stroke="#bae6fd"
              strokeOpacity="0.28"
              strokeWidth="0.75"
            />
            <path
              d="M-3.8 -3.8 L3.8 3.8 M-3.8 -0.6 L-3.8 -3.8 L-0.6 -3.8 M0.6 3.8 L3.8 3.8 L3.8 0.6"
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <g
            transform={`translate(${sx + 23}, ${sy - 23})`}
            onMouseDown={(e) => {
              e.stopPropagation();
              handleDeleteSingleDrawing(d.id);
            }}
            onTouchStart={(e) => {
              e.stopPropagation();
              handleDeleteSingleDrawing(d.id);
            }}
            className="cursor-pointer"
          >
            <circle r="13" fill="#f43f5e" fillOpacity="0.12" />
            <circle
              r="9.5"
              fill="#1f0710"
              fillOpacity="0.94"
              stroke="#fb7185"
              strokeWidth="1.6"
            />
            <path
              d="M-3 -3 L3 3 M3 -3 L-3 3"
              fill="none"
              stroke="#ffe4e6"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </g>
          {(d.type === 'circle' || d.type === 'cone') && (() => {
            const isGridNow = (d.aoeStyle || 'grid') === 'grid';
            return (
              <g
                transform={`translate(${sx - 23}, ${sy - 23})`}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  handleToggleDrawingAoeStyle(d.id);
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                  handleToggleDrawingAoeStyle(d.id);
                }}
                className="cursor-pointer"
              >
                <title>
                  {isGridNow
                    ? t('vtt.toggleToNormal', 'Переключить на нормальный вид')
                    : t('vtt.toggleToGrid', 'Переключить по квадратам')}
                </title>
                <circle r="13" fill="#f59e0b" fillOpacity="0.14" />
                <circle
                  r="9.5"
                  fill="#020617"
                  fillOpacity="0.94"
                  stroke="#fbbf24"
                  strokeWidth="1.6"
                />
                {isGridNow ? (
                  <path
                    d="M-4.2 -4.2 H4.2 V4.2 H-4.2 Z M0 -4.2 V4.2 M-4.2 0 H4.2"
                    fill="none"
                    stroke="#fcd34d"
                    strokeWidth="1.2"
                  />
                ) : (
                  <circle
                    cx="0"
                    cy="0"
                    r="4.2"
                    fill="none"
                    stroke="#fcd34d"
                    strokeWidth="1.35"
                  />
                )}
              </g>
            );
          })()}
        </g>
      );
    };

    if (d.type === 'freehand') {
      const pts = (d.points || []).map((p) => `${p.x},${p.y}`).join(' ');
      return (
        <g
          key={d.id}
          onMouseDown={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
          onTouchStart={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
          className={canEdit ? 'cursor-move pointer-events-auto' : 'pointer-events-none'}
        >
          <polyline
            points={pts}
            fill="none"
            stroke="transparent"
            strokeWidth="16"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={pts}
            fill="none"
            stroke={color}
            strokeWidth={isSelected ? '5.5' : '4'}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={isPreview ? 0.8 : 0.92}
          />
          {renderEditControls()}
        </g>
      );
    }

    if (d.type === 'circle') {
      const aoeStyle = d.aoeStyle || 'grid';
      if (aoeStyle === 'smooth') {
        const exactFeet = Math.round((distPx / gs) * 5);
        return (
          <g
            key={d.id}
            onMouseDown={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
            onTouchStart={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
            className={canEdit ? 'cursor-move pointer-events-auto' : 'pointer-events-none'}
          >
            <circle
              cx={sx}
              cy={sy}
              r={Math.max(1, distPx)}
              fill={color}
              fillOpacity={isSelected ? 0.3 : 0.2}
              stroke={isSelected ? '#ffffff' : color}
              strokeWidth={isSelected ? '3' : '2.5'}
              strokeDasharray={isPreview ? '6 4' : undefined}
            />
            <circle cx={sx} cy={sy} r="4" fill={color} />
            {showSizeLabel && exactFeet > 0 && (
              <g transform={`translate(${sx}, ${sy - distPx - 12})`} className="pointer-events-none">
                <rect x="-46" y="-11" width="92" height="20" rx="5" fill="#0f172a" stroke={color} />
                <text x="0" y="3" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">
                  R: {exactFeet} {t('vtt.ft', 'фт.')} (Ø{exactFeet * 2})
                </text>
              </g>
            )}
            {renderEditControls()}
          </g>
        );
      }

      const rCells = Math.max(0, Math.round(distPx / gs));
      const steppedFeet = rCells * 5;
      const originCol = Math.round((sx - gOffX) / gs);
      const originRow = Math.round((sy - gOffY) / gs);
      const snappedSx = gOffX + originCol * gs;
      const snappedSy = gOffY + originRow * gs;
      const circleCells = [];
      for (let dr = -rCells; dr < rCells; dr++) {
        for (let dc = -rCells; dc < rCells; dc++) {
          if (Math.hypot(dc + 0.5, dr + 0.5) <= rCells) {
            circleCells.push({ col: originCol + dc, row: originRow + dr });
          }
        }
      }
      const outlinePath = buildGridCellsOutlinePath(circleCells, gs, gOffX, gOffY);

      return (
        <g
          key={d.id}
          onMouseDown={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
          onTouchStart={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
          className={canEdit ? 'cursor-move pointer-events-auto' : 'pointer-events-none'}
        >
          {circleCells.map((c) => (
            <rect
              key={`${c.col}_${c.row}`}
              x={gOffX + c.col * gs}
              y={gOffY + c.row * gs}
              width={gs}
              height={gs}
              fill={color}
              fillOpacity={isSelected ? 0.3 : 0.22}
              stroke={color}
              strokeOpacity="0.38"
              strokeWidth="1"
            />
          ))}
          {outlinePath && (
            <path
              d={outlinePath}
              fill="none"
              stroke={isSelected ? '#ffffff' : color}
              strokeWidth={isSelected ? '3' : '2.5'}
              strokeDasharray={isPreview ? '6 4' : undefined}
              strokeLinejoin="miter"
            />
          )}
          <circle cx={snappedSx} cy={snappedSy} r="4" fill={color} />
          {showSizeLabel && steppedFeet > 0 && (
            <g transform={`translate(${snappedSx}, ${snappedSy - rCells * gs - 12})`} className="pointer-events-none">
              <rect x="-46" y="-11" width="92" height="20" rx="5" fill="#0f172a" stroke={color} />
              <text x="0" y="3" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">
                R: {steppedFeet} {t('vtt.ft', 'фт.')} (Ø{steppedFeet * 2})
              </text>
            </g>
          )}
          {renderEditControls()}
        </g>
      );
    }

    if (d.type === 'cone') {
      const angle = Math.atan2(dy, dx);
      const aoeStyle = d.aoeStyle || 'grid';
      if (aoeStyle === 'smooth') {
        const exactFeet = Math.round((distPx / gs) * 5);
        const halfAngle = Math.atan(0.5);
        const a1 = angle - halfAngle;
        const a2 = angle + halfAngle;
        const r = Math.max(1, distPx);
        const x1 = sx + Math.cos(a1) * r;
        const y1 = sy + Math.sin(a1) * r;
        const x2 = sx + Math.cos(a2) * r;
        const y2 = sy + Math.sin(a2) * r;
        const wedgePath = `M ${sx} ${sy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`;

        return (
          <g
            key={d.id}
            onMouseDown={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
            onTouchStart={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
            className={canEdit ? 'cursor-move pointer-events-auto' : 'pointer-events-none'}
          >
            <path
              d={wedgePath}
              fill={color}
              fillOpacity={isSelected ? 0.32 : 0.22}
              stroke={isSelected ? '#ffffff' : color}
              strokeWidth={isSelected ? '3' : '2.5'}
              strokeDasharray={isPreview ? '6 4' : undefined}
              strokeLinejoin="round"
            />
            <line
              x1={sx}
              y1={sy}
              x2={ex}
              y2={ey}
              stroke={color}
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <circle cx={sx} cy={sy} r="4" fill={color} />
            {showSizeLabel && exactFeet > 0 && (
              <g transform={`translate(${ex}, ${ey - 14})`} className="pointer-events-none">
                <rect x="-38" y="-11" width="76" height="20" rx="5" fill="#0f172a" stroke={color} />
                <text x="0" y="3" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">
                  {t('vtt.coneLabel', 'Конус {ft} фт.').replace('{ft}', exactFeet)}
                </text>
              </g>
            )}
            {renderEditControls()}
          </g>
        );
      }

      const rCells = Math.max(0, Math.round(distPx / gs));
      const steppedFeet = rCells * 5;
      const ux = Math.cos(angle);
      const uy = Math.sin(angle);
      const coneCells = [];
      if (rCells > 0) {
        const minCol = Math.floor((sx - rCells * gs - gOffX) / gs) - 1;
        const maxCol = Math.ceil((sx + rCells * gs - gOffX) / gs) + 1;
        const minRow = Math.floor((sy - rCells * gs - gOffY) / gs) - 1;
        const maxRow = Math.ceil((sy + rCells * gs - gOffY) / gs) + 1;
        for (let row = minRow; row <= maxRow; row++) {
          for (let col = minCol; col <= maxCol; col++) {
            let hits = 0;
            for (let subY = 0; subY < 4; subY++) {
              for (let subX = 0; subX < 4; subX++) {
                const px = (gOffX + (col + (subX + 0.5) / 4) * gs - sx) / gs;
                const py = (gOffY + (row + (subY + 0.5) / 4) * gs - sy) / gs;
                const proj = px * ux + py * uy;
                const perp = Math.abs(-px * uy + py * ux);
                if (proj > 0 && proj <= rCells && perp <= proj * 0.5) {
                  hits++;
                }
              }
            }
            if (hits >= 4) {
              coneCells.push({ col, row });
            }
          }
        }
        if (coneCells.length === 0) {
          coneCells.push({
            col: Math.floor((sx + ux * gs * 0.5 - gOffX) / gs),
            row: Math.floor((sy + uy * gs * 0.5 - gOffY) / gs)
          });
        }
      }
      const outlinePath = buildGridCellsOutlinePath(coneCells, gs, gOffX, gOffY);

      return (
        <g
          key={d.id}
          onMouseDown={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
          onTouchStart={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
          className={canEdit ? 'cursor-move pointer-events-auto' : 'pointer-events-none'}
        >
          {coneCells.map((c) => (
            <rect
              key={`${c.col}_${c.row}`}
              x={gOffX + c.col * gs}
              y={gOffY + c.row * gs}
              width={gs}
              height={gs}
              fill={color}
              fillOpacity={isSelected ? 0.33 : 0.25}
              stroke={color}
              strokeOpacity="0.38"
              strokeWidth="1"
            />
          ))}
          {outlinePath && (
            <path
              d={outlinePath}
              fill="none"
              stroke={isSelected ? '#ffffff' : color}
              strokeWidth={isSelected ? '3' : '2.5'}
              strokeDasharray={isPreview ? '6 4' : undefined}
              strokeLinejoin="miter"
            />
          )}
          <line
            x1={sx}
            y1={sy}
            x2={ex}
            y2={ey}
            stroke={color}
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <circle cx={sx} cy={sy} r="4" fill={color} />
          {showSizeLabel && steppedFeet > 0 && (
            <g transform={`translate(${ex}, ${ey - 14})`} className="pointer-events-none">
              <rect x="-38" y="-11" width="76" height="20" rx="5" fill="#0f172a" stroke={color} />
              <text x="0" y="3" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">
                {t('vtt.coneLabel', 'Конус {ft} фт.').replace('{ft}', steppedFeet)}
              </text>
            </g>
          )}
          {renderEditControls()}
        </g>
      );
    }

    if (d.type === 'line') {
      return (
        <g
          key={d.id}
          onMouseDown={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
          onTouchStart={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
          className={canEdit ? 'cursor-move pointer-events-auto' : 'pointer-events-none'}
        >
          <line
            x1={sx}
            y1={sy}
            x2={ex}
            y2={ey}
            stroke={color}
            strokeWidth={Math.max(12, gs * 0.25)}
            strokeOpacity={isSelected ? 0.45 : 0.35}
            strokeLinecap="round"
          />
          <line
            x1={sx}
            y1={sy}
            x2={ex}
            y2={ey}
            stroke={isSelected ? '#ffffff' : color}
            strokeWidth={isSelected ? '3' : '2.5'}
            strokeDasharray={isPreview ? '6 4' : undefined}
          />
          {showSizeLabel && distFeet > 0 && (
            <g transform={`translate(${(sx + ex) / 2}, ${(sy + ey) / 2 - 14})`} className="pointer-events-none">
              <rect x="-36" y="-11" width="72" height="20" rx="5" fill="#0f172a" stroke={color} />
              <text x="0" y="3" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">
                {t('vtt.lineLabel', 'Луч {ft} фт.').replace('{ft}', distFeet)}
              </text>
            </g>
          )}
          {renderEditControls()}
        </g>
      );
    }

    if (d.type === 'square') {
      const rx = Math.min(sx, ex);
      const ry = Math.min(sy, ey);
      const rw = Math.abs(dx);
      const rh = Math.abs(dy);
      const wCells = Math.round(rw / gs);
      const hCells = Math.round(rh / gs);
      const wFeet = wCells * 5;
      const hFeet = hCells * 5;
      return (
        <g
          key={d.id}
          onMouseDown={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
          onTouchStart={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
          className={canEdit ? 'cursor-move pointer-events-auto' : 'pointer-events-none'}
        >
          <rect
            x={rx}
            y={ry}
            width={rw}
            height={rh}
            fill={color}
            fillOpacity={isSelected ? 0.3 : 0.22}
            stroke={isSelected ? '#ffffff' : color}
            strokeWidth={isSelected ? '3' : '2.5'}
            strokeDasharray={isPreview ? '6 4' : undefined}
          />
          {wCells > 1 &&
            Array.from({ length: wCells - 1 }, (_, i) => (
              <line
                key={`vx_${i}`}
                x1={rx + (i + 1) * gs}
                y1={ry}
                x2={rx + (i + 1) * gs}
                y2={ry + rh}
                stroke={color}
                strokeOpacity="0.35"
                strokeWidth="1"
              />
            ))}
          {hCells > 1 &&
            Array.from({ length: hCells - 1 }, (_, i) => (
              <line
                key={`hz_${i}`}
                x1={rx}
                y1={ry + (i + 1) * gs}
                x2={rx + rw}
                y2={ry + (i + 1) * gs}
                stroke={color}
                strokeOpacity="0.35"
                strokeWidth="1"
              />
            ))}
          {showSizeLabel && (wFeet > 0 || hFeet > 0) && (
            <g transform={`translate(${rx + rw / 2}, ${ry - 12})`} className="pointer-events-none">
              <rect x="-42" y="-11" width="84" height="20" rx="5" fill="#0f172a" stroke={color} />
              <text x="0" y="3" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">
                {wFeet}×{hFeet} {t('vtt.ft', 'фт.')}
              </text>
            </g>
          )}
          {renderEditControls()}
        </g>
      );
    }

    return null;
  };

  const handleZoomByStep = (delta) => {
    setZoom((prevZoom) => {
      const nextZoom = Math.max(0.25, Math.min(3, Number((prevZoom + delta).toFixed(2))));
      if (nextZoom === prevZoom || !viewportRef.current) return nextZoom;

      const rect = viewportRef.current.getBoundingClientRect();
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      setPan((prevPan) => {
        const worldX = (centerX - prevPan.x) / prevZoom;
        const worldY = (centerY - prevPan.y) / prevZoom;
        return {
          x: centerX - worldX * nextZoom,
          y: centerY - worldY * nextZoom
        };
      });
      return nextZoom;
    });
  };

  const isRemoteRulerOnThisMap =
    Boolean(liveRuler) &&
    !isOwnedByActor(liveRuler.ownerId) &&
    (liveRuler.mapId || playersMapId || '') === (viewedMapId || '');
  const activeRulerStart = rulerStart || (isRemoteRulerOnThisMap ? liveRuler?.start : null);
  const activeRulerEnd = rulerEnd || (isRemoteRulerOnThisMap ? liveRuler?.end : null);

  const getRulerDistance = () => {
    if (!activeRulerStart || !activeRulerEnd) return null;
    const gs = activeGridSize;
    const dCol = Math.round(Math.abs(activeRulerEnd.x - activeRulerStart.x) / gs);
    const dRow = Math.round(Math.abs(activeRulerEnd.y - activeRulerStart.y) / gs);
    const cells = Math.max(dCol, dRow);
    const feet = cells * 5;
    return { cells, feet };
  };

  if (!roomCode || !roomData) {
    const sortRooms = (list) =>
      [...list].sort((a, b) => {
        const aLast = profile.activeRoomId === a.code ? 1 : 0;
        const bLast = profile.activeRoomId === b.code ? 1 : 0;
        if (aLast !== bLast) return bLast - aLast;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });

    const myPersistentRooms = allRoomsList.filter(
      (r) =>
        isOwnedByActor(r.hostId) ||
        Boolean(actorUid && r.members?.[actorUid]) ||
        Boolean(user?.uid && r.members?.[user.uid]) ||
        (profile.savedRooms || []).includes(r.code)
    );

    const masterRooms = sortRooms(myPersistentRooms.filter((r) => isOwnedByActor(r.hostId)));
    const playerRooms = sortRooms(myPersistentRooms.filter((r) => !isOwnedByActor(r.hostId)));

    const renderRoomCard = (r) => {
      const isOwner = isOwnedByActor(r.hostId);
      const isLast = profile.activeRoomId === r.code;
      const isEditing = editingRoomCode === r.code;
      const isCopied = copiedRoomCode === r.code;
      const membersCount = Object.entries(r.members || {}).filter(
        ([uid, m]) => (m?.uid || uid) !== r.hostId
      ).length;
      const scenesList = Array.isArray(r.maps) ? r.maps : [];
      const publishedSceneObj = r.activeMapId
        ? scenesList.find((m) => m.id === r.activeMapId) || null
        : null;
      const dmSceneObj = isOwner
        ? scenesList.find((m) => m.id === r.dmMapId) ||
          scenesList.find((m) => Boolean(m?.image || m?.mapImage)) ||
          scenesList[0] ||
          null
        : null;
      const activeSceneObj = publishedSceneObj || dmSceneObj;
      const previewImg =
        publishedSceneObj?.image ||
        publishedSceneObj?.mapImage ||
        r.mapImage ||
        dmSceneObj?.image ||
        dmSceneObj?.mapImage ||
        '';
      const sceneName = activeSceneObj?.title || activeSceneObj?.name || '';
      const displayName =
        localRoomNames[r.code] ||
        r.name ||
        (isOwner
          ? t('battle.defaultDmTableName', 'Стол Мастера')
          : t('battle.defaultPlayerTableName', 'Игровой стол'));

      return (
        <div
          key={r.code}
          role="button"
          tabIndex={0}
          onClick={() => {
            if (isEditing) return;
            joinRoomByCode(r.code);
          }}
          onKeyDown={(e) => {
            if (isEditing) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              joinRoomByCode(r.code);
            }
          }}
          className={`ud-ornate group relative overflow-hidden rounded-2xl p-4 sm:p-5 text-left transition-all cursor-pointer border ${
            isLast
              ? 'border-amber-400/60 hover:border-amber-300 shadow-[0_0_24px_rgba(212,162,74,0.16)]'
              : 'border-amber-500/30 hover:border-amber-400/70'
          }`}
        >
          {previewImg && (
            <>
              <img
                src={previewImg}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-30 group-hover:opacity-45 group-hover:scale-105 transition-all duration-500 pointer-events-none select-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#0e0b0f]/95 via-[#0e0b0f]/82 to-[#0e0b0f]/45 pointer-events-none"
              />
            </>
          )}

          <div className="relative z-10 flex flex-col justify-between gap-4 min-h-[112px]">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 flex flex-wrap items-center gap-2">
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleRenameRoom(r.code, editingRoomName);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1.5 w-full"
                    >
                      <input
                        type="text"
                        autoFocus
                        maxLength={60}
                        value={editingRoomName}
                        onChange={(e) => setEditingRoomName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.stopPropagation();
                            setEditingRoomCode('');
                            setEditingRoomName('');
                          }
                        }}
                        className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-slate-950/95 border border-amber-400/60 text-sm font-bold text-amber-100 focus:outline-none focus:border-amber-300"
                      />
                      <button
                        type="submit"
                        className="p-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30 cursor-pointer shrink-0"
                        title={t('common.save', 'Сохранить')}
                        aria-label={t('common.save', 'Сохранить')}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingRoomCode('');
                          setEditingRoomName('');
                        }}
                        className="p-1.5 rounded-lg bg-slate-950/90 border border-slate-700 text-slate-300 hover:text-amber-200 cursor-pointer shrink-0"
                        title={t('common.cancel', 'Отмена')}
                        aria-label={t('common.cancel', 'Отмена')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <>
                      <h4 className="font-bold text-base sm:text-lg text-amber-100 drop-shadow truncate max-w-full">
                        {displayName}
                      </h4>
                      {isLast && (
                        <span className="px-2 py-0.5 rounded border border-amber-400/50 bg-amber-500/15 text-[10px] font-bold uppercase tracking-wider text-amber-200 shrink-0">
                          {t('battle.last', 'Последний')}
                        </span>
                      )}
                    </>
                  )}
                </div>

                {!isEditing && (
                  <div className="flex items-center gap-1 shrink-0">
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingRoomCode(r.code);
                            setEditingRoomName(displayName);
                          }}
                          className="p-1.5 rounded-lg bg-slate-950/75 border border-amber-500/25 text-slate-300 hover:text-amber-200 hover:border-amber-400/60 transition-colors cursor-pointer"
                          title={t('battle.renameTable', 'Переименовать стол')}
                          aria-label={t('battle.renameTable', 'Переименовать стол')}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyInviteCode(r.code);
                          }}
                          className="p-1.5 rounded-lg bg-slate-950/75 border border-amber-500/25 text-slate-300 hover:text-amber-200 hover:border-amber-400/60 transition-colors cursor-pointer"
                          title={t('battle.copyInvite', 'Скопировать код приглашения')}
                          aria-label={t('battle.copyInvite', 'Скопировать код приглашения')}
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteRoom({ code: r.code, hostId: r.hostId, name: displayName });
                          }}
                          className="p-1.5 rounded-lg bg-slate-950/75 border border-rose-500/25 text-slate-300 hover:text-rose-200 hover:border-rose-400/60 hover:bg-rose-950/45 transition-colors cursor-pointer"
                          title={t('battle.deleteTable', 'Удалить стол')}
                          aria-label={t('battle.deleteTable', 'Удалить стол')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        isOwner
                          ? 'bg-purple-950/80 text-purple-200 border-purple-400/40'
                          : 'bg-sky-950/80 text-sky-200 border-sky-400/40'
                      }`}
                    >
                      {isOwner
                        ? t('battle.roleYouDm', 'Мастер')
                        : t('battle.roleYouPlayer', 'Игрок')}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300/90">
                <span className="flex items-center gap-1">
                  <Crown className="w-3 h-3 text-amber-400/90 shrink-0" />
                  {r.hostName || t('role.dm', 'Мастер')}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="w-3 h-3 text-sky-400/90 shrink-0" />
                  {t('battle.playersCount', 'Игроков')}: {membersCount}
                </span>
                {scenesList.length > 0 && (
                  <span className="flex items-center gap-1 text-slate-400">
                    {t('battle.scenesCount', 'Сцен')}: {scenesList.length}
                  </span>
                )}
                {r.combatActive && (
                  <span className="flex items-center gap-1 text-rose-300 font-semibold">
                    <Sword className="w-3 h-3 shrink-0" />
                    {t('battle.combatRound', 'Бой • Раунд')} {r.round || 1}
                  </span>
                )}
              </div>
              {sceneName && (
                <p className="text-[11px] text-amber-200/75 truncate">
                  {t('battle.activeScene', 'Активная сцена')}: {sceneName}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end">
              <span className="ud-btn-gold px-4 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 group-hover:brightness-110 transition-all">
                <DoorOpen className="w-3.5 h-3.5" />
                <span>{t('battle.enterTable', 'Войти за стол')}</span>
              </span>
            </div>
          </div>
        </div>
      );
    };

    return (
      <div className="max-w-5xl mx-auto py-2 sm:py-4 space-y-6 font-serif">
        {/* Frameless open title matching Compendium & Chronicle + compact top actions */}
        <section className="ud-compendium-header pt-2 pb-1 space-y-4">
          <div className="flex flex-col items-center text-center gap-1.5">
            <h2 className="ud-compendium-title text-xl sm:text-3xl font-bold text-amber-300 flex items-center justify-center gap-3 w-full">
              <Sword className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 shrink-0" />
              <span>{t('battle.title', 'Боевой стол')}</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-300/85 max-w-2xl px-2 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
              {t('battle.subtitle', 'Выберите стол для продолжения игры, создайте новый или присоединитесь по коду приглашения.')}
            </p>
          </div>

          <div className="ud-compendium-tabs flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 pt-3">
            {canCreateRoom ? (
              <button
                type="button"
                data-variant="gold"
                onClick={() => {
                  setNewTableName('');
                  setCreateTableModalOpen(true);
                }}
                className="ud-compendium-tab cursor-pointer whitespace-nowrap"
                title={t('battle.createTable', 'Создать стол')}
              >
                <span className="ud-compendium-tab-inner px-4 sm:px-5 py-1.5 text-xs font-bold flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('battle.createTable', 'Создать стол')}</span>
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  showToast(t('battle.dmOnlyToast', 'Чтобы создавать столы, переключите роль на «Мастер» в профиле.'))
                }
                className="ud-compendium-tab opacity-65 cursor-pointer whitespace-nowrap"
                title={t('battle.dmOnlyTitle', 'Только для роли «Мастер»')}
              >
                <span className="ud-compendium-tab-inner px-4 py-1.5 text-xs font-bold flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 shrink-0 text-purple-300" />
                  <span>{t('battle.createTable', 'Создать стол')}</span>
                </span>
              </button>
            )}

            {joinCodeOpen ? (
              <form
                onSubmit={async (e) => {
                  await handleJoinRoom(e);
                  setJoinCodeOpen(false);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  autoFocus
                  maxLength={8}
                  placeholder={t('battle.joinCodePlaceholder', 'КОД СТОЛА')}
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setJoinCodeOpen(false);
                  }}
                  className="w-32 sm:w-36 px-3 py-1.5 rounded-lg bg-slate-950/90 border border-amber-400/50 font-mono text-xs uppercase tracking-[0.18em] text-amber-200 text-center placeholder:text-slate-500 focus:outline-none focus:border-amber-300"
                />
                <button
                  type="submit"
                  data-active="true"
                  className="ud-compendium-tab cursor-pointer whitespace-nowrap"
                >
                  <span className="ud-compendium-tab-inner px-4 py-1.5 text-xs font-bold flex items-center gap-1.5">
                    <DoorOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('battle.join', 'Войти')}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setJoinCodeOpen(false)}
                  className="p-1.5 rounded-lg border border-amber-500/25 bg-slate-950/80 text-slate-400 hover:text-amber-200 hover:border-amber-400/50 transition-colors cursor-pointer"
                  aria-label={t('common.close', 'Закрыть')}
                  title={t('common.close', 'Закрыть')}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setJoinCodeOpen(true)}
                className="ud-compendium-tab cursor-pointer whitespace-nowrap"
                title={t('battle.joinByCode', 'Войти по коду')}
              >
                <span className="ud-compendium-tab-inner px-4 sm:px-5 py-1.5 text-xs font-bold flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('battle.joinByCode', 'Войти по коду')}</span>
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Master & Player grouped table lists */}
        {myPersistentRooms.length > 0 ? (
          <div className="space-y-7">
            {masterRooms.length > 0 && (
              <section className="space-y-3.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-purple-200 flex items-center gap-2">
                    <Crown className="w-4 h-4 text-purple-300 shrink-0" />
                    <span>{t('battle.masterTables', 'Мои столы (Мастер)')}</span>
                    <span className="text-[11px] font-mono font-normal text-slate-400">
                      ({masterRooms.length})
                    </span>
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {masterRooms.map(renderRoomCard)}
                </div>
              </section>
            )}

            {playerRooms.length > 0 && (
              <section className="space-y-3.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-sky-200 flex items-center gap-2">
                    <Users className="w-4 h-4 text-sky-300 shrink-0" />
                    <span>{t('battle.playerTables', 'Столы как игрок')}</span>
                    <span className="text-[11px] font-mono font-normal text-slate-400">
                      ({playerRooms.length})
                    </span>
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {playerRooms.map(renderRoomCard)}
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="ud-ornate rounded-2xl p-6 sm:p-8 text-center border border-amber-500/25 space-y-2">
            <Sword className="w-8 h-8 text-amber-400/45 mx-auto" />
            <p className="text-sm font-semibold text-amber-200/90">
              {t('battle.emptyTitle', 'У вас пока нет боевых столов')}
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {canCreateRoom
                ? t('battle.emptyHintDm', 'Нажмите «Создать стол» выше, чтобы задать название, загрузить карту и пригласить игроков.')
                : t('battle.emptyHintPlayer', 'Нажмите «Войти по коду» выше или переключите роль на «Мастер» в профиле.')}
            </p>
          </div>
        )}

        {/* Create Table Modal */}
        {createTableModalOpen &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              className="fixed inset-0 z-[9996] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 font-serif"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) setCreateTableModalOpen(false);
              }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="ud-create-table-title"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleCreateRoom(newTableName);
                }}
                className="ud-ornate ud-modal-polish w-full max-w-md rounded-2xl p-5 sm:p-6 space-y-4 border border-amber-500/45 bg-slate-900 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h3
                      id="ud-create-table-title"
                      className="text-base sm:text-lg font-bold text-amber-200 flex items-center gap-2"
                    >
                      <Sword className="w-4 h-4 text-amber-400" />
                      <span>{t('battle.createTableTitle', 'Новый боевой стол')}</span>
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t('battle.createTableHint', 'Дайте столу название — код приглашения сгенерируется автоматически и останется скрытым на карточке.')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreateTableModalOpen(false)}
                    className="p-1.5 rounded-lg border border-amber-500/20 text-slate-400 hover:text-amber-200 hover:border-amber-400/50 cursor-pointer shrink-0"
                    aria-label={t('common.close', 'Закрыть')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="ud-new-table-name"
                    className="block text-[11px] font-bold uppercase tracking-wider text-amber-300/90"
                  >
                    {t('battle.tableNameLabel', 'Название стола')}
                  </label>
                  <input
                    id="ud-new-table-name"
                    type="text"
                    autoFocus
                    maxLength={60}
                    value={newTableName}
                    onChange={(e) => setNewTableName(e.target.value)}
                    placeholder={t('battle.tableNamePlaceholder', 'Напр. Логово Красного Дракона')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/90 border border-amber-500/35 text-sm text-amber-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateTableModalOpen(false)}
                    className="ud-btn-obsidian px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    {t('common.cancel', 'Отмена')}
                  </button>
                  <button
                    type="submit"
                    className="ud-btn-gold px-5 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('battle.createConfirm', 'Создать')}</span>
                  </button>
                </div>
              </form>
            </div>,
            document.body
          )}

        {/* Confirm Delete Table Modal */}
        {confirmDeleteRoom &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              className="fixed inset-0 z-[9997] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 font-serif"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget && !deletingRoomCode) {
                  setConfirmDeleteRoom(null);
                }
              }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="ud-delete-table-title"
            >
              <div className="ud-ornate ud-modal-polish w-full max-w-md rounded-2xl p-5 sm:p-6 space-y-4 border border-rose-500/45 bg-slate-900 shadow-2xl">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h3
                      id="ud-delete-table-title"
                      className="text-base sm:text-lg font-bold text-rose-200 flex items-center gap-2"
                    >
                      <Trash2 className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>{t('battle.deleteTableTitle', 'Удалить боевой стол?')}</span>
                    </h3>
                    <p className="text-xs text-slate-300/90 leading-relaxed">
                      {t('vtt.deleteRoomConfirm', 'Стол «{name}» будет удалён безвозвратно для всех участников.').replace('{name}', confirmDeleteRoom.name)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(deletingRoomCode)}
                    onClick={() => setConfirmDeleteRoom(null)}
                    className="p-1.5 rounded-lg border border-amber-500/20 text-slate-400 hover:text-amber-200 hover:border-amber-400/50 cursor-pointer shrink-0 disabled:opacity-50"
                    aria-label={t('common.close', 'Закрыть')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="h-px bg-gradient-to-r from-transparent via-rose-500/35 to-transparent" />

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={Boolean(deletingRoomCode)}
                    onClick={() => setConfirmDeleteRoom(null)}
                    className="ud-btn-obsidian px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {t('common.cancel', 'Отмена')}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(deletingRoomCode)}
                    onClick={() => handleDeleteRoomFromMenu(confirmDeleteRoom)}
                    className="px-5 py-2 rounded-xl border border-rose-400/55 bg-rose-950/70 hover:bg-rose-900/80 text-xs font-bold text-rose-100 inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {deletingRoomCode === confirmDeleteRoom.code
                        ? t('common.deleting', 'Удаление…')
                        : t('battle.deleteConfirm', 'Удалить')}
                    </span>
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }

  const gs = activeGridSize;
  const gOffX = activeGridOffsetX;
  const gOffY = activeGridOffsetY;
  const isMapEntering = Boolean(mapTransition);
  const hasMapImage = Boolean(displayedMapImage);
  const gridAreaWidth = hasMapImage
    ? mapImageBounds?.width || 1400
    : 1400;
  const gridAreaHeight = hasMapImage
    ? mapImageBounds?.height || 1000
    : 1000;
  const drawingsList = (roomData.drawings || []).filter(
    (d) => (d.mapId || playersMapId || '') === (viewedMapId || '')
  );
  const isRemoteLiveDrawingOnThisMap =
    Boolean(liveDrawing) &&
    !isOwnedByActor(liveDrawing.ownerId) &&
    (liveDrawing.mapId || playersMapId || '') === (viewedMapId || '');
  const memberEntries = Object.entries(roomData.members || {});
  const hostMemberEntry =
    memberEntries.find(([uid, m]) => (m?.uid || uid) === roomData.hostId)?.[1] || null;
  const isMemberOnline = (m) => {
    if (!m || m.online === false) return false;
    if (typeof m.lastSeen === 'number') {
      return nowTick - m.lastSeen < 75000;
    }
    return Boolean(m.online);
  };
  const isHostOnline = isMemberOnline(hostMemberEntry);
  const membersList = memberEntries
    .map(([uid, m]) => ({
      ...(m || {}),
      uid: m?.uid || uid
    }))
    .filter((m) => m.uid && m.uid !== roomData.hostId)
    .sort((a, b) => {
      const aOn = isMemberOnline(a);
      const bOn = isMemberOnline(b);
      if (aOn !== bOn) return aOn ? -1 : 1;
      return (a.joinedAt || 0) - (b.joinedAt || 0);
    });

  // Проверка по правилам D&D 5e: ослеплён ли текущий игрок (его активный токен)
  const myOwnedTokens = tokens.filter((t) => isOwnedByActor(t.ownerId) && t.type === 'player');
  const myPrimaryToken =
    myOwnedTokens.find((t) => activeChar && t.id === `player_${actorUid}_${activeChar.id}`) ||
    myOwnedTokens.find((t) => activeChar && t.id === `player_${user?.uid}_${activeChar.id}`) ||
    myOwnedTokens[0] ||
    null;
  const hasActiveCharToken = Boolean(
    activeChar &&
      tokens.some(
        (t) =>
          t.id === `player_${actorUid}_${activeChar.id}` ||
          t.id === `player_${user?.uid}_${activeChar.id}`
      )
  );
  const visibleQueueCombatants = rotatedCombatants.filter((c) => {
    const condList = Array.isArray(c.conditions) ? c.conditions : [];
    const isHiddenEnemy =
      c.type === 'enemy' && (Boolean(c.hiddenForPlayers) || condList.includes('invisible'));
    return isRoomDM || !isHiddenEnemy;
  });
  const selectedQueueToken = selectedQueueTokenId
    ? tokens.find((t) => t.id === selectedQueueTokenId) || null
    : null;
  const selectedEnemyMapToken =
    isRoomDM && selectedMapTokenId
      ? mapScopedTokens.find((t) => t.id === selectedMapTokenId && t.type === 'enemy') || null
      : null;
  const selectedSummonMapToken = selectedMapTokenId
    ? mapScopedTokens.find(
        (t) =>
          t.id === selectedMapTokenId &&
          t.type === 'summon' &&
          t.summonKind === 'spiritual_weapon' &&
          (isRoomDM || isOwnedByActor(t.ownerId))
      ) || null
    : null;
  const selectedCustomSummonMapToken = selectedMapTokenId
    ? mapScopedTokens.find(
        (t) =>
          t.id === selectedMapTokenId &&
          t.type === 'summon' &&
          t.summonKind === 'custom' &&
          (isRoomDM || isOwnedByActor(t.ownerId))
      ) || null
    : null;
  const selectedEnemyLiveMonster = selectedEnemyMapToken?.monsterId
    ? (bestiaryEntries || []).find((m) => m.id === selectedEnemyMapToken.monsterId) || null
    : null;
  const selectedEnemyStatblock = selectedEnemyLiveMonster
    ? buildMonsterStatblockSnapshot(selectedEnemyLiveMonster)
    : selectedEnemyMapToken?.statblock || null;
  const isViewerBlinded =
    !isRoomDM &&
    Boolean(myPrimaryToken && Array.isArray(myPrimaryToken.conditions) && myPrimaryToken.conditions.includes('blinded'));

  return (
    <div className="flex-1 flex flex-col min-h-0 w-full">
      <div className="relative flex-1 flex flex-col min-h-0 w-full">
        <div className="relative flex-1 flex flex-col min-h-0 w-full">
          {/* Контейнер карты: сам займёт всё оставшееся место до низа экрана */}
          <div
            ref={viewportRef}
            onMouseDown={handlePointerDownCanvas}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onContextMenu={(e) => {
              if (isDmModeActive && wallsPanelOpen && wallAnchorNorm) {
                e.preventDefault();
                setWallAnchorNorm(null);
              }
            }}
            onMouseLeave={() => {
              setWispCursorPos(null);
              setWallCursorNorm(null);
              setHoveredWallId(null);
              handlePointerUp();
            }}
            onTouchStart={handlePointerDownCanvas}
            onTouchMove={handlePointerMove}
            onTouchEnd={handlePointerUp}
            className={`relative w-full flex-1 min-h-[58dvh] md:min-h-0 bg-slate-950 overflow-hidden select-none overscroll-contain touch-none shadow-inner ${
              tool === 'wisp'
                ? wispCursorPos
                  ? 'cursor-none'
                  : 'cursor-crosshair'
                : tool !== 'move'
                ? 'cursor-crosshair'
                : isPanning
                ? 'cursor-grabbing'
                : 'cursor-grab'
            }`}
          >
            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
                width: '2400px',
                height: '2400px',
                transition: smoothCamera
                  ? 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : undefined
              }}
              className="relative"
            >
              {displayedMapImage ? (
                <img
                  ref={mapImgRef}
                  key={displayedMapImage}
                  src={displayedMapImage}
                  alt={t('vtt.battleMapAlt', 'Боевая карта')}
                  draggable={false}
                  onLoad={(e) => {
                    const imgEl = e.currentTarget;
                    if (imgEl.naturalWidth && imgEl.naturalHeight) {
                      const dims = {
                        width: imgEl.naturalWidth,
                        height: imgEl.naturalHeight
                      };
                      setMapImageBoundsEntry({ key: currentMapKey, bounds: dims });
                      if (pendingCenterKeyRef.current === currentMapKey) {
                        pendingCenterKeyRef.current = '';
                        centerMapInViewport(dims.width, dims.height);
                      }
                    }
                  }}
                  className="block max-w-none pointer-events-none"
                />
              ) : (
                <div className="w-[1400px] h-[1000px] bg-slate-900/60 border border-dashed border-slate-700 flex items-center justify-center text-slate-600 text-sm">
                  {isRoomDM
                    ? t('vtt.uploadMapHintDm', 'Загрузите карту в панели настроек слева')
                    : t('vtt.waitingForMap', 'Ожидание загрузки карты Мастером...')}
                </div>
              )}

              {activeGridEnabled && (
                <svg
                  style={{
                    width: `${gridAreaWidth}px`,
                    height: `${gridAreaHeight}px`,
                    opacity: activeGridOpacity
                  }}
                  className="absolute top-0 left-0 pointer-events-none"
                >
                  <defs>
                    <pattern
                      id="vtt-square-grid"
                      width={gs}
                      height={gs}
                      patternUnits="userSpaceOnUse"
                      x={gOffX}
                      y={gOffY}
                    >
                      <path
                        d={`M ${gs} 0 L 0 0 0 ${gs}`}
                        fill="none"
                        stroke={activeGridColor}
                        strokeWidth="1.5"
                      />
                    </pattern>
                  </defs>
                  <rect
                    width="100%"
                    height="100%"
                    fill="url(#vtt-square-grid)"
                  />
                </svg>
              )}

              <svg className="absolute inset-0 w-full h-full pointer-events-none z-15">
                {drawingsList.map((d) => renderDrawingShape(d, false))}
                {activeDrawing && renderDrawingShape(activeDrawing, true)}
                {!activeDrawing && isRemoteLiveDrawingOnThisMap && (
                  renderDrawingShape(liveDrawing, true)
                )}
              </svg>

              <FogOfWarLayer
                fog={activeFogState}
                mapWidth={gridAreaWidth}
                mapHeight={gridAreaHeight}
                gridSize={activeGridSize}
                isDm={isDmModeActive}
                draftShape={fogDraftShape}
                cursorNorm={fogShapeTool === 'brush' ? fogCursorNorm : null}
                isFogToolActive={isDmModeActive && tool === 'fog' && !(wallsPanelOpen && wallTool !== 'pan')}
                fogBrushRadius={fogBrushRadius}
                fogMode={fogMode}
                visionOrigins={fogVisionOrigins}
                showWalls={showWallsOverlay}
                isWallToolActive={isDmModeActive && wallsPanelOpen}
                wallTool={wallTool}
                wallAnchorNorm={wallAnchorNorm}
                wallCursorNorm={wallCursorNorm}
                hoveredWallId={hoveredWallId}
                onToggleDoor={isDmModeActive ? handleToggleDoorById : null}
              />

              {/* Слой аур D&D 5e — следуют за токенами в реальном времени */}
              {mapScopedTokens.map((t) => {
                const auraList = Array.isArray(t.auras) ? t.auras : [];
                if (auraList.length === 0) return null;
                const condList = Array.isArray(t.conditions) ? t.conditions : [];
                const isInvisible = condList.includes('invisible');
                const isHiddenFromPlayers = t.type === 'enemy' && Boolean(t.hiddenForPlayers);
                if (!isRoomDM && t.type === 'enemy' && (isInvisible || isHiddenFromPlayers)) {
                  return null;
                }
                if (isViewerBlinded && !isOwnedByActor(t.ownerId)) {
                  return null;
                }
                const pos = localTokenPos[t.id] || { x: t.x || 100, y: t.y || 100 };
                if (shouldHideTokenByFog(t, pos)) {
                  return null;
                }
                const tokenPx = gs * (t.size || 1);
                const isBeingDragged = draggingTokenId === t.id && Boolean(dragOriginPos);
                const sortedAuras = [...auraList].sort(
                  (a, b) => (Number(b?.radiusFt) || 0) - (Number(a?.radiusFt) || 0)
                );

                return (
                  <div
                    key={`${t.id}-auras`}
                    style={{
                      left: `${pos.x}px`,
                      top: `${pos.y}px`,
                      transition: isBeingDragged
                        ? 'none'
                        : 'left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                      width: `${tokenPx}px`,
                      height: `${tokenPx}px`
                    }}
                    className="absolute z-[12] pointer-events-none"
                  >
                    {sortedAuras.map((aura) => {
                      if (!aura || !aura.id) return null;
                      const meta = TOKEN_AURAS.find((item) => item.id === aura.id);
                      const radiusFt = Math.max(5, Number(aura.radiusFt) || meta?.defaultRadiusFt || 10);
                      const rPx = (radiusFt / 5) * gs + tokenPx / 2;
                      const dPx = rPx * 2;
                      const color = aura.color || meta?.color || '#fbbf24';
                      const fillOpacity = meta?.fillOpacity ?? 0.14;
                      const isDarkness = aura.id === 'darkness';
                      const borderStyle = meta?.dashed ? 'dashed' : 'solid';
                      return (
                        <div
                          key={aura.id}
                          style={{
                            width: `${dPx}px`,
                            height: `${dPx}px`,
                            borderColor: isDarkness
                              ? 'rgba(148, 163, 184, 0.55)'
                              : hexToRgba(color, 0.72),
                            borderStyle,
                            borderWidth: '1.5px',
                            background: isDarkness
                              ? `radial-gradient(circle, rgba(2, 6, 23, 0.88) 0%, rgba(15, 23, 42, 0.74) 72%, rgba(30, 41, 59, 0.42) 100%)`
                              : `radial-gradient(circle, ${hexToRgba(color, fillOpacity * 0.45)} 0%, ${hexToRgba(color, fillOpacity)} 78%, ${hexToRgba(color, fillOpacity * 1.4)} 100%)`,
                            boxShadow: isDarkness
                              ? 'inset 0 0 28px rgba(0, 0, 0, 0.85)'
                              : `0 0 18px ${hexToRgba(color, 0.22)}, inset 0 0 22px ${hexToRgba(color, 0.14)}`
                          }}
                          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
                        />
                      );
                    })}
                  </div>
                );
              })}

              {/* Слой токенов внутри сцены карты (без will-change-transform и translate3d, чтобы не плавали и не мылились при зуме) */}
              {mapScopedTokens.map((t, idx) => {
                const pos = localTokenPos[t.id] || { x: t.x || 100, y: t.y || 100 };
                const tokenPx = gs * (t.size || 1);
                const isBeingDragged = draggingTokenId === t.id && Boolean(dragOriginPos);
                const hpPct = Math.max(0, Math.min(100, ((t.hpCurrent || 0) / (t.hpMax || 1)) * 100));
                const isActiveTurn = activeCombatantId === t.id;
                const canDrag = isRoomDM || isOwnedByActor(t.ownerId);
                const isStatsHiddenForPlayer =
                  !isRoomDM && t.type === 'enemy' && (t.hideStats ?? true);
                const isDefeated = (t.hpCurrent ?? 1) <= 0;
                const isHiddenFromPlayers = t.type === 'enemy' && Boolean(t.hiddenForPlayers);
                const showTokenHp = !isStatsHiddenForPlayer && (t.tokenShowHp ?? true);
                const showEyeToggle =
                  isRoomDM && t.type === 'enemy' && selectedMapTokenId === t.id && !isBeingDragged;

                const condList = Array.isArray(t.conditions) ? t.conditions : [];
                const isBlinded = condList.includes('blinded');
                const isPoisoned = condList.includes('poisoned');
                const isProne = condList.includes('prone');
                const hasConcentration = condList.includes('concentration');
                const hasCover = condList.includes('cover');
                const isInvisible = condList.includes('invisible');

                if (!isRoomDM && t.type === 'enemy' && (isInvisible || isHiddenFromPlayers)) {
                  return null;
                }
                if (isViewerBlinded && !isOwnedByActor(t.ownerId)) {
                  return null;
                }
                if (shouldHideTokenByFog(t, pos)) {
                  return null;
                }

                const isHovered = hoveredTokenId === t.id;
                const isSelected = selectedMapTokenId === t.id;

                return (
                  <div
                    key={t.id}
                    onMouseDown={(e) => handlePointerDownToken(e, t)}
                    onTouchStart={(e) => handlePointerDownToken(e, t)}
                    onMouseEnter={() => setHoveredTokenId(t.id)}
                    onMouseLeave={() => setHoveredTokenId((prev) => (prev === t.id ? null : prev))}
                    style={{
                      left: `${pos.x}px`,
                      top: `${pos.y}px`,
                      transform: isBeingDragged ? 'scale(1.06)' : undefined,
                      transition: isBeingDragged
                        ? 'none'
                        : 'left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                      width: `${tokenPx}px`,
                      height: `${tokenPx}px`,
                      zIndex: (() => {
                        const enteringBoss =
                          t.type === 'enemy' &&
                          !isHiddenFromPlayers &&
                          shouldUseBossEntrance(t) &&
                          swAnimTick - (Number(t.bossRevealAt) || 0) < BOSS_ENTRANCE_DURATION_MS;
                        if (enteringBoss) return 48;
                        return isBeingDragged ? 28 : isHovered || isSelected ? 22 : 16;
                      })(),
                      pointerEvents: isMapEntering ? 'none' : undefined
                    }}
                    className={`absolute group ${
                      tool === 'wisp'
                        ? 'cursor-none'
                        : tool === 'ruler'
                        ? 'cursor-crosshair'
                        : canDrag && tool === 'move'
                        ? 'cursor-grab active:cursor-grabbing'
                        : 'cursor-default'
                    }`}
                  >
                    <div
                      style={
                        tokensRevealKey
                          ? { animationDelay: `${Math.min(idx * 55, 385)}ms` }
                          : undefined
                      }
                      className={`relative w-full h-full ${
                        isMapEntering ? 'opacity-0' : tokensRevealKey ? 'vtt-token-reveal' : ''
                      }`}
                    >
                      {isActiveTurn && (
                        <div className="absolute -inset-1.5 rounded-full border-2 border-amber-400 vtt-active-turn-ping pointer-events-none" />
                      )}

                      {isSelected &&
                        ((isRoomDM && t.type === 'enemy') || t.type === 'summon') && (
                        <div
                          className={`absolute -inset-1.5 rounded-full border-2 pointer-events-none ${
                            t.type === 'summon'
                              ? 'border-amber-300/90 shadow-[0_0_16px_rgba(251,191,36,0.55)]'
                              : 'border-rose-400/90 shadow-[0_0_14px_rgba(244,63,94,0.45)]'
                          }`}
                        />
                      )}

                      {isPoisoned && (
                        <div className="absolute -inset-1 rounded-full bg-emerald-500/25 ring-2 ring-emerald-400/70 pointer-events-none" />
                      )}

                      {hasConcentration && (
                        <div className="absolute -inset-2 rounded-full border border-dashed border-purple-400/90 pointer-events-none" />
                      )}

                      {hasCover && (
                        <div className="absolute -inset-1 rounded-full ring-2 ring-sky-400/80 pointer-events-none" />
                      )}

                      {t.type === 'summon' && t.summonKind === 'spiritual_weapon' ? (
                        <SpiritualWeaponVisual
                          key={`${t.id}_${t.summonedAt || 0}_${t.attackedAt || 0}`}
                          form={t.weaponForm || 'halberd'}
                          color={t.color || '#fbbf24'}
                          isSummoning={swAnimTick - (Number(t.summonedAt) || 0) < 1500}
                          isAttacking={swAnimTick - (Number(t.attackedAt) || 0) < 580}
                        />
                      ) : (() => {
                        const isBossEntering =
                          t.type === 'enemy' &&
                          !isHiddenFromPlayers &&
                          shouldUseBossEntrance(t) &&
                          swAnimTick - (Number(t.bossRevealAt) || 0) < BOSS_ENTRANCE_DURATION_MS;
                        const tokVisual = resolveEnemyTokenVisual(t);
                        return (
                          <div className="relative w-full h-full">
                            <div
                              key={isBossEntering ? `${t.id}_boss_${t.bossRevealAt || 0}` : `${t.id}_static`}
                              className={`relative w-full h-full ${
                                isBossEntering ? 'ud-boss-token-emerge' : ''
                              }`}
                            >
                              <TokenFrameVisual
                                avatar={tokVisual.avatar}
                                name={t.name || ''}
                                color={t.color || (t.type === 'enemy' ? '#ef4444' : '#38bdf8')}
                                tokenFrame={t.tokenFrame || 'default'}
                                customFrameUrl={t.tokenCustomFrame || ''}
                                frameScale={t.tokenFrameScale ?? 1}
                                imageScale={t.tokenImageScale ?? 1}
                                imageX={t.tokenImageX ?? 0}
                                imageY={t.tokenImageY ?? 0}
                                imageFit={tokVisual.imageFit}
                                imagePosition={tokVisual.imagePosition}
                                allowBorderOnNone={Boolean(t.tokenContourOnNone)}
                                isActiveTurn={isActiveTurn}
                                isBlinded={isBlinded}
                                isInvisible={isInvisible}
                                isProne={isProne}
                                isDefeated={isDefeated}
                                isDimmed={isRoomDM && isHiddenFromPlayers}
                                showHpBar={showTokenHp}
                                hpPct={hpPct}
                              />
                            </div>
                            {isBossEntering && (
                              <BossEntranceOverlay
                                key={`${t.id}_vfx_${t.bossRevealAt || 0}`}
                                name={t.name || ''}
                                active
                                config={resolveBossEntranceConfig(t)}
                              />
                            )}
                            {t.type === 'summon' && t.summonKind === 'custom' && (
                              <SummonVfxOverlay
                                key={`${t.id}_${t.summonedAt || 0}_${t.attackedAt || 0}`}
                                theme={t.vfxTheme || 'divine'}
                                isSummoning={swAnimTick - (Number(t.summonedAt) || 0) < 1500}
                                isAttacking={swAnimTick - (Number(t.attackedAt) || 0) < 580}
                              />
                            )}
                          </div>
                        );
                      })()}

                      {isRoomDM && isHiddenFromPlayers && !showEyeToggle && (
                        <span
                          className="absolute -top-1 -right-1 z-20 pointer-events-none"
                          style={{
                            filter: 'drop-shadow(0 1px 3px rgba(2, 6, 23, 0.98))'
                          }}
                        >
                          <EyeOff className="w-3.5 h-3.5 text-amber-300/90" />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Подсветка целевой клетки сетки при перетаскивании токена */}
              {draggingTokenId && snapToGrid && activeGridEnabled && (() => {
                const draggedToken = mapScopedTokens.find((item) => item.id === draggingTokenId);
                if (!draggedToken) return null;
                const curDragPos = localTokenPos[draggingTokenId];
                if (!curDragPos) return null;
                const snapped = getSnappedTokenPos(curDragPos.x, curDragPos.y);
                const cellPx = gs * (draggedToken.size || 1);
                return (
                  <div
                    style={{
                      left: `${snapped.x}px`,
                      top: `${snapped.y}px`,
                      transition: 'left 120ms cubic-bezier(0.22, 1, 0.36, 1), top 120ms cubic-bezier(0.22, 1, 0.36, 1)',
                      width: `${cellPx}px`,
                      height: `${cellPx}px`
                    }}
                    className="absolute z-15 rounded-xl border-2 border-dashed border-amber-400/75 bg-amber-400/10 pointer-events-none shadow-[0_0_16px_rgba(245,158,11,0.2)]"
                  />
                );
              })()}

              {/* Верхний слой подписей имён, значков состояний и дистанции */}
              {mapScopedTokens.map((t, idx) => {
                const pos = localTokenPos[t.id] || { x: t.x || 100, y: t.y || 100 };
                const tokenPx = gs * (t.size || 1);
                const isBeingDragged = draggingTokenId === t.id && Boolean(dragOriginPos);
                const snapTarget = isBeingDragged ? getSnappedTokenPos(pos.x, pos.y) : pos;
                const dragFeet = isBeingDragged
                  ? getMoveDistanceMetrics(dragOriginPos, snapTarget).feet
                  : 0;
                const heroSpeed = getTokenSpeedFt(t);
                const isOverSpeed = heroSpeed !== null && dragFeet >= heroSpeed;
                const isActiveTurn = activeCombatantId === t.id;
                const isHiddenFromPlayers = t.type === 'enemy' && Boolean(t.hiddenForPlayers);
                const showTokenName = t.tokenShowName ?? true;
                const showEyeToggle =
                  isRoomDM && t.type === 'enemy' && selectedMapTokenId === t.id && !isBeingDragged;
                const condList = Array.isArray(t.conditions) ? t.conditions : [];
                const isInvisible = condList.includes('invisible');
                const isHovered = hoveredTokenId === t.id;

                if (!isRoomDM && t.type === 'enemy' && (isInvisible || isHiddenFromPlayers)) {
                  return null;
                }
                if (isViewerBlinded && !isOwnedByActor(t.ownerId)) {
                  return null;
                }
                if (shouldHideTokenByFog(t, pos)) {
                  return null;
                }

                return (
                  <div
                    key={`${t.id}-overlay`}
                    style={{
                      left: `${pos.x}px`,
                      top: `${pos.y}px`,
                      transition: isBeingDragged
                        ? 'none'
                        : 'left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                      width: `${tokenPx}px`,
                      height: `${tokenPx}px`,
                      zIndex: isHovered || isBeingDragged || showEyeToggle ? 45 : 35
                    }}
                    className="absolute pointer-events-none"
                  >
                    <div
                      style={
                        tokensRevealKey
                          ? { animationDelay: `${Math.min(idx * 55, 385)}ms` }
                          : undefined
                      }
                      className={`relative w-full h-full ${
                        isMapEntering ? 'opacity-0' : tokensRevealKey ? 'vtt-token-reveal' : ''
                      }`}
                    >
                      {showEyeToggle && (
                        <button
                          type="button"
                          onMouseDown={(e) => e.stopPropagation()}
                          onTouchStart={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            const nextHidden = !isHiddenFromPlayers;
                            const useBoss = shouldUseBossEntrance(t);
                            updateToken(t.id, {
                              hiddenForPlayers: nextHidden,
                              ...(useBoss
                                ? { bossRevealAt: nextHidden ? 0 : getNowTimestamp() }
                                : {})
                            });
                            showToast(
                              nextHidden
                                ? tr('vtt.tokenHiddenToast', 'Токен «{name}» скрыт для игроков').replace('{name}', t.name)
                                : tr('vtt.tokenVisibleToast', 'Токен «{name}» снова виден игрокам').replace('{name}', t.name)
                            );
                          }}
                          title={
                            isHiddenFromPlayers
                              ? tr('vtt.showTokenToPlayers', 'Показать токен игрокам')
                              : tr('vtt.hideTokenFromPlayers', 'Скрыть токен от игроков')
                          }
                          className={`pointer-events-auto absolute ${
                            showTokenName
                              ? shouldUseBossEntrance(t)
                                ? '-top-12'
                                : '-top-9'
                              : '-top-7'
                          } left-1/2 -translate-x-1/2 p-0.5 bg-transparent border-0 transition-transform hover:scale-125 active:scale-95 focus:outline-none`}
                          style={{
                            filter:
                              'drop-shadow(0 2px 4px rgba(2, 6, 23, 0.98)) drop-shadow(0 0 6px rgba(2, 6, 23, 0.92))'
                          }}
                        >
                          {isHiddenFromPlayers ? (
                            <EyeOff className="w-4 h-4 text-amber-300" />
                          ) : (
                            <Eye className="w-4 h-4 text-slate-100 hover:text-amber-300" />
                          )}
                        </button>
                      )}

                      {showTokenName &&
                        (shouldUseBossEntrance(t) ? (() => {
                          const bossCfg = resolveBossEntranceConfig(t);
                          const isDarkSec = [
                            '#1e293b',
                            '#0f172a',
                            '#1f2937',
                            '#0f4c5c',
                            '#14532d',
                            '#064e3b',
                            '#065f46',
                            '#4c1d95',
                            '#6b21a8'
                          ].includes(String(bossCfg.secondaryColor || '').toLowerCase());
                          const subColor = isDarkSec ? bossCfg.primaryColor : bossCfg.secondaryColor;
                          return (
                            <div
                              className={`absolute left-1/2 -translate-x-1/2 flex flex-col items-center whitespace-nowrap pointer-events-none transition-all duration-200 ${
                                isHovered ? '-top-9 scale-105' : '-top-7'
                              }`}
                              style={{
                                background: isHovered
                                  ? 'linear-gradient(90deg, transparent 0%, rgba(10, 6, 12, 0.9) 18%, rgba(10, 6, 12, 0.9) 82%, transparent 100%)'
                                  : 'none',
                                padding: isHovered ? '2px 10px' : '0 4px'
                              }}
                            >
                              {isHovered && bossCfg.subtitle && (
                                <span
                                  className="text-[7px] font-bold uppercase tracking-[0.24em] leading-none mb-0.5"
                                  style={{
                                    color: subColor,
                                    textShadow: '0 1px 4px rgba(0, 0, 0, 1)'
                                  }}
                                >
                                  {bossCfg.subtitle}
                                </span>
                              )}
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="w-1 h-1 rotate-45 shrink-0"
                                  style={{
                                    backgroundColor: bossCfg.primaryColor,
                                    boxShadow: `0 0 6px ${hexToRgba(bossCfg.primaryColor, 0.95)}`
                                  }}
                                />
                                <span
                                  className="font-serif font-extrabold text-[11px] uppercase tracking-[0.11em] leading-tight"
                                  style={{
                                    color: bossCfg.primaryColor,
                                    textShadow: `0 1px 4px rgba(0, 0, 0, 1), 0 0 10px ${hexToRgba(bossCfg.secondaryColor, 0.85)}`
                                  }}
                                >
                                  {t.name}
                                </span>
                                <span
                                  className="w-1 h-1 rotate-45 shrink-0"
                                  style={{
                                    backgroundColor: bossCfg.primaryColor,
                                    boxShadow: `0 0 6px ${hexToRgba(bossCfg.primaryColor, 0.95)}`
                                  }}
                                />
                              </div>
                              <span
                                className="h-px mt-0.5 transition-all duration-200"
                                style={{
                                  width: isHovered ? '100%' : '76%',
                                  background: `linear-gradient(90deg, transparent, ${hexToRgba(bossCfg.primaryColor, 0.9)}, ${hexToRgba(bossCfg.secondaryColor, 0.85)}, ${hexToRgba(bossCfg.primaryColor, 0.9)}, transparent)`
                                }}
                              />
                            </div>
                          );
                        })() : (
                          <div
                            className={`absolute left-1/2 -translate-x-1/2 truncate whitespace-nowrap text-[10px] leading-tight font-semibold pointer-events-none transition-all duration-150 ${
                              isHovered
                                ? '-top-5 max-w-[200px] bg-slate-950/90 border border-slate-700/80 px-1.5 py-0.5 rounded shadow-lg text-white opacity-100'
                                : `-top-4 max-w-[calc(100%+14px)] ${
                                    isActiveTurn
                                      ? 'text-amber-200 opacity-100'
                                      : 'text-slate-100/90 opacity-90'
                                  }`
                            }`}
                            style={{
                              textShadow: '0 1px 3px rgba(2, 6, 23, 0.98), 0 0 6px rgba(2, 6, 23, 0.9)'
                            }}
                          >
                            {t.name}
                          </div>
                        ))}

                      {condList.length > 0 && !isBeingDragged && (
                        <div className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-0.5 pointer-events-none">
                          {condList.map((cid) => {
                            const meta = TOKEN_CONDITIONS.find((item) => item.id === cid);
                            if (!meta) return null;
                            return (
                              <span
                                key={cid}
                                title={tr(`condition.${cid}.label`, meta.label)}
                                className={`w-4 h-4 rounded-full border flex items-center justify-center shadow ${meta.badgeClass}`}
                              >
                                <TokenConditionIcon id={cid} className="w-2.5 h-2.5" />
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {isBeingDragged && (
                        <div
                          className={`absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-lg border font-mono text-[11px] font-extrabold pointer-events-none shadow-lg ${
                            isOverSpeed
                              ? 'bg-rose-950/95 border-rose-500 text-rose-200'
                              : 'bg-slate-950/95 border-sky-400 text-sky-200'
                          }`}
                        >
                          {dragFeet} {tr('vtt.ft', 'фт.')}
                          {heroSpeed !== null && (
                            <span className="opacity-75 font-normal"> / {heroSpeed}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Линия пути перетаскиваемого токена от исходной клетки */}
              {draggingTokenId && dragOriginPos && (() => {
                const draggedToken = mapScopedTokens.find((item) => item.id === draggingTokenId);
                if (!draggedToken) return null;
                const curDragPos = localTokenPos[draggingTokenId] || dragOriginPos;
                const half = (gs * (draggedToken.size || 1)) / 2;
                const sx = dragOriginPos.x + half;
                const sy = dragOriginPos.y + half;
                const ex = curDragPos.x + half;
                const ey = curDragPos.y + half;
                const snapped = getSnappedTokenPos(curDragPos.x, curDragPos.y);
                if (Math.hypot(ex - sx, ey - sy) < 2) return null;
                const feet = getMoveDistanceMetrics(dragOriginPos, snapped).feet;
                const heroSpeed = getTokenSpeedFt(draggedToken);
                const strokeCol = heroSpeed !== null && feet >= heroSpeed ? '#f59e0b' : '#38bdf8';

                return (
                  <svg className="absolute inset-0 w-full h-full pointer-events-none z-20">
                    <line
                      x1={sx}
                      y1={sy}
                      x2={ex}
                      y2={ey}
                      stroke={strokeCol}
                      strokeWidth="3"
                      strokeDasharray="6 4"
                    />
                    <circle cx={sx} cy={sy} r="5" fill={strokeCol} />
                  </svg>
                );
              })()}

              {activeRulerStart && activeRulerEnd && (() => {
                const rulerDist = getRulerDistance();
                const midX = (activeRulerStart.x + activeRulerEnd.x) / 2;
                const midY = (activeRulerStart.y + activeRulerEnd.y) / 2;
                const labelText = rulerDist
                  ? `${rulerDist.feet} ${t('vtt.ft', 'фт.')} (${rulerDist.cells} ${t('vtt.cellsShort', 'кл.')})`
                  : `0 ${t('vtt.ft', 'фт.')}`;
                const badgeW = Math.max(94, labelText.length * 7 + 16);

                return (
                  <svg className="absolute inset-0 w-full h-full pointer-events-none z-20">
                    <line
                      x1={activeRulerStart.x}
                      y1={activeRulerStart.y}
                      x2={activeRulerEnd.x}
                      y2={activeRulerEnd.y}
                      stroke="#f59e0b"
                      strokeWidth="3"
                      strokeDasharray="6 4"
                    />
                    <circle cx={activeRulerStart.x} cy={activeRulerStart.y} r="5" fill="#f59e0b" />
                    <circle cx={activeRulerEnd.x} cy={activeRulerEnd.y} r="5" fill="#f59e0b" />
                    <g transform={`translate(${midX}, ${midY})`}>
                      <rect
                        x={-badgeW / 2}
                        y="-13"
                        width={badgeW}
                        height="24"
                        rx="7"
                        fill="#0f172a"
                        fillOpacity="0.95"
                        stroke="#f59e0b"
                        strokeWidth="1.5"
                      />
                      <text
                        x="0"
                        y="3"
                        textAnchor="middle"
                        fill="#fcd34d"
                        fontSize="11"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {labelText}
                      </text>
                    </g>
                  </svg>
                );
              })()}

              {/* Временные точки-отметки пинг-указателя от игроков и Мастера */}
              {(() => {
                const mergedWisps = { ...(roomData?.liveWisps || {}) };
                if (localWisp && actorUid) {
                  mergedWisps[actorUid] = localWisp;
                }
                const activeWisps = Object.entries(mergedWisps)
                  .map(([uid, w]) => ({ uid, ...(w || {}) }))
                  .filter(
                    (w) =>
                      typeof w.x === 'number' &&
                      typeof w.y === 'number' &&
                      (w.mapId || playersMapId || '') === (viewedMapId || '') &&
                      wispNow - (w.createdAt || 0) < WISP_DURATION_MS
                  );
                if (activeWisps.length === 0) return null;
                const invZoomScale = Math.max(0.7, Math.min(1.45, 1 / Math.sqrt(zoom)));
                return activeWisps.map((w) => {
                  const age = Math.max(0, wispNow - (w.createdAt || 0));
                  const fadeOpacity =
                    age > WISP_DURATION_MS - 750
                      ? Math.max(0, 1 - (age - (WISP_DURATION_MS - 750)) / 750)
                      : 1;
                  const wColor = w.color || '#38bdf8';
                  return (
                    <div
                      key={`wisp_${w.uid}_${w.createdAt || 0}`}
                      style={{
                        left: `${w.x}px`,
                        top: `${w.y}px`,
                        opacity: fadeOpacity,
                        transform: `translate(-50%, -50%) scale(${invZoomScale})`
                      }}
                      className="absolute z-40 pointer-events-none select-none flex flex-col items-center"
                    >
                      <div className="relative w-12 h-12 flex items-center justify-center">
                        <span
                          style={{ borderColor: wColor }}
                          className="absolute inset-0 rounded-full border-2 opacity-75 animate-ping"
                        />
                        <span
                          style={{ borderColor: '#ffffff' }}
                          className="absolute inset-2.5 rounded-full border opacity-55 animate-pulse"
                        />
                        <span
                          style={{ backgroundColor: wColor }}
                          className="absolute w-7 h-7 rounded-full opacity-45 blur-md"
                        />
                        <span
                          style={{
                            background: `radial-gradient(circle, #ffffff 30%, ${wColor} 72%, ${wColor} 100%)`,
                            boxShadow: `0 0 14px #ffffff, 0 0 26px ${wColor}`
                          }}
                          className="relative w-3.5 h-3.5 rounded-full border border-white/90"
                        />
                      </div>
                      {w.ownerName && (
                        <span
                          style={{
                            borderColor: `${wColor}85`,
                            textShadow: '0 1px 4px rgba(2, 6, 23, 1)'
                          }}
                          className="-mt-1 px-2 py-0.5 rounded-full bg-slate-950/90 border text-[10px] font-bold text-white whitespace-nowrap shadow-lg"
                        >
                          {w.ownerName}
                        </span>
                      )}
                    </div>
                  );
                });
              })()}
            </div>

            <VttWeatherGpuOverlay
              weatherConfig={activeWeatherConfig}
              visible={localWeatherEnabled}
              pan={pan}
              zoom={zoom}
              gridSize={activeGridSize}
              mapBounds={{ width: gridAreaWidth, height: gridAreaHeight }}
              onLightningStrike={handleLightningAudioStrike}
            />

            {/* Плавное появление следующей карты по квадратам сетки */}
            {mapTransition && (
              <div
                key={`map_transition_${mapTransition.id}`}
                className="absolute inset-0 z-40 pointer-events-none overflow-hidden"
              >
                <div className="vtt-prev-map-fade absolute inset-0 bg-slate-950">
                  <div
                    style={{
                      transform: `translate(${mapTransition.prevPan.x}px, ${mapTransition.prevPan.y}px) scale(${mapTransition.prevZoom})`,
                      transformOrigin: '0 0',
                      width: '2400px',
                      height: '2400px'
                    }}
                  >
                    {mapTransition.prevImage ? (
                      <img
                        src={mapTransition.prevImage}
                        alt=""
                        draggable={false}
                        className="block max-w-none pointer-events-none"
                      />
                    ) : (
                      <div className="w-[1400px] h-[1000px] bg-slate-900 border border-slate-700/40" />
                    )}
                  </div>
                </div>

                <div className="vtt-grid-fade-in absolute inset-0">
                  {mapTransition.tiles.map((tile) => (
                    <div
                      key={tile.key}
                      style={{
                        left: `${tile.x}px`,
                        top: `${tile.y}px`,
                        width: `${tile.size + 1}px`,
                        height: `${tile.size + 1}px`,
                        animationDelay: `${tile.delay}ms`
                      }}
                      className="vtt-grid-tile-reveal absolute bg-gradient-to-br from-slate-900 to-slate-950 border border-amber-500/20"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Пинг-указатель, прикреплённый к курсору мыши при выборе инструмента «Пинг-указатель» */}
            {tool === 'wisp' && wispCursorPos && (() => {
              const cursorWispColor = getUserWispColor();
              return (
                <div
                  style={{
                    left: `${wispCursorPos.x}px`,
                    top: `${wispCursorPos.y}px`,
                    transform: `translate(-50%, -50%) scale(${wispClickBurst ? 1.28 : 1})`
                  }}
                  className="absolute z-30 pointer-events-none select-none transition-transform duration-150"
                >
                  <div className="relative w-12 h-12 flex items-center justify-center">
                    <span
                      style={{ backgroundColor: cursorWispColor }}
                      className="absolute w-9 h-9 rounded-full opacity-35 blur-md animate-pulse"
                    />
                    <svg
                      viewBox="0 0 48 48"
                      className="relative w-10 h-10 overflow-visible drop-shadow-[0_0_10px_rgba(255,255,255,0.75)]"
                      fill="none"
                    >
                      {/* Шлейф пинг-указателя */}
                      <path
                        d="M24 7C29 12.6 33.2 17.4 33.2 23.4C33.2 28.8 29.1 33 24 33.4C18.9 33 14.8 28.8 14.8 23.4C14.8 17.4 19 12.6 24 7Z"
                        fill={cursorWispColor}
                        fillOpacity="0.28"
                        stroke={cursorWispColor}
                        strokeWidth="1.8"
                      />
                      <path
                        d="M19.5 34.8C22 37.6 25.5 38.8 29.6 39"
                        stroke={cursorWispColor}
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        opacity="0.85"
                      />
                      {/* Ядро-точка точно по центру курсора (24, 24) */}
                      <circle cx="24" cy="24" r="5.2" fill={cursorWispColor} opacity="0.7" />
                      <circle cx="24" cy="24" r="2.7" fill="#ffffff" />
                      {/* Маленькие искорки вокруг пинг-указателя */}
                      <circle cx="13" cy="14" r="1.5" fill="#ffffff" opacity="0.9" />
                      <circle cx="35" cy="15" r="1.3" fill={cursorWispColor} />
                    </svg>
                  </div>
                </div>
              );
            })()}

            {/* Оверлей слепоты по правилам D&D 5e: ослеплённый персонаж не видит карту */}
            {isViewerBlinded && (
              <div className="absolute inset-0 z-15 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center pointer-events-none">
                <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center mb-3 shadow-2xl">
                  <EyeOff className="w-8 h-8 text-amber-400" />
                </div>
                <h4 className="text-base sm:text-lg font-extrabold text-slate-100">
                  {t('vtt.blindedTitle', 'Ваш персонаж ослеплён (Состояние: Ослеплён)')}
                </h4>
                <p className="text-xs sm:text-sm text-slate-400 max-w-md mt-1.5 leading-relaxed">
                  {t('vtt.blindedDesc', 'По правилам D&D 5e вы ничего не видите и автоматически проваливаете проверки характеристик, связанные со зрением. Броски атаки совершаются с помехой, атаки по вам — с преимуществом.')}
                </p>
                <span className="mt-3 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-amber-300">
                  {t('vtt.blindedHint', 'Карта откроется автоматически, когда эффект «Ослеплён» будет снят')}
                </span>
              </div>
            )}

            {activeRulerStart && activeRulerEnd && (
              <div className="absolute top-3 left-3 bg-slate-900/95 border border-amber-500/50 px-3 py-1.5 rounded-xl text-xs font-mono text-amber-300 shadow-lg pointer-events-none">
                {isRemoteRulerOnThisMap && liveRuler?.ownerId && (
                  <span className="text-amber-200 font-sans font-semibold mr-2">
                    {liveRuler.ownerName || t('vtt.player', 'Игрок')}:
                  </span>
                )}
                {t('vtt.distanceLabel', 'Дистанция:')} <strong>{getRulerDistance()?.feet} {t('vtt.ft', 'фт.')}</strong>
              </div>
            )}

            {/* Плавающая панель инструментов по центру вверху карты */}
            <div
              data-vtt-ui="true"
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              className="absolute top-2 sm:top-3 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-16px)] sm:max-w-[calc(100%-24px)] flex flex-col items-center gap-2 pointer-events-none"
            >
              <div className="pointer-events-auto max-w-full flex flex-nowrap overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible items-center justify-start sm:justify-center gap-1.5 bg-transparent border-none rounded-2xl shadow-2xl">
              <div className="flex items-center bg-slate-950/90 border border-slate-800 rounded-xl p-1 gap-0.5 shrink-0">
                {[
                  { id: 'move', label: t('vtt.toolMove', 'Токены'), icon: Move, title: t('vtt.toolMoveTitle', 'Перемещение токенов и карты') },
                  { id: 'wisp', label: t('vtt.toolWisp', 'Пинг-указатель'), icon: WispToolIcon, title: t('vtt.toolWispTitle', 'Пинг-указатель: следует за курсором, клик ставит временную точку для всех') },
                  { id: 'ruler', label: t('vtt.toolRuler', 'Линейка'), icon: Ruler, title: t('vtt.toolRulerTitle', 'Измерение дистанции') },
                  { id: 'freehand', label: t('vtt.toolFreehand', 'Кисть'), icon: Pencil, title: t('vtt.toolFreehandTitle', 'Свободное рисование') },
                  { id: 'circle', label: t('vtt.toolCircle', 'Сфера'), icon: Circle, title: t('vtt.toolCircleTitle', 'AoE Сфера') },
                  { id: 'cone', label: t('vtt.toolCone', 'Конус'), icon: Triangle, title: t('vtt.toolConeTitle', 'AoE Конус') },
                  { id: 'line', label: t('vtt.toolLine', 'Линия'), icon: Minus, title: t('vtt.toolLineTitle', 'AoE Линия') },
                  { id: 'square', label: t('vtt.toolSquare', 'Куб'), icon: Square, title: t('vtt.toolSquareTitle', 'AoE Куб') },
                  ...(isDmModeActive
                    ? [{ id: 'fog', label: t('vtt.toolFog', 'Туман'), icon: CloudFog, title: t('vtt.toolFogTitle', 'Туман войны: открывать и скрывать области карты для игроков') }]
                    : [])
                ].map((item) => {
                  const IconComp = item.icon;
                  const showFogActiveDot = item.id === 'fog' && activeFogState.enabled;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setTool(item.id);
                        if (item.id !== 'wisp') setWispCursorPos(null);
                        if (item.id !== 'fog') {
                          setFogCursorNorm(null);
                          setFogDraftShape(null);
                          fogRectOriginRef.current = null;
                        }
                      }}
                      title={item.title || item.label}
                      className={`relative min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 px-2 py-1 rounded-lg text-[11px] font-semibold border flex items-center justify-center gap-1 transition-colors shrink-0 ${
                        tool === item.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'border-transparent text-slate-400 hover:text-white'
                      }`}
                    >
                      <IconComp className="w-3.5 h-3.5" />
                      <span className="hidden xl:inline">{item.label}</span>
                      {showFogActiveDot && (
                        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.9)]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {['freehand', 'circle', 'cone', 'line', 'square'].includes(tool) && (
                <div className="flex items-center gap-1 bg-slate-950/90 border border-slate-800 rounded-xl px-2 py-1">
                  {AOE_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setDrawColor(c.hex)}
                      style={{ backgroundColor: c.hex }}
                      title={t(`vtt.aoeColor.${c.hex.slice(1).toLowerCase()}`, c.name)}
                      className={`w-4 h-4 rounded-full transition-transform ${
                        drawColor === c.hex ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              )}

              {['circle', 'cone'].includes(tool) && (
                <div
                  className="flex items-center gap-0.5 bg-slate-950/90 border border-amber-500/40 rounded-xl p-0.5 shrink-0"
                  title={t('vtt.aoeModeTitle', 'Режим отображения сферы и конуса')}
                >
                  <button
                    type="button"
                    onClick={() => setAoeDrawStyle('smooth')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      aoeDrawStyle === 'smooth'
                        ? 'bg-amber-500/25 text-amber-200 border border-amber-400/60'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {t('vtt.aoeModeNormal', 'Обычно')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAoeDrawStyle('grid')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      aoeDrawStyle === 'grid'
                        ? 'bg-amber-500/25 text-amber-200 border border-amber-400/60'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {t('vtt.aoeModeGrid', 'По квадратам')}
                  </button>
                </div>
              )}

              {drawingsList.length > 0 && (
                <div className="flex items-center gap-0.5 pl-1.5 ml-1 border-l border-amber-500/20">
                  <button
                    type="button"
                    onClick={handleUndoLastDrawing}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-amber-200/85 hover:text-amber-100 hover:bg-amber-500/15 transition-colors cursor-pointer"
                    title={t('vtt.undoDrawing', 'Убрать последний элемент')}
                    aria-label={t('vtt.undoDrawing', 'Убрать последний элемент')}
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleClearMyDrawings}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-amber-200 hover:bg-slate-800/80 transition-colors cursor-pointer"
                    title={t('vtt.clearMyDrawings', 'Очистить мои рисунки')}
                    aria-label={t('vtt.clearMyDrawings', 'Очистить мои рисунки')}
                  >
                    <Eraser className="w-3.5 h-3.5" />
                  </button>
                  {isRoomDM && (
                    <button
                      type="button"
                      onClick={handleClearAllDrawings}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-rose-300/85 hover:text-rose-200 hover:bg-rose-950/60 transition-colors cursor-pointer"
                      title={t('vtt.clearAllDrawings', 'Стереть все рисунки на поле')}
                      aria-label={t('vtt.clearAllDrawings', 'Стереть все рисунки на поле')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              <button
                onClick={() => setSnapToGrid(!snapToGrid)}
                className={`px-2.5 py-1 rounded-xl border text-xs font-medium hidden 2xl:flex items-center gap-1.5 ${
                  snapToGrid
                    ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-950/90 border-slate-800 text-slate-400'
                }`}
              >
                <Grid className="w-3.5 h-3.5" /> {t('vtt.gridSnap', 'Сетка:')} {snapToGrid ? t('vtt.on', 'Вкл') : t('vtt.off', 'Выкл')}
              </button>

              {isAnyWeatherActive && (
                <>
                  <button
                    type="button"
                    data-enabled={localWeatherEnabled ? 'true' : 'false'}
                    onClick={() => setLocalWeatherEnabled((prev) => !prev)}
                    title={
                      localWeatherEnabled
                        ? t('vtt.hideWeatherLocal', 'Скрыть эффекты погоды у себя')
                        : t('vtt.showWeatherLocal', 'Показать эффекты погоды')
                    }
                    className={`ud-vtt-effects-btn px-2.5 py-1 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                      localWeatherEnabled
                        ? 'bg-sky-950/70 border-sky-500/40 text-sky-300'
                        : 'bg-slate-950/90 border-slate-800 text-slate-500'
                    }`}
                  >
                    <CloudRain className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">
                      {localWeatherEnabled ? t('vtt.effectsOn', 'Эффекты: Вкл') : t('vtt.effectsOff', 'Эффекты: Выкл')}
                    </span>
                  </button>

                  <div className="ud-vtt-sound-box flex items-center gap-1.5 bg-slate-950/90 border border-slate-800 rounded-xl px-2 py-1">
                    <button
                      type="button"
                      data-enabled={weatherSoundEnabled ? 'true' : 'false'}
                      onClick={() => {
                        const next = !weatherSoundEnabled;
                        setWeatherSoundEnabled(next);
                        if (next) {
                          ensureWeatherAudioContext();
                        }
                      }}
                      title={
                        weatherSoundEnabled
                          ? t('vtt.muteWeather', 'Выключить звук погоды')
                          : t('vtt.unmuteWeather', 'Включить звук погоды')
                      }
                      className={`ud-vtt-sound-toggle text-xs font-medium flex items-center gap-1.5 transition-colors ${
                        weatherSoundEnabled
                          ? 'text-amber-300 hover:text-amber-200'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {weatherSoundEnabled ? (
                        <Volume2 className="w-3.5 h-3.5" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5" />
                      )}
                      <span className="hidden md:inline">
                        {weatherSoundEnabled ? t('vtt.soundLabel', 'Звук') : t('vtt.off', 'Выкл')}
                      </span>
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={Math.round(weatherSoundVolume * 100)}
                      onChange={(e) => {
                        const nextVol = Number(e.target.value) / 100;
                        setWeatherSoundVolume(nextVol);
                        if (nextVol > 0 && !weatherSoundEnabled) {
                          setWeatherSoundEnabled(true);
                          ensureWeatherAudioContext();
                        }
                      }}
                      title={t('vtt.soundVolume', 'Громкость звука погоды: {pct}%').replace('{pct}', Math.round(weatherSoundVolume * 100))}
                      aria-label={t('vtt.soundVolumeAria', 'Громкость звука погоды')}
                      className="ud-weather-range w-16 sm:w-20 h-1 bg-slate-800 rounded-lg appearance-none accent-amber-500 cursor-pointer"
                    />
                    <span className="ud-vtt-sound-value hidden lg:inline font-mono text-[10px] font-bold text-amber-300 w-7 text-right">
                      {Math.round(weatherSoundVolume * 100)}%
                    </span>
                  </div>
                </>
              )}
              </div>

              {isDmModeActive && tool === 'fog' && (
                <div className="ud-vtt-fog-bar relative pointer-events-auto max-w-[calc(100vw-24px)] flex flex-nowrap items-center gap-1.5 px-3 py-2 bg-slate-950/92 backdrop-blur-2xl border border-amber-400/35 rounded-xl shadow-[0_16px_40px_rgba(0,0,0,0.82),inset_0_0_0_2px_rgba(15,23,42,0.85),inset_0_0_0_3px_rgba(245,158,11,0.2)] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-slate-100">
                  {/* Иконка + Вкл/Выкл как в левых панелях */}
                  <button
                    type="button"
                    onClick={handleToggleFog}
                    title={
                      activeFogState.enabled
                        ? t('vtt.fogEnabled', 'Туман вкл.')
                        : t('vtt.fogDisabled', 'Туман выкл.')
                    }
                    className={`h-6 pl-0.5 pr-1.5 bg-transparent border-0 text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                      activeFogState.enabled
                        ? 'text-emerald-400 hover:text-emerald-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <CloudFog className="w-3.5 h-3.5 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.45)] shrink-0" />
                    <span
                      className={`w-1.5 h-1.5 rounded-full transition-colors shrink-0 ${
                        activeFogState.enabled
                          ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]'
                          : 'bg-slate-600'
                      }`}
                    />
                    <span className="whitespace-nowrap">
                      {activeFogState.enabled ? t('weather.on') : t('weather.off')}
                    </span>
                  </button>

                  <div className="w-px h-4 bg-amber-200/15 shrink-0" />

                  {/* Открыть / Скрыть */}
                  <div className="flex items-center bg-slate-900/65 rounded-lg p-0.5 gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setFogMode('reveal')}
                      className={`h-6 px-2 rounded-md text-[10.5px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                        fogMode === 'reveal'
                          ? 'bg-sky-500/20 border-sky-400/65 text-sky-200'
                          : 'border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Eye className="w-3 h-3 shrink-0" />
                      <span>{t('vtt.fogReveal', 'Открыть')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFogMode('hide')}
                      className={`h-6 px-2 rounded-md text-[10.5px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                        fogMode === 'hide'
                          ? 'bg-rose-500/20 border-rose-400/65 text-rose-200'
                          : 'border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <EyeOff className="w-3 h-3 shrink-0" />
                      <span>{t('vtt.fogHide', 'Скрыть')}</span>
                    </button>
                  </div>

                  {/* Область / Кисть */}
                  <div className="flex items-center bg-slate-900/65 rounded-lg p-0.5 gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setFogShapeTool('rect')}
                      className={`h-6 px-2 rounded-md text-[10.5px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                        fogShapeTool === 'rect'
                          ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                          : 'border-transparent text-slate-400 hover:text-amber-200'
                      }`}
                    >
                      <Square className="w-3 h-3 shrink-0" />
                      <span>{t('vtt.fogRect', 'Область')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFogShapeTool('brush')}
                      className={`h-6 px-2 rounded-md text-[10.5px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                        fogShapeTool === 'brush'
                          ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                          : 'border-transparent text-slate-400 hover:text-amber-200'
                      }`}
                    >
                      <Circle className="w-3 h-3 shrink-0" />
                      <span>{t('vtt.fogBrush', 'Кисть')}</span>
                    </button>
                  </div>

                  <div className="w-px h-4 bg-amber-200/15 shrink-0" />

                  {/* Компактные слайдеры */}
                  {fogShapeTool === 'brush' && (
                    <label
                      title={t('vtt.fogBrushSize', 'Размер кисти')}
                      className="h-7 flex items-center gap-1.5 bg-slate-900/65 rounded-lg px-2 shrink-0"
                    >
                      <span
                        aria-hidden="true"
                        className={`rounded-full border shrink-0 transition-all ${
                          fogMode === 'reveal'
                            ? 'bg-sky-400/25 border-sky-300/80'
                            : 'bg-rose-400/25 border-rose-300/80'
                        }`}
                        style={{
                          width: `${Math.max(7, Math.min(14, Math.round(fogBrushRadius * 85)))}px`,
                          height: `${Math.max(7, Math.min(14, Math.round(fogBrushRadius * 85)))}px`
                        }}
                      />
                      <input
                        type="range"
                        min={0.025}
                        max={0.18}
                        step={0.005}
                        value={fogBrushRadius}
                        onChange={(e) => setFogBrushRadius(Number(e.target.value))}
                        className="ud-weather-range w-14 h-1.5 bg-slate-800 rounded-lg appearance-none accent-amber-500 cursor-pointer"
                      />
                      <span className="font-mono text-[10px] font-bold text-amber-400 w-7 text-right shrink-0">
                        {Math.round(fogBrushRadius * 100)}%
                      </span>
                    </label>
                  )}

                  <label
                    title={t('vtt.fogDmOpacity', 'Тень (Мастер)')}
                    className="h-7 flex items-center gap-1.5 bg-slate-900/65 rounded-lg px-2 shrink-0"
                  >
                    <span className="hidden lg:inline text-[10px] text-slate-400 font-medium whitespace-nowrap">
                      {t('vtt.fogDmOpacity', 'Тень (Мастер)')}
                    </span>
                    <input
                      type="range"
                      min={0.25}
                      max={0.9}
                      step={0.05}
                      value={activeFogState.opacityDm}
                      onChange={(e) => handleFogOpacityChange(e.target.value)}
                      className="ud-weather-range w-12 h-1.5 bg-slate-800 rounded-lg appearance-none accent-amber-500 cursor-pointer"
                    />
                    <span className="font-mono text-[10px] font-bold text-amber-400 w-7 text-right shrink-0">
                      {Math.round(activeFogState.opacityDm * 100)}%
                    </span>
                  </label>

                  <div className="w-px h-4 bg-amber-200/15 shrink-0" />

                  {/* Кнопка открытия боковой панели стен и дверей */}
                  <button
                    type="button"
                    onClick={() => {
                      setWallsPanelOpen((prev) => {
                        const next = !prev;
                        if (!next) {
                          setWallAnchorNorm(null);
                          setWallCursorNorm(null);
                          setHoveredWallId(null);
                        }
                        return next;
                      });
                    }}
                    title={t('vtt.wallsTitle', 'Стены и обзор')}
                    className={`relative h-7 px-2 rounded-lg text-[10.5px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      wallsPanelOpen
                        ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                        : 'border-transparent bg-slate-900/65 text-slate-300 hover:text-amber-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <BrickWall className="w-3 h-3 shrink-0" />
                    <span>{t('vtt.wallsBtn', 'Стены')}</span>
                    {(activeFogState.dynamicVision || activeFogState.walls.length > 0) && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          activeFogState.dynamicVision ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                      />
                    )}
                  </button>

                  <div className="w-px h-4 bg-amber-200/15 shrink-0" />

                  {/* Быстрые действия + отмена + закрыть */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={handleFogCoverAll}
                      title={t('vtt.fogCoverAll', 'Закрыть всё')}
                      className="h-7 px-2 rounded-lg bg-slate-900/65 hover:bg-rose-950/60 text-[10.5px] font-semibold text-slate-300 hover:text-rose-200 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <EyeOff className="w-3 h-3 shrink-0" />
                      <span className="hidden xl:inline">{t('vtt.fogCoverAll', 'Закрыть всё')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleFogRevealAll}
                      title={t('vtt.fogRevealAll', 'Открыть всё')}
                      className="h-7 px-2 rounded-lg bg-slate-900/65 hover:bg-sky-950/60 text-[10.5px] font-semibold text-slate-300 hover:text-sky-200 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3 h-3 shrink-0" />
                      <span className="hidden xl:inline">{t('vtt.fogRevealAll', 'Открыть всё')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleFogUndo}
                      disabled={activeFogState.shapes.length === 0}
                      title={t('vtt.fogUndo', 'Отменить')}
                      className="h-7 px-2 rounded-lg bg-slate-900/65 hover:bg-slate-800/90 text-slate-300 hover:text-amber-200 disabled:opacity-35 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                    >
                      <Undo2 className="w-3 h-3" />
                      {activeFogState.shapes.length > 0 && (
                        <span className="font-mono text-[10px] font-bold text-amber-400">
                          {activeFogState.shapes.length}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTool('move');
                        setFogCursorNorm(null);
                        setFogDraftShape(null);
                        fogRectOriginRef.current = null;
                      }}
                      title={t('common.close', 'Закрыть')}
                      aria-label={t('common.close', 'Закрыть')}
                      className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-200 hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Единая левая панель меню боевого стола */}
            <div
              data-vtt-ui="true"
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              className="ud-vtt-rail absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-[25] flex flex-col gap-1.5 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 p-1.5 rounded-2xl shadow-2xl"
            >
              {isDmModeActive ? (
                <>
                  <button
                    type="button"
                    data-active={leftDockPanel === 'map_settings' ? 'true' : 'false'}
                    onClick={() => {
                      setLeftDockPanel((prev) =>
                        prev === 'map_settings' ? null : 'map_settings'
                      );
                    }}
                    title={t('vtt.mapSettingsTitle', 'Настройки карты и тактической сетки')}
                    className={`ud-vtt-rail-btn w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                      leftDockPanel === 'map_settings'
                        ? 'bg-amber-500/18 border border-amber-400/55 text-amber-200 shadow-sm'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-amber-300 border border-transparent'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    data-active={leftDockPanel === 'weather' ? 'true' : 'false'}
                    data-enabled={isAnyWeatherActive ? 'true' : 'false'}
                    onClick={() => {
                      setLeftDockPanel((prev) => (prev === 'weather' ? null : 'weather'));
                    }}
                    title={t('vtt.weatherTitle', 'Погода и атмосфера')}
                    className={`ud-vtt-rail-btn relative w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                      leftDockPanel === 'weather'
                        ? 'bg-amber-500/20 border border-amber-400/70 text-amber-300 shadow-sm'
                        : isAnyWeatherActive
                        ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-amber-300 border border-transparent'
                    }`}
                  >
                    <CloudSun className="w-4 h-4" />
                    {isAnyWeatherActive && (
                      <span className="ud-weather-icon-dot absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
                    )}
                  </button>

                  <button
                    type="button"
                    data-active={enemyModalOpen ? 'true' : 'false'}
                    onClick={() => {
                      setLeftDockPanel(null);
                      setEnemyImagePanelOpen(false);
                      setEnemyFramePanelOpen(false);
                      setEnemyModalOpen(true);
                    }}
                    title={t('vtt.addCreatureTitle', 'Добавить существо или врага на карту')}
                    className={`ud-vtt-rail-btn w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                      enemyModalOpen
                        ? 'bg-rose-500/25 border border-rose-400 text-rose-200 shadow-sm'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-rose-300 border border-transparent'
                    }`}
                  >
                    <Skull className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    data-active={isCombatActive ? 'true' : 'false'}
                    onClick={toggleCombatMode}
                    title={
                      isCombatActive
                        ? t('vtt.combatActiveTitle', 'Бой активен — нажмите, чтобы завершить и скрыть очерёдность хода')
                        : t('vtt.combatStartTitle', 'Бой — начать бой и открыть очерёдность хода')
                    }
                    className={`ud-vtt-rail-btn w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                      isCombatActive
                        ? 'bg-amber-500/25 border border-amber-400 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-amber-300 border border-transparent'
                    }`}
                  >
                    <Sword className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={sendingRequest}
                    onClick={() => {
                      setSecretRequestOpen(false);
                      handleSendPlayerRequest('public');
                    }}
                    title={t('vtt.requestTitle', 'Сделать заявку — оповещение в логе стола и короткий сигнал для всех')}
                    className="ud-vtt-rail-btn w-9 h-9 rounded-xl flex items-center justify-center transition-all text-amber-300/90 hover:bg-slate-800 hover:text-amber-200 active:scale-95 border border-transparent disabled:opacity-50"
                  >
                    <Hand className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    data-active={secretRequestOpen ? 'true' : 'false'}
                    onClick={() => {
                      setLeftDockPanel(null);
                      setSecretRequestOpen((prev) => !prev);
                    }}
                    title={t('vtt.secretRequestTitle', 'Скрытая заявка — увидит только Мастер в логе стола')}
                    className={`ud-vtt-rail-btn w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                      secretRequestOpen
                        ? 'bg-purple-500/25 border border-purple-400 text-purple-200 shadow-sm'
                        : 'text-purple-300/90 hover:bg-slate-800 hover:text-purple-200 border border-transparent'
                    }`}
                  >
                    <EyeOff className="w-4 h-4" />
                  </button>
                  {hasAnySummonOption && (
                    <button
                      type="button"
                      data-active={
                        leftDockPanel === 'summons' ||
                        spiritualWeaponModalOpen ||
                        myActiveSummonTokens.length > 0
                          ? 'true'
                          : 'false'
                      }
                      onClick={() => {
                        setSecretRequestOpen(false);
                        if (customSummons.length === 0 && hasSpiritualWeaponSpell) {
                          setLeftDockPanel(null);
                          if (mySpiritualWeaponToken) {
                            setSelectedMapTokenId(mySpiritualWeaponToken.id);
                          } else {
                            setSpiritualWeaponModalOpen(true);
                          }
                        } else {
                          setLeftDockPanel((prev) => (prev === 'summons' ? null : 'summons'));
                        }
                      }}
                      title={t('vtt.summonsTitle', 'Призывы и питомцы')}
                      className={`ud-vtt-rail-btn relative w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                        leftDockPanel === 'summons' || myActiveSummonTokens.length > 0
                          ? 'bg-amber-500/20 border border-amber-400/80 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.35)]'
                          : 'text-amber-300/90 hover:bg-slate-800 hover:text-amber-200 border border-transparent'
                      }`}
                    >
                      <SummonSigilIcon className="w-[18px] h-[18px]" />
                      {myActiveSummonTokens.length > 0 && (
                        <span className="ud-vtt-rail-badge absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-slate-950 border border-amber-400/60 text-[9px] font-mono font-bold text-amber-300 flex items-center justify-center leading-none">
                          {myActiveSummonTokens.length}
                        </span>
                      )}
                    </button>
                  )}
                </>
              )}

              <div className="ud-vtt-rail-divider h-px bg-slate-800 mx-1 my-0.5" />

              <button
                type="button"
                data-active={leftDockPanel === 'lobby_players' ? 'true' : 'false'}
                onClick={() => {
                  setSecretRequestOpen(false);
                  setLeftDockPanel((prev) =>
                    prev === 'lobby_players' ? null : 'lobby_players'
                  );
                }}
                title={t('vtt.lobbyPlayersTitle', 'Игроки в лобби ({n})').replace('{n}', membersList.length)}
                className={`ud-vtt-rail-btn relative w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                  leftDockPanel === 'lobby_players'
                    ? 'bg-amber-500/20 border border-amber-400/70 text-amber-300 shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-amber-300 border border-transparent'
                }`}
              >
                <Users className="w-4 h-4" />
                {membersList.length > 0 && (
                  <span className="ud-vtt-rail-badge absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-slate-950 border border-amber-400/50 text-[9px] font-mono font-bold text-amber-300 flex items-center justify-center leading-none">
                    {membersList.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                data-active={leftDockPanel === 'table_log' ? 'true' : 'false'}
                onClick={() => {
                  setSecretRequestOpen(false);
                  setHasUnreadLogs(false);
                  setLeftDockPanel((prev) =>
                    prev === 'table_log' ? null : 'table_log'
                  );
                }}
                title={t('vtt.logTitle', 'Лог стола и бросков')}
                className={`ud-vtt-rail-btn relative w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                  leftDockPanel === 'table_log'
                    ? 'bg-amber-500/20 border border-amber-400/70 text-amber-300 shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-amber-300 border border-transparent'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                {hasUnreadLogs && leftDockPanel !== 'table_log' && (
                  <span className="ud-weather-icon-dot absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)] animate-pulse" />
                )}
              </button>
            </div>

            {!isDmModeActive && leftDockPanel === 'summons' && hasAnySummonOption && (
              <div
                data-vtt-ui="true"
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                className="absolute left-[54px] sm:left-16 top-1/2 -translate-y-1/2 z-30 w-[calc(100vw-66px)] sm:w-[calc(100vw-88px)] max-w-[316px] max-h-[min(68dvh,calc(100%-108px))] pointer-events-auto"
              >
                <div className="ud-ornate relative w-full max-h-[68vh] flex flex-col bg-slate-950/95 backdrop-blur-xl rounded-2xl p-3.5 shadow-2xl text-slate-100 border border-amber-400/40 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2.5 shrink-0">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <SummonSigilIcon className="w-4 h-4" /> {t('vtt.summonsTitle', 'Призывы и питомцы')}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setLeftDockPanel(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
                    {hasSpiritualWeaponSpell && (
                      <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-900/90 border border-amber-500/35">
                        <div className="w-10 h-10 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                          <SpiritualWeaponVisual
                            form={mySpiritualWeaponToken?.weaponForm || 'halberd'}
                            color={mySpiritualWeaponToken?.color || '#fbbf24'}
                            preview
                            className="w-9 h-9"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-amber-200 truncate">
                            {t('vtt.swTitle', 'Духовное оружие')}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {mySpiritualWeaponToken ? t('vtt.swOnMap', 'Призвано на карту') : t('vtt.swSpellHint', 'Заклинание 2+ круга')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setLeftDockPanel(null);
                            if (mySpiritualWeaponToken) {
                              setSelectedMapTokenId(mySpiritualWeaponToken.id);
                            } else {
                              setSpiritualWeaponModalOpen(true);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-[10px] font-bold text-amber-200 shrink-0"
                        >
                          {mySpiritualWeaponToken ? t('vtt.open', 'Открыть') : t('vtt.summonBtn', 'Призвать')}
                        </button>
                      </div>
                    )}

                    {customSummons.map((tpl) => {
                      const vfx = getSummonVfxMeta(tpl.vfxTheme);
                      const activeCount = myActiveSummonTokens.filter(
                        (t) => t.summonKind === 'custom' && t.templateId === tpl.id
                      ).length;
                      return (
                        <div
                          key={tpl.id}
                          className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700"
                        >
                          <div
                            className="w-10 h-10 rounded-lg bg-slate-950 border overflow-hidden flex items-center justify-center shrink-0"
                            style={{ borderColor: `${vfx.hex}77` }}
                          >
                            {tpl.avatar ? (
                              <img
                                src={tpl.avatar}
                                alt={tpl.name}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <SummonSigilIcon className="w-4 h-4" style={{ color: vfx.hex }} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-100 truncate">
                              {tpl.name}
                              {activeCount > 0 && (
                                <span className="ml-1 text-[10px] font-mono text-amber-300">
                                  ×{activeCount}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {t('vtt.hpShort', 'ХП')} {tpl.hp} • {t('vtt.acShort', 'КД')} {tpl.ac} • {t(`summonVfx.${vfx.id}.short`, vfx.short)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSummonCustomPet(tpl)}
                            className="px-2.5 py-1.5 rounded-lg border text-[10px] font-bold shrink-0 transition-colors"
                            style={{
                              borderColor: `${vfx.hex}99`,
                              backgroundColor: `${vfx.hex}22`,
                              color: vfx.secondary
                            }}
                          >
                            {t('vtt.summonBtn', 'Призвать')}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {!isDmModeActive && secretRequestOpen && (
              <form
                data-vtt-ui="true"
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendPlayerRequest('secret', playerRequestText);
                }}
                className="absolute left-16 top-1/2 -translate-y-1/2 z-30 w-[calc(100vw-88px)] max-w-[310px] bg-slate-900/95 backdrop-blur-xl rounded-2xl p-3.5 shadow-2xl space-y-2.5 text-slate-100 border border-purple-400/50"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-purple-300">
                    <EyeOff className="w-3.5 h-3.5" /> {t('vtt.secretRequest', 'Скрытая заявка')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSecretRequestOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-[11px] text-slate-400 leading-snug">
                  {t('vtt.secretRequestDesc', 'Эту заявку в логе стола увидит только Мастер.')}
                </p>

                <textarea
                  rows={2}
                  autoFocus
                  placeholder={t('vtt.secretRequestPh', 'Опишите тайное действие для Мастера...')}
                  value={playerRequestText}
                  onChange={(e) => setPlayerRequestText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendPlayerRequest('secret', playerRequestText);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-purple-500/35 focus:border-purple-400 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none resize-none"
                />

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSecretRequestOpen(false)}
                    className="px-3 py-1.5 rounded-xl text-[11px] text-slate-400 hover:text-white"
                  >
                    {t('vtt.cancel', 'Отмена')}
                  </button>
                  <button
                    type="submit"
                    disabled={sendingRequest}
                    className="px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all disabled:opacity-50 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400 text-purple-200 shadow-lg shadow-purple-500/15"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{t('vtt.sendSecret', 'Отправить тайно')}</span>
                  </button>
                </div>
              </form>
            )}

            {leftDockPanel === 'lobby_players' && (
              <div
                data-vtt-ui="true"
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                className="absolute left-[54px] sm:left-16 top-1/2 -translate-y-1/2 z-30 w-[calc(100vw-66px)] sm:w-[calc(100vw-80px)] max-w-[368px] max-h-[min(68dvh,calc(100%-108px))]"
              >
                <div className="ud-ornate ud-lobby-panel max-h-[70vh] flex flex-col bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-2xl p-4 space-y-3 shadow-2xl text-slate-100">
                  {/* Заголовок без обрезания + кнопка закрытия */}
                  <div className="relative flex items-center justify-center shrink-0 pt-0.5">
                    <h3 className="ud-lobby-title flex items-center justify-center gap-2 w-full text-xs font-bold uppercase tracking-[0.12em] text-amber-300 px-7">
                      <Users className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="whitespace-nowrap">{t('vtt.lobbyPlayers', 'Игроки в лобби')}</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setLeftDockPanel(null)}
                      className="absolute right-0 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer"
                      title={t('vtt.close', 'Закрыть')}
                      aria-label={t('vtt.close', 'Закрыть')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Панель действий: Пригласить + управление лобби */}
                  <div className="ud-lobby-actions flex items-center justify-between gap-2 shrink-0 pb-2.5">
                    <button
                      type="button"
                      data-copied={lobbyInviteCopied ? 'true' : 'false'}
                      onClick={handleCopyLobbyInvite}
                      className="ud-invite-btn flex-1 px-3 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      title={t('vtt.copyInviteCode', 'Скопировать код приглашения в буфер обмена')}
                    >
                      {lobbyInviteCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('vtt.codeCopied', 'Код скопирован!')}</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('vtt.invitePlayers', 'Пригласить игроков')}</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleStepOutToMenu}
                        className="ud-lobby-icon-btn p-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
                        title={t('vtt.switchLobby', 'Сменить лобби')}
                        aria-label={t('vtt.switchLobby', 'Сменить лобби')}
                      >
                        <DoorOpen className="w-3.5 h-3.5" />
                      </button>
                      {isDmModeActive ? (
                        <button
                          type="button"
                          onClick={handleCloseRoom}
                          className="ud-lobby-icon-btn p-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/75 border border-rose-500/40 text-rose-300 transition-colors cursor-pointer"
                          title={t('vtt.closeLobbyAll', 'Закрыть лобби для всех')}
                          aria-label={t('vtt.closeLobbyAll', 'Закрыть лобби для всех')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleLeaveLobbyPermanently}
                          className="ud-lobby-icon-btn p-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-300 transition-colors cursor-pointer"
                          title={t('vtt.leaveLobby', 'Покинуть лобби')}
                          aria-label={t('vtt.leaveLobby', 'Покинуть лобби')}
                        >
                          <LogOut className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Плашка Мастера */}
                  <div className="ud-lobby-host-row flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[11px] text-slate-300 shrink-0">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Crown className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                      <span className="truncate">
                        {t('vtt.dmLabel', 'Мастер:')}{' '}
                        <strong className="text-slate-100 font-semibold">
                          {hostMemberEntry?.playerName || hostMemberEntry?.name || roomData.hostName || t('vtt.hostFallback', 'Ведущий')}
                        </strong>
                      </span>
                    </span>
                    <span
                      className={`flex items-center gap-1 text-[10px] font-medium shrink-0 ${
                        isHostOnline ? 'text-emerald-400' : 'text-slate-500'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isHostOnline ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.75)]' : 'bg-slate-600'
                        }`}
                      />
                      {isHostOnline ? t('vtt.online', 'онлайн') : t('vtt.offline', 'офлайн')}
                    </span>
                  </div>

                  {membersList.length === 0 ? (
                    <div className="ud-lobby-empty rounded-xl px-3 py-4 text-center space-y-1">
                      <Users className="w-6 h-6 mx-auto text-amber-400/45" />
                      <p className="text-xs text-slate-400">
                        {t('vtt.noPlayersYet', 'Игроки ещё не подключились')}
                      </p>
                      <p className="text-[10.5px] text-slate-500">
                        {t('vtt.inviteHint', 'Нажмите «Пригласить игроков», чтобы скопировать код')}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5 overflow-y-auto pr-0.5 ud-homm-scroll">
                      {membersList.map((m, idx) => {
                        const online = isMemberOnline(m);
                        const playerToken =
                          tokens.find(
                            (t) =>
                              t.ownerId === m.uid &&
                              t.type === 'player' &&
                              (!m.characterId || t.id === `player_${m.uid}_${m.characterId}`)
                          ) ||
                          tokens.find((t) => t.ownerId === m.uid && t.type === 'player') ||
                          null;
                        const primaryLabel = m.characterName || playerToken?.name || m.name || t('vtt.player', 'Игрок');
                        const secondaryLabel =
                          m.playerName && m.playerName !== primaryLabel ? m.playerName : '';
                        const isSelf = isOwnedByActor(m.uid);

                        return (
                          <div
                            key={m.uid || `${primaryLabel}_${idx}`}
                            data-self={isSelf ? 'true' : 'false'}
                            className={`ud-lobby-member-card flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-all ${
                              isSelf
                                ? 'bg-slate-950/90 border-sky-500/45'
                                : 'bg-slate-950/80 border-slate-800/90'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => playerToken && !isDmPreviewingMap && focusTokenOnMap(playerToken)}
                              disabled={!playerToken || isDmPreviewingMap}
                              title={
                                isDmPreviewingMap
                                  ? t('vtt.playerOnMap', 'Игрок находится на активной карте игроков')
                                  : playerToken
                                  ? t('vtt.showTokenOnMap', 'Показать токен на карте')
                                  : t('vtt.tokenNotOnMap', 'Токен ещё не на карте')
                              }
                              className={`flex items-center gap-2.5 min-w-0 flex-1 text-left ${
                                playerToken ? 'hover:opacity-90 cursor-pointer' : 'cursor-default'
                              }`}
                            >
                              <div className="ud-lobby-avatar relative w-8 h-8 rounded-full bg-slate-900 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                                {playerToken?.avatar ? (
                                  <img
                                    src={playerToken.avatar}
                                    alt={primaryLabel}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="text-[10px] font-bold text-amber-300 uppercase">
                                    {primaryLabel.slice(0, 2)}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5 min-w-0">
                                  {(playerToken?.isSpecial || (isSelf && activeChar?.isSpecial)) && (
                                    <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/45 text-[9px] font-bold uppercase tracking-wider text-purple-200 shrink-0">
                                      {t('vtt.specialBadge', 'Особый')}
                                    </span>
                                  )}
                                  <span className="truncate">{primaryLabel}</span>
                                  {isSelf && (
                                    <span className="text-[10px] font-normal text-sky-400 shrink-0">{t('vtt.youSuffix', '(вы)')}</span>
                                  )}
                                </div>
                                {secondaryLabel && (
                                  <div className="text-[10px] text-slate-400 truncate">
                                    {t('vtt.playerPrefix', 'Игрок:')} {secondaryLabel}
                                  </div>
                                )}
                              </div>
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`flex items-center gap-1 text-[10px] font-medium ${
                                  online ? 'text-emerald-400' : 'text-slate-500'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    online ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.75)]' : 'bg-slate-600'
                                  }`}
                                />
                                {online ? t('vtt.online', 'онлайн') : t('vtt.offline', 'офлайн')}
                              </span>
                              {isDmModeActive && (
                                <button
                                  type="button"
                                  onClick={() => removeLobbyMember(m.uid)}
                                  className="p-0.5 rounded text-slate-600 hover:text-rose-400 transition-colors cursor-pointer"
                                  title={t('vtt.removeMember', 'Убрать игрока из списка')}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {!isRoomDM && activeChar && !hasActiveCharToken && (
                    <button
                      type="button"
                      onClick={() => spawnMyActiveToken()}
                      className="w-full py-1.5 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-bold transition-colors shrink-0 cursor-pointer"
                    >
                      {t('vtt.placeCharOnMap', 'Выставить «{name}» на карту').replace('{name}', activeChar.name)}
                    </button>
                  )}

                  {isRoomDM && (characters.length > 0 || activeChar) && (
                    <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5 shrink-0">
                      <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-amber-300/85">
                        {t('vtt.myCharacters', 'Мои персонажи')}
                      </div>
                      <div className="space-y-1 max-h-36 overflow-y-auto pr-0.5 ud-homm-scroll">
                        {(characters.length > 0 ? characters : [activeChar]).filter(Boolean).map((char) => {
                          const existingTok = tokens.find(
                            (t) =>
                              t.type === 'player' &&
                              (t.id === `player_${actorUid}_${char.id}` ||
                                (user?.uid && t.id === `player_${user.uid}_${char.id}`))
                          );
                          return (
                            <div
                              key={char.id}
                              className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800/90"
                            >
                              <button
                                type="button"
                                onClick={() => existingTok && focusTokenOnMap(existingTok)}
                                disabled={!existingTok}
                                className={`flex items-center gap-2 min-w-0 flex-1 text-left ${
                                  existingTok ? 'cursor-pointer hover:opacity-90' : 'cursor-default'
                                }`}
                                title={existingTok ? t('vtt.showTokenOnMap', 'Показать токен на карте') : char.name}
                              >
                                <div className="w-6 h-6 rounded-full bg-slate-900 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                                  {char.avatar ? (
                                    <img
                                      src={char.avatar}
                                      alt={char.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <span className="text-[9px] font-bold text-amber-300 uppercase">
                                      {(char.name || t('vtt.defaultPlayerInitial', 'П')).slice(0, 2)}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {char.isSpecial && (
                                    <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/45 text-[9px] font-bold uppercase tracking-wider text-purple-200 shrink-0">
                                      {t('vtt.specialBadge', 'Особый')}
                                    </span>
                                  )}
                                  <span className="text-xs font-semibold text-slate-100 truncate">
                                    {char.name || t('vtt.characterDefault', 'Персонаж')}
                                  </span>
                                </div>
                              </button>
                              {existingTok ? (
                                <span className="text-[10px] font-semibold text-emerald-400 shrink-0 px-1.5">
                                  {t('vtt.onMap', 'На карте')}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => spawnMyActiveToken(char)}
                                  className="px-2 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-[10.5px] font-bold transition-colors shrink-0 cursor-pointer"
                                >
                                  {t('vtt.toMap', 'На карту')}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {leftDockPanel === 'table_log' && (
              <div
                data-vtt-ui="true"
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                className="ud-modal-polish absolute left-[54px] sm:left-16 top-1/2 -translate-y-1/2 z-30 w-[calc(100vw-66px)] sm:w-[calc(100vw-80px)] max-w-[368px] max-h-[min(68dvh,calc(100%-108px))] flex flex-col bg-slate-950/92 backdrop-blur-2xl border border-amber-400/30 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.85),0_0_30px_rgba(245,158,11,0.08)] overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-amber-500/10 via-slate-900/60 to-transparent border-b border-amber-200/15 shrink-0">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.45)] shrink-0" />
                    <h3 className="text-[11px] font-serif font-bold uppercase tracking-wider text-amber-300">
                      {t('vtt.logTitle', 'Лог стола и бросков')}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1">
                    {visibleRoomLogs.length > 0 && (
                      <button
                        type="button"
                        disabled={clearingLogs}
                        onClick={handleClearRoomLogs}
                        className="px-2 py-1 rounded-lg text-[10px] font-serif font-semibold text-slate-400 hover:text-rose-300 hover:bg-rose-950/50 transition-colors flex items-center gap-1 disabled:opacity-50"
                        title={t('vtt.clearLogTitle', 'Очистить лог стола и бросков')}
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{t('vtt.clear', 'Очистить')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setLeftDockPanel(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-slate-800/70 transition-colors"
                      title={t('vtt.hideLog', 'Скрыть лог')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="overflow-y-auto p-3 space-y-2">
                  {visibleRoomLogs.length === 0 ? (
                    <p className="text-xs text-slate-500 italic px-1 py-1">
                      {t('vtt.logEmpty', 'Броски участников появятся здесь...')}
                    </p>
                  ) : (
                    [...visibleRoomLogs].reverse().map((log, idx) => {
                      const isLatest = idx === 0;
                      const timeStr = log.timestamp
                        ? new Date(log.timestamp).toLocaleTimeString(
                            language === 'en' ? 'en-US' : language === 'uk' ? 'uk-UA' : 'ru-RU',
                            {
                              hour: '2-digit',
                              minute: '2-digit'
                            }
                          )
                        : '';

                      if (log.type === 'secret_request') {
                        return (
                          <div
                            key={log.id}
                            className="relative p-2.5 rounded-xl border transition-all overflow-hidden bg-gradient-to-r from-purple-950/75 via-fuchsia-950/45 to-slate-950/85 border-purple-400/50 shadow-[0_0_16px_rgba(168,85,247,0.14)]"
                          >
                            <div
                              aria-hidden="true"
                              className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.75)]"
                            />
                            <div className="pl-2 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <EyeOff className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                                  <span className="font-serif font-bold text-xs text-purple-100 truncate">
                                    {log.roller}
                                  </span>
                                  {timeStr && (
                                    <span className="text-[10px] font-mono tabular-nums text-purple-300/65 shrink-0">
                                      {timeStr}
                                    </span>
                                  )}
                                </div>
                                <span className="px-1.5 py-0.5 rounded-md bg-purple-500/20 border border-purple-400/45 text-[9px] font-serif font-bold uppercase tracking-wider text-purple-200 shrink-0">
                                  {t('vtt.secretRequest', 'Скрытая заявка')}
                                </span>
                              </div>
                              <div className="text-[11px] text-purple-100/95 leading-snug whitespace-pre-wrap break-words">
                                {log.label}
                              </div>
                            </div>
                          </div>
                        );
                      }

                      if (log.type === 'action_request') {
                        return (
                          <div
                            key={log.id}
                            className="relative p-2.5 rounded-xl border transition-all overflow-hidden bg-gradient-to-r from-amber-500/14 via-slate-900/75 to-slate-950/85 border-amber-400/45 shadow-[0_0_16px_rgba(245,158,11,0.1)]"
                          >
                            <div
                              aria-hidden="true"
                              className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.65)]"
                            />
                            <div className="pl-2 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Hand className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                  <span className="font-serif font-bold text-xs text-amber-100 truncate">
                                    {log.roller}
                                  </span>
                                  {timeStr && (
                                    <span className="text-[10px] font-mono tabular-nums text-amber-200/60 shrink-0">
                                      {timeStr}
                                    </span>
                                  )}
                                </div>
                                <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/45 text-[9px] font-serif font-bold uppercase tracking-wider text-amber-200 shrink-0">
                                  {t('vtt.requestBadge', 'Заявка')}
                                </span>
                              </div>
                              <div className="text-[11px] text-amber-50/95 leading-snug whitespace-pre-wrap break-words">
                                {log.label}
                              </div>
                            </div>
                          </div>
                        );
                      }

                      const hasRolls = Array.isArray(log.rolls) && log.rolls.length > 0;
                      const hasBreakdown = Array.isArray(log.damageBreakdown) && log.damageBreakdown.length > 0;
                      const hasTotal = log.total !== null && log.total !== undefined;

                      return (
                        <div
                          key={log.id}
                          className={`relative p-2.5 rounded-xl border transition-all overflow-hidden ${
                            log.isCrit
                              ? 'bg-gradient-to-r from-emerald-950/65 via-slate-900/75 to-slate-950/80 border-emerald-400/45 shadow-[0_0_16px_rgba(16,185,129,0.12)]'
                              : log.isFumble
                              ? 'bg-gradient-to-r from-rose-950/65 via-slate-900/75 to-slate-950/80 border-rose-400/45 shadow-[0_0_16px_rgba(244,63,94,0.12)]'
                              : isLatest
                              ? 'bg-gradient-to-r from-amber-500/12 via-slate-900/75 to-slate-950/80 border-amber-300/35 shadow-[0_0_16px_rgba(245,158,11,0.08)]'
                              : 'bg-slate-900/55 border-slate-800/85 hover:border-amber-200/25'
                          }`}
                        >
                          <div
                            aria-hidden="true"
                            className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full ${
                              log.isCrit
                                ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]'
                                : log.isFumble
                                ? 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.7)]'
                                : isLatest
                                ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]'
                                : 'bg-slate-700'
                            }`}
                          />

                          <div className="flex items-center justify-between gap-3 pl-2">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-serif font-bold text-xs text-slate-100 truncate">
                                  {log.roller}
                                </span>
                                {timeStr && (
                                  <span className="text-[10px] font-mono tabular-nums text-slate-500 shrink-0">
                                    {timeStr}
                                  </span>
                                )}
                              </div>

                              {log.label && (
                                <div className="text-[11px] text-slate-300/90 leading-snug break-words">
                                  {log.label}
                                </div>
                              )}

                              {hasBreakdown ? (
                                <div className="space-y-1 pt-0.5">
                                  {log.damageBreakdown.map((seg, segIdx) => {
                                    const segStyle = getBreakdownSegmentStyle(seg.label, seg.category);
                                    const segRolls = Array.isArray(seg.rolls) ? seg.rolls : [];
                                    return (
                                      <div
                                        key={`${log.id}_seg_${segIdx}`}
                                        className="flex items-center justify-between gap-1.5 rounded-lg bg-slate-950/65 border border-slate-800/80 px-1.5 py-1"
                                      >
                                        <div className="flex flex-wrap items-center gap-1 min-w-0">
                                          <span
                                            className={`px-1.5 py-0.5 rounded border text-[9px] font-serif font-bold leading-none shrink-0 ${segStyle.badge}`}
                                          >
                                            {seg.label}
                                          </span>
                                          {seg.formula && (
                                            <span className="text-[9px] font-mono text-slate-400">
                                              {seg.formula}
                                            </span>
                                          )}
                                          {segRolls.slice(0, 6).map((val, rollIdx) => (
                                            <span
                                              key={`${log.id}_${segIdx}_${rollIdx}`}
                                              className="px-1 py-0.5 rounded bg-slate-900 border border-slate-700/80 font-mono tabular-nums text-[10px] font-bold leading-none text-slate-100"
                                            >
                                              {val}
                                            </span>
                                          ))}
                                          {segRolls.length > 6 && (
                                            <span className="text-[9px] font-mono text-slate-400">
                                              +{segRolls.length - 6}
                                            </span>
                                          )}
                                          {seg.modifier !== 0 && segRolls.length > 0 && (
                                            <span
                                              className={`text-[10px] font-mono tabular-nums font-bold ${
                                                seg.modifier > 0
                                                  ? 'text-emerald-300/90'
                                                  : 'text-rose-300/90'
                                              }`}
                                            >
                                              {formatMod(seg.modifier)}
                                            </span>
                                          )}
                                        </div>
                                        <span
                                          className={`text-[11px] font-mono tabular-nums font-extrabold shrink-0 ${segStyle.total}`}
                                        >
                                          = {seg.total}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                (log.formula || hasRolls || (log.modifier !== undefined && log.modifier !== 0)) && (
                                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                    {log.formula && (
                                      <span className="text-[10px] font-mono text-slate-400 mr-0.5">
                                        {log.formula}
                                      </span>
                                    )}
                                    {hasRolls &&
                                      log.rolls.slice(0, 8).map((val, rollIdx) => (
                                        <span
                                          key={`${log.id}_${rollIdx}`}
                                          className={`px-1.5 py-0.5 rounded-md border font-mono tabular-nums text-[10px] font-bold leading-none ${
                                            log.isCrit && val === 20
                                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                              : log.isFumble && val === 1
                                              ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                                              : 'bg-slate-950/85 border-slate-700/80 text-slate-200'
                                          }`}
                                        >
                                          {val}
                                        </span>
                                      ))}
                                    {hasRolls && log.rolls.length > 8 && (
                                      <span className="text-[10px] font-mono text-slate-400">
                                        +{log.rolls.length - 8}
                                      </span>
                                    )}
                                    {typeof log.modifier === 'number' && log.modifier !== 0 && (
                                      <span
                                        className={`text-[10px] font-mono tabular-nums font-bold px-1 ${
                                          log.modifier > 0
                                            ? 'text-emerald-300/90'
                                            : 'text-rose-300/90'
                                        }`}
                                      >
                                        {formatMod(log.modifier)}
                                      </span>
                                    )}
                                  </div>
                                )
                              )}
                            </div>

                            {hasTotal && (
                              <div
                                className={`min-w-[46px] px-2.5 py-1.5 rounded-xl border flex flex-col items-center justify-center shrink-0 ${
                                  log.isCrit
                                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.2)]'
                                    : log.isFumble
                                    ? 'bg-rose-500/15 border-rose-400/50 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.2)]'
                                    : isLatest
                                    ? 'bg-amber-500/15 border-amber-400/45 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                                    : 'bg-slate-950/80 border-slate-700/80 text-amber-300/90'
                                }`}
                              >
                                <span className="font-mono tabular-nums font-extrabold text-base leading-none">
                                  {log.total}
                                </span>
                                {(log.isCrit || log.isFumble) && (
                                  <span className="text-[9px] font-serif font-bold uppercase tracking-wider mt-0.5 leading-none">
                                    {log.isCrit ? t('vtt.crit', 'Крит') : t('vtt.fumble', 'Провал')}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Всплывающие настройки карты (Мастер) */}
            {isDmModeActive && (
              <>
                {leftDockPanel === 'map_settings' && (
                  <div
                    data-vtt-ui="true"
                    onMouseDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    className="ud-modal-polish absolute left-[54px] sm:left-16 top-1/2 -translate-y-1/2 z-30 w-[calc(100vw-66px)] sm:w-[calc(100vw-80px)] max-w-[348px] max-h-[min(68dvh,calc(100%-108px))] flex flex-col bg-slate-900/95 backdrop-blur-xl border border-amber-500/30 rounded-2xl shadow-2xl overflow-hidden text-slate-100"
                  >
                    <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-amber-500/20 shrink-0">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
                        <Settings className="w-3.5 h-3.5 text-amber-300" /> {t('vtt.mapAndGrid', 'Карта и сетка')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setLeftDockPanel(null)}
                        className="p-1 rounded-lg text-slate-400 hover:text-amber-200 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1 px-2 py-1.5 border-b border-amber-500/15 shrink-0">
                      {[
                        { id: 'maps', label: t('vtt.tabMap', 'Карта'), icon: ImageIcon },
                        { id: 'grid', label: t('vtt.tabGrid', 'Сетка'), icon: Grid }
                      ].map((tabItem) => {
                        const TabIcon = tabItem.icon;
                        const active = mapSettingsTab === tabItem.id;
                        return (
                          <button
                            key={tabItem.id}
                            type="button"
                            onClick={() => setMapSettingsTab(tabItem.id)}
                            className={`px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              active
                                ? 'bg-amber-500/15 border border-amber-400/45 text-amber-200'
                                : 'text-slate-400 hover:text-slate-200 border border-transparent'
                            }`}
                          >
                            <TabIcon className="w-3.5 h-3.5" />
                            <span>{tabItem.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="p-3 space-y-3 overflow-y-auto">
                      {mapSettingsTab === 'maps' && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                              {t('vtt.lobbyMaps', 'Карты лобби ({n})').replace('{n}', mapsList.length)}
                            </div>
                            <label
                              title={t('vtt.uploadMapDevice', 'Загрузить новую карту с устройства')}
                              className="w-7 h-7 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                            >
                              <Plus className="w-4 h-4" />
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleMapFileUpload}
                                className="hidden"
                              />
                            </label>
                          </div>

                          {mapsList.length > 0 ? (
                            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                              {mapsList.map((m, idx) => {
                                const isDmViewing = viewedMapId === m.id;
                                const isLiveForPlayers = playersMapId === m.id;
                                const isEditingThisMap = editingMapId === m.id;
                                return (
                                  <div
                                    key={m.id || idx}
                                    className={`flex items-center justify-between gap-1.5 rounded-xl border px-2 py-1.5 transition-all ${
                                      isDmViewing
                                        ? isLiveForPlayers
                                          ? 'bg-emerald-500/12 border-emerald-500/45 text-emerald-100'
                                          : 'bg-amber-500/12 border-amber-400/45 text-amber-100'
                                        : isLiveForPlayers
                                        ? 'bg-amber-500/8 border-amber-500/30 text-amber-200'
                                        : 'bg-transparent border-amber-500/12 text-slate-300 hover:border-amber-500/30'
                                    }`}
                                  >
                                    {isEditingThisMap ? (
                                      <form
                                        onSubmit={(e) => {
                                          e.preventDefault();
                                          handleRenameSavedMap(m.id);
                                        }}
                                        className="flex items-center gap-1.5 flex-1 min-w-0"
                                      >
                                        {m.image ? (
                                          <img
                                            src={m.image}
                                            alt={m.title}
                                            className="w-8 h-8 rounded-lg object-cover border border-slate-700 shrink-0"
                                          />
                                        ) : (
                                          <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                                            <ImageIcon className="w-4 h-4 text-slate-500" />
                                          </div>
                                        )}
                                        <input
                                          type="text"
                                          autoFocus
                                          value={editingMapTitle}
                                          onChange={(e) => setEditingMapTitle(e.target.value)}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Escape') {
                                              e.stopPropagation();
                                              setEditingMapId(null);
                                              setEditingMapTitle('');
                                            }
                                          }}
                                          placeholder={t('vtt.mapNamePh', 'Название карты...')}
                                          className="min-w-0 flex-1 px-2 py-1 rounded-lg bg-slate-950 border border-amber-500/60 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                                        />
                                        <button
                                          type="submit"
                                          title={t('vtt.saveTitle', 'Сохранить название')}
                                          className="p-1 rounded-lg text-emerald-400 hover:bg-emerald-500/15 shrink-0"
                                        >
                                          <Check className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingMapId(null);
                                            setEditingMapTitle('');
                                          }}
                                          title={t('vtt.cancel', 'Отмена')}
                                          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 shrink-0"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </form>
                                    ) : (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => handlePreviewSavedMap(m)}
                                          className="flex items-center gap-2 text-left min-w-0 flex-1"
                                          title={t('vtt.openForPrep', 'Открыть карту для подготовки (игроки останутся на своей карте)')}
                                        >
                                          {m.image ? (
                                            <img
                                              src={m.image}
                                              alt={m.title}
                                              className="w-8 h-8 rounded-lg object-cover border border-slate-700 shrink-0"
                                            />
                                          ) : (
                                            <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                                              <ImageIcon className="w-4 h-4 text-slate-500" />
                                            </div>
                                          )}
                                          <div className="min-w-0">
                                            <div className="text-xs font-bold truncate">{m.title}</div>
                                            <div className="text-[10px] opacity-85 truncate">
                                              {isLiveForPlayers && isDmViewing
                                                ? t('vtt.mapVisPlayersHere', 'Видна игрокам • Вы здесь')
                                                : isLiveForPlayers
                                                ? t('vtt.mapVisPlayersNow', 'Сейчас у игроков')
                                                : isDmViewing
                                                ? t('vtt.mapVisDmPreview', 'Предпросмотр Мастера')
                                                : t('vtt.mapVisHidden', 'Скрыта от игроков')}
                                            </div>
                                          </div>
                                        </button>
                                        {!isLiveForPlayers ? (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handlePublishMapToPlayers(m);
                                            }}
                                            className="p-1 rounded-lg text-slate-400 hover:text-emerald-300 hover:bg-slate-900 shrink-0"
                                            title={t('vtt.switchPlayersMap', 'Переключить всех игроков на эту карту')}
                                          >
                                            <Eye className="w-3.5 h-3.5" />
                                          </button>
                                        ) : (
                                          <span
                                            className="px-1.5 py-0.5 rounded-md bg-emerald-950/90 border border-emerald-500/40 text-[9px] font-bold text-emerald-300 shrink-0"
                                            title={t('vtt.mapOpenPlayers', 'Эта карта сейчас открыта для игроков')}
                                          >
                                            {t('vtt.atPlayers', 'У игроков')}
                                          </span>
                                        )}
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setEditingMapId(m.id);
                                            setEditingMapTitle(m.title || '');
                                          }}
                                          className="p-1 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-900 shrink-0"
                                          title={t('vtt.editMapName', 'Изменить название карты')}
                                        >
                                          <Pencil className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteSavedMap(m.id)}
                                          className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900 shrink-0"
                                          title={t('vtt.deleteMap', 'Удалить карту')}
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-500 pt-1">
                              {t('vtt.noMapsHint', 'Нажмите «+», чтобы загрузить карту с устройства.')}
                            </p>
                          )}
                        </div>
                      )}

                      {mapSettingsTab === 'grid' && (
                        <div className="space-y-3.5">
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => updateActiveMapSettings({ gridEnabled: !activeGridEnabled })}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                activeGridEnabled
                                  ? 'bg-emerald-950/45 border-emerald-500/40 text-emerald-300'
                                  : 'bg-transparent border-slate-700/60 text-slate-400 hover:border-amber-500/35'
                              }`}
                            >
                              {t('vtt.gridLabel', 'Сетка:')} {activeGridEnabled ? t('vtt.on', 'Вкл') : t('vtt.hidden', 'Скрыта')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSnapToGrid(!snapToGrid)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                snapToGrid
                                  ? 'bg-emerald-950/45 border-emerald-500/40 text-emerald-300'
                                  : 'bg-transparent border-slate-700/60 text-slate-400 hover:border-amber-500/35'
                              }`}
                            >
                              {t('vtt.magnetLabel', 'Магнит:')} {snapToGrid ? t('vtt.on', 'Вкл') : t('vtt.off', 'Выкл')}
                            </button>
                          </div>

                          <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/25 to-transparent" />

                          {/* Cell size (unboxed) */}
                          <div className="space-y-1.5 py-0.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-slate-300">{t('vtt.cellSize', 'Размер клетки')}</span>
                              <span className="font-mono font-bold text-amber-300">
                                {activeGridSize} px
                              </span>
                            </div>
                            <input
                              type="range"
                              min={20}
                              max={160}
                              step={1}
                              value={activeGridSize}
                              onChange={(e) =>
                                updateActiveMapSettings({ gridSize: parseInt(e.target.value, 10) })
                              }
                              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                            />
                          </div>

                          <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/25 to-transparent" />

                          {/* X / Y offset (unboxed) */}
                          <div className="grid grid-cols-2 gap-4 py-0.5">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10.5px]">
                                <span className="text-slate-300">{t('vtt.offsetX', 'Сдвиг X')}</span>
                                <button
                                  type="button"
                                  onClick={() => updateActiveMapSettings({ gridOffsetX: 0 })}
                                  className="font-mono font-bold text-amber-300 hover:underline cursor-pointer"
                                  title={t('vtt.resetZero', 'Сбросить на 0')}
                                >
                                  {activeGridOffsetX}
                                </button>
                              </div>
                              <input
                                type="range"
                                min={-150}
                                max={150}
                                step={1}
                                value={activeGridOffsetX}
                                onChange={(e) =>
                                  updateActiveMapSettings({ gridOffsetX: parseInt(e.target.value, 10) })
                                }
                                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                              />
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10.5px]">
                                <span className="text-slate-300">{t('vtt.offsetY', 'Сдвиг Y')}</span>
                                <button
                                  type="button"
                                  onClick={() => updateActiveMapSettings({ gridOffsetY: 0 })}
                                  className="font-mono font-bold text-amber-300 hover:underline cursor-pointer"
                                  title={t('vtt.resetZero', 'Сбросить на 0')}
                                >
                                  {activeGridOffsetY}
                                </button>
                              </div>
                              <input
                                type="range"
                                min={-150}
                                max={150}
                                step={1}
                                value={activeGridOffsetY}
                                onChange={(e) =>
                                  updateActiveMapSettings({ gridOffsetY: parseInt(e.target.value, 10) })
                                }
                                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                              />
                            </div>
                          </div>

                          <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/25 to-transparent" />

                          {/* Color & opacity (unboxed) */}
                          <div className="space-y-2 py-0.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-slate-300">{t('vtt.colorAndOpacity', 'Цвет и прозрачность')}</span>
                              <span className="font-mono font-bold text-amber-300">
                                {Math.round(activeGridOpacity * 100)}%
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {[
                                { label: t('vtt.colorGold', 'Золотой'), hex: '#f59e0b' },
                                { label: t('vtt.colorWhite', 'Белый'), hex: '#f8fafc' },
                                { label: t('vtt.colorBlack', 'Чёрный'), hex: '#020617' },
                                { label: t('vtt.colorSky', 'Небесный'), hex: '#38bdf8' },
                                { label: t('vtt.colorEmerald', 'Изумрудный'), hex: '#10b981' },
                                { label: t('vtt.colorCrimson', 'Алый'), hex: '#ef4444' },
                                { label: t('vtt.colorBronze', 'Бронзовый'), hex: '#a88b68' }
                              ].map((presetColor) => {
                                const active = activeGridColor.toLowerCase() === presetColor.hex;
                                return (
                                  <button
                                    key={presetColor.hex}
                                    type="button"
                                    title={presetColor.label}
                                    onClick={() =>
                                      updateActiveMapSettings({ gridColor: presetColor.hex })
                                    }
                                    style={{ backgroundColor: presetColor.hex }}
                                    className={`w-5 h-5 rounded-full border transition-colors cursor-pointer ${
                                      active
                                        ? 'border-white ring-2 ring-amber-400/70'
                                        : 'border-slate-600 hover:border-amber-300/70'
                                    }`}
                                  />
                                );
                              })}
                              <label
                                title={t('vtt.customRgb', 'Свой RGB-цвет')}
                                className="ml-auto px-2 py-0.5 rounded-lg bg-transparent hover:bg-amber-500/10 border border-amber-500/25 text-[10px] font-semibold text-slate-300 flex items-center gap-1 cursor-pointer"
                              >
                                <span>RGB</span>
                                <input
                                  type="color"
                                  value={activeGridColor}
                                  onChange={(e) =>
                                    updateActiveMapSettings({ gridColor: e.target.value })
                                  }
                                  className="w-4 h-4 rounded-full bg-transparent border-0 p-0 cursor-pointer"
                                />
                              </label>
                            </div>
                            <input
                              type="range"
                              min={5}
                              max={100}
                              step={5}
                              value={Math.round(activeGridOpacity * 100)}
                              onChange={(e) =>
                                updateActiveMapSettings({
                                  gridOpacity: parseInt(e.target.value, 10) / 100
                                })
                              }
                              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {leftDockPanel === 'weather' && (
                  <VttWeatherControls
                    weatherConfig={activeWeatherConfig}
                    onUpdateWeather={commitWeatherUpdate}
                    onClearAllWeather={handleClearAllWeather}
                    activeWeatherTab={weatherSubTab}
                    setActiveWeatherTab={setWeatherSubTab}
                    onCloseDock={() => {
                      setLeftDockPanel(null);
                    }}
                    weatherSoundEnabled={weatherSoundEnabled}
                    onToggleWeatherSound={() => {
                      const next = !weatherSoundEnabled;
                      setWeatherSoundEnabled(next);
                      if (next) {
                        ensureWeatherAudioContext();
                      }
                    }}
                    weatherSoundVolume={weatherSoundVolume}
                    onChangeWeatherSoundVolume={(nextVol) => {
                      const clamped = Math.max(0, Math.min(1, Number(nextVol) || 0));
                      setWeatherSoundVolume(clamped);
                      if (clamped > 0 && !weatherSoundEnabled) {
                        setWeatherSoundEnabled(true);
                        ensureWeatherAudioContext();
                      }
                    }}
                  />
                )}

                {wallsPanelOpen && (
                  <WallsControlPanel
                    fogState={activeFogState}
                    wallTool={wallTool}
                    setWallTool={(nextTool) => {
                      setWallTool(nextTool);
                      setWallAnchorNorm(null);
                      setHoveredWallId(null);
                    }}
                    snapWallsToGrid={snapWallsToGrid}
                    setSnapWallsToGrid={setSnapWallsToGrid}
                    showWallsOverlay={showWallsOverlay}
                    setShowWallsOverlay={setShowWallsOverlay}
                    onToggleDynamicVision={handleToggleDynamicVision}
                    onChangeVisionRange={handleChangeVisionRange}
                    onUndoWall={handleUndoWall}
                    onClearWalls={handleClearWalls}
                    onFinishChain={() => setWallAnchorNorm(null)}
                    hasActiveChain={Boolean(wallAnchorNorm)}
                    onClose={() => {
                      setWallsPanelOpen(false);
                      setWallAnchorNorm(null);
                      setWallCursorNorm(null);
                      setHoveredWallId(null);
                    }}
                  />
                )}
              </>
            )}

            {/* Правая карточка характеристик врага для Мастера при клике по токену на карте */}
            {isRoomDM && selectedEnemyMapToken && (
              <VttEnemyInspector
                et={selectedEnemyMapToken}
                sb={selectedEnemyStatblock}
                bestiaryEntries={bestiaryEntries}
                isCombatActive={isCombatActive}
                roomCode={roomCode}
                expandedEnemySpellId={expandedEnemySpellId}
                setExpandedEnemySpellId={setExpandedEnemySpellId}
                updateToken={updateToken}
                deleteToken={deleteToken}
                setSelectedMapTokenId={setSelectedMapTokenId}
                buildMonsterStatblockSnapshot={buildMonsterStatblockSnapshot}
                showToast={showToast}
                onRoll={onRoll}
              />
            )}

            {/* Правая карточка управления «Духовным оружием» при клике по токену */}
            {selectedSummonMapToken && (() => {
              const sw = selectedSummonMapToken;
              const swColorMeta = getSpiritualWeaponColorMeta(sw.color);
              const swFormMeta =
                SPIRITUAL_WEAPON_FORMS.find((f) => f.id === sw.weaponForm) ||
                SPIRITUAL_WEAPON_FORMS[0];
              const atkBonus = Number(sw.attackBonus ?? swAttackBonus);
              const abMod = Number(sw.abilityMod ?? swAbilityMod);
              const dmgDice = sw.damageDice || getSpiritualWeaponDamageDice(sw.slotLevel || 2);
              const dmgFormula = `${dmgDice}${abMod !== 0 ? formatMod(abMod) : ''}`;
              const isJustSummoning = swAnimTick - (Number(sw.summonedAt) || 0) < 1500;
              const isJustAttacking = swAnimTick - (Number(sw.attackedAt) || 0) < 580;

              return (
                <div
                  data-vtt-ui="true"
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  className={`absolute top-14 xl:top-3 right-3 ${
                    isCombatActive ? 'bottom-[120px]' : 'bottom-3'
                  } z-30 w-[calc(100vw-24px)] max-w-[308px] pointer-events-auto`}
                >
                  <aside
                    className="ud-ornate relative w-full max-h-full flex flex-col bg-slate-950/95 backdrop-blur-xl border rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.82)] text-slate-100 overflow-hidden"
                    style={{ borderColor: `${swColorMeta.hex}77` }}
                  >
                    <div className="flex items-start gap-3 p-3 border-b border-slate-800/90 bg-slate-900/75 shrink-0">
                      <div className="w-14 h-14 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                        <SpiritualWeaponVisual
                          key={`panel_${sw.id}_${sw.summonedAt || 0}_${sw.attackedAt || 0}`}
                          form={sw.weaponForm || 'halberd'}
                          color={sw.color || '#fbbf24'}
                          isSummoning={isJustSummoning}
                          isAttacking={isJustAttacking}
                          preview
                          className="w-12 h-12"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3
                          className="text-sm font-extrabold leading-tight truncate"
                          style={{ color: swColorMeta.core }}
                        >
                          {sw.name || t('vtt.swTitle', 'Духовное оружие')}
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                          {t(`spiritual.form.${swFormMeta.id}.label`, swFormMeta.label)} • {sw.slotLevel || 2} {t('vtt.levelSuffix', 'круг')}
                        </p>
                        {sw.ownerName && (
                          <p className="text-[10px] text-slate-500 truncate">
                            {t('vtt.summonerPrefix', 'Призыватель:')} {sw.ownerName}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedMapTokenId(null)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors shrink-0"
                        title={t('vtt.close', 'Закрыть')}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const ts = getNowTimestamp();
                            updateToken(sw.id, { attackedAt: ts });
                            setSwAnimTick(ts);
                            onRoll?.(
                              t('vtt.swAttackLabel', '{name} — Атака').replace('{name}', sw.name || t('vtt.swTitle', 'Духовное оружие')),
                              `1d20${formatMod(atkBonus)}`
                            );
                          }}
                          className="py-2 px-2 rounded-xl border bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/60 text-amber-200 font-mono text-xs font-extrabold flex flex-col items-center gap-0.5 transition-colors"
                        >
                          <span className="font-sans text-[10px] uppercase tracking-wider text-amber-300/85">
                            {t('vtt.attack', 'Атака')}
                          </span>
                          <span>1d20{formatMod(atkBonus)}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onRoll?.(
                              t('vtt.swDamageLabel', '{name} — Урон (силовое поле)').replace('{name}', sw.name || t('vtt.swTitle', 'Духовное оружие')),
                              dmgFormula
                            )
                          }
                          className="py-2 px-2 rounded-xl border bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/60 text-sky-200 font-mono text-xs font-extrabold flex flex-col items-center gap-0.5 transition-colors"
                        >
                          <span className="font-sans text-[10px] uppercase tracking-wider text-sky-300/85">
                            {t('vtt.damageForce', 'Урон (поле)')}
                          </span>
                          <span>{dmgFormula}</span>
                        </button>
                      </div>

                      <div className="text-[10px] text-slate-400 bg-slate-900/70 border border-slate-800 rounded-xl px-2.5 py-1.5 flex items-center justify-between">
                        <span>{t('vtt.swMoveBonus', 'Перемещение (бон. действ.)')}</span>
                        <span className="font-mono font-bold text-slate-200">20 {t('vtt.ft', 'фт.')}</span>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {t('vtt.changeForm', 'Сменить форму')}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {SPIRITUAL_WEAPON_FORMS.map((wf) => {
                            const active = (sw.weaponForm || 'halberd') === wf.id;
                            return (
                              <button
                                key={wf.id}
                                type="button"
                                onClick={() => updateToken(sw.id, { weaponForm: wf.id })}
                                className={`py-1.5 px-1 rounded-lg border flex flex-col items-center gap-0.5 transition-all ${
                                  active
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200'
                                }`}
                                style={
                                  active ? { borderColor: swColorMeta.hex } : undefined
                                }
                              >
                                <div className="w-7 h-7 flex items-center justify-center">
                                  <SpiritualWeaponVisual
                                    form={wf.id}
                                    color={active ? swColorMeta.hex : '#94a3b8'}
                                    preview
                                  />
                                </div>
                                <span className="text-[9px] font-semibold leading-none">
                                  {t(`spiritual.form.${wf.id}.short`, wf.short)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {t('vtt.energyColor', 'Цвет энергии')}
                        </div>
                        <div className="flex items-center gap-2">
                          {SPIRITUAL_WEAPON_COLORS.map((c) => {
                            const active = (sw.color || '#fbbf24') === c.hex;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                title={t(`spiritual.color.${c.id}`, c.label)}
                                onClick={() => updateToken(sw.id, { color: c.hex })}
                                style={{
                                  backgroundColor: c.hex,
                                  boxShadow: active
                                    ? `0 0 0 2px #020617, 0 0 0 3.5px ${c.hex}`
                                    : undefined
                                }}
                                className={`w-6 h-6 rounded-full transition-transform ${
                                  active ? 'scale-110' : 'opacity-80 hover:opacity-100'
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            const ts = getNowTimestamp();
                            updateToken(sw.id, { summonedAt: ts });
                            setSwAnimTick(ts);
                          }}
                          className="py-1.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-amber-200 flex items-center justify-center gap-1 transition-colors"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>{t('vtt.effectBtn', 'Эффект')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDismissSpiritualWeapon(sw.id)}
                          className="py-1.5 px-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/40 text-[11px] font-semibold text-rose-200 flex items-center justify-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{t('vtt.dismissBtn', 'Развеять')}</span>
                        </button>
                      </div>
                    </div>
                  </aside>
                </div>
              );
            })()}

            {/* Правая карточка управления кастомным призывом / питомцем */}
            {selectedCustomSummonMapToken && (() => {
              const sm = selectedCustomSummonMapToken;
              const vfx = getSummonVfxMeta(sm.vfxTheme);
              const condList = Array.isArray(sm.conditions) ? sm.conditions : [];
              const hpCur = Number(sm.hpCurrent ?? 0);
              const hpMax = Math.max(1, Number(sm.hpMax ?? 1));
              const hpPct = Math.max(0, Math.min(100, (hpCur / hpMax) * 100));
              const hpBarClass =
                hpPct > 50 ? 'bg-emerald-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500';
              const actions = Array.isArray(sm.actions) ? sm.actions : [];

              return (
                <div
                  data-vtt-ui="true"
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  className={`absolute top-14 xl:top-3 right-3 ${
                    isCombatActive ? 'bottom-[120px]' : 'bottom-3'
                  } z-30 w-[calc(100vw-24px)] max-w-[324px] pointer-events-auto`}
                >
                  <aside
                    className="ud-ornate relative w-full max-h-full flex flex-col bg-slate-950/95 backdrop-blur-xl border rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.82)] text-slate-100 overflow-hidden"
                    style={{ borderColor: `${vfx.hex}77` }}
                  >
                    <div className="flex items-start gap-3 p-3 border-b border-slate-800/90 bg-slate-900/75 shrink-0">
                      <div
                        className="relative w-14 h-14 rounded-xl bg-slate-950 border overflow-hidden flex items-center justify-center shrink-0"
                        style={{ borderColor: `${vfx.hex}88` }}
                      >
                        {sm.avatar ? (
                          <img
                            src={sm.avatar}
                            alt={sm.name}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <SummonSigilIcon className="w-6 h-6" style={{ color: vfx.hex }} />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3
                          className="text-sm font-extrabold leading-tight truncate"
                          style={{ color: vfx.secondary }}
                        >
                          {sm.name}
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                          {t(`summonVfx.${vfx.id}.label`, vfx.label)} • {sm.size || 1}×{sm.size || 1}
                        </p>
                        {sm.ownerName && (
                          <p className="text-[10px] text-slate-500 truncate">
                            {t('vtt.summonerPrefix', 'Призыватель:')} {sm.ownerName}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedMapTokenId(null)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors shrink-0"
                        title={t('vtt.close', 'Закрыть')}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
                      <div className="grid grid-cols-3 gap-1.5">
                        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2 text-center">
                          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{t('vtt.acShort', 'КД')}</div>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={sm.ac ?? 10}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/[^0-9]/g, '');
                              updateToken(sm.id, { ac: raw === '' ? 0 : parseInt(raw, 10) });
                            }}
                            className="w-full bg-transparent text-center font-mono text-sm font-extrabold text-sky-300 focus:outline-none"
                          />
                        </div>
                        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2 text-center">
                          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                            {sm.inInitiative ? t('vtt.initShort', 'Иниц.') : t('vtt.outOfTurn', 'Вне хода')}
                          </div>
                          {sm.inInitiative ? (
                            <input
                              type="text"
                              inputMode="numeric"
                              value={sm.initiative ?? 0}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/(?!^)-|[^0-9-]/g, '');
                                updateToken(sm.id, {
                                  initiative: raw === '' || raw === '-' ? 0 : parseInt(raw, 10)
                                });
                              }}
                              className="w-full bg-transparent text-center font-mono text-sm font-extrabold text-amber-300 focus:outline-none"
                            />
                          ) : (
                            <div className="font-mono text-xs text-slate-500 leading-5">—</div>
                          )}
                        </div>
                        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2 text-center">
                          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{t('vtt.speedShort', 'Скор.')}</div>
                          <div className="font-mono text-xs font-bold text-emerald-300 leading-5">
                            {sm.speed || 30} {t('vtt.ft', 'фт.')}
                          </div>
                        </div>
                      </div>

                      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-rose-300">{t('vtt.hitsLabel', 'Хиты')}</span>
                          <div className="flex items-center gap-1 font-mono tabular-nums">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={hpCur}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/[^0-9]/g, '');
                                updateToken(sm.id, {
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
                                updateToken(sm.id, {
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
                                updateToken(sm.id, { conditions: nextConds });
                              }}
                              className={`px-1.5 py-0.5 rounded-lg border text-[10px] font-semibold flex items-center gap-1 transition-all ${
                                active
                                  ? cond.badgeClass
                                  : 'bg-slate-900/70 border-slate-800 text-slate-500 hover:text-slate-200'
                              }`}
                            >
                              <TokenConditionIcon id={cond.id} className="w-2.5 h-2.5" />
                              <span>{t(`condition.${cond.id}.label`, cond.label)}</span>
                            </button>
                          );
                        })}
                      </div>

                      {sm.traits && (
                        <div className="text-[11px] text-slate-300 bg-slate-900/70 border border-slate-800 rounded-xl p-2 whitespace-pre-line leading-snug">
                          <DiceFormulaText
                            text={sm.traits}
                            onRoll={onRoll}
                            rollLabel={`${sm.name} — ${t('vtt.traitSuffix', 'Особенность')}`}
                          />
                        </div>
                      )}

                      {actions.length > 0 && (
                        <div className="space-y-1.5">
                          <h4 className="text-[10px] font-bold uppercase tracking-wider text-amber-400 border-b border-slate-800 pb-1">
                            {t('vtt.actionsLabel', 'Действия')}
                          </h4>
                          {actions.map((act, idx) => (
                            <div
                              key={act.id || idx}
                              className="bg-slate-900/90 border border-slate-800 rounded-xl p-2 space-y-1.5"
                            >
                              <div className="text-xs font-bold text-slate-100">{act.name}</div>
                              <div className="flex flex-wrap gap-1.5">
                                {act.bonus && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const ts = getNowTimestamp();
                                      updateToken(sm.id, { attackedAt: ts });
                                      setSwAnimTick(ts);
                                      onRoll?.(
                                        `${sm.name}: ${act.name} (${t('vtt.hitLabel', 'Попадание')})`,
                                        `1d20${String(act.bonus).startsWith('+') || String(act.bonus).startsWith('-') ? act.bonus : `+${act.bonus}`}`
                                      );
                                    }}
                                    className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 font-mono text-[11px] font-bold"
                                  >
                                    {t('vtt.hitLabel', 'Попадание')} {act.bonus}
                                  </button>
                                )}
                                {act.damage && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onRoll?.(`${sm.name}: ${act.name} (${t('vtt.damageLabel', 'Урон')})`, act.damage)
                                    }
                                    className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 font-mono text-[11px] font-bold"
                                  >
                                    {t('vtt.damageLabel', 'Урон')} {act.damage}
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {t('vtt.effectStyle', 'Стиль эффекта')}
                        </div>
                        <div className="flex items-center gap-2">
                          {SUMMON_VFX_THEMES.map((theme) => {
                            const active = (sm.vfxTheme || 'divine') === theme.id;
                            return (
                              <button
                                key={theme.id}
                                type="button"
                                title={t(`summonVfx.${theme.id}.label`, theme.label)}
                                onClick={() =>
                                  updateToken(sm.id, { vfxTheme: theme.id, color: theme.hex })
                                }
                                style={{
                                  backgroundColor: theme.hex,
                                  boxShadow: active
                                    ? `0 0 0 2px #020617, 0 0 0 3.5px ${theme.hex}`
                                    : undefined
                                }}
                                className={`w-6 h-6 rounded-full transition-transform ${
                                  active ? 'scale-110' : 'opacity-80 hover:opacity-100'
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            const ts = getNowTimestamp();
                            updateToken(sm.id, { summonedAt: ts });
                            setSwAnimTick(ts);
                          }}
                          className="py-1.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-amber-200 flex items-center justify-center gap-1"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>{t('vtt.effectBtn', 'Эффект')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleDismissSpiritualWeapon(
                              sm.id,
                              t('vtt.summonDismissed', '«{name}» отозван с карты.').replace('{name}', sm.name)
                            )
                          }
                          className="py-1.5 px-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/40 text-[11px] font-semibold text-rose-200 flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{t('vtt.recallBtn', 'Отозвать')}</span>
                        </button>
                      </div>
                    </div>
                  </aside>
                </div>
              );
            })()}

            {/* Панель зума в нижнем левом углу */}
            <div
              data-vtt-ui="true"
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              className={`ud-zoom-bar absolute left-2 sm:left-3 z-20 flex items-center gap-0.5 sm:gap-1 bg-slate-900/95 border border-slate-700/90 p-1 rounded-xl shadow-lg ${
                roomData?.combatMode ? 'bottom-[148px] sm:bottom-3' : 'bottom-3'
              }`}
            >
              <button
                type="button"
                onClick={() => handleZoomByStep(-0.15)}
                className="ud-zoom-btn p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-amber-400 transition-colors"
                title={t('vtt.zoomOut', 'Отдалить карту')}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="ud-zoom-value px-1.5 font-mono text-[11px] font-bold text-slate-200 min-w-[44px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => handleZoomByStep(0.15)}
                className="ud-zoom-btn p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-amber-400 transition-colors"
                title={t('vtt.zoomIn', 'Приблизить карту')}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <div className="ud-zoom-divider w-px h-4 bg-slate-800 mx-0.5" />
              <button
                type="button"
                onClick={() =>
                  centerMapInViewport(
                    mapImageBounds?.width || 1400,
                    mapImageBounds?.height || 1000
                  )
                }
                className="ud-zoom-btn p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                title={t('vtt.centerMap', 'Отцентрировать карту')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="hidden 2xl:block absolute bottom-3.5 left-[174px] bg-slate-950/80 border border-slate-800/80 px-3 py-1.5 rounded-xl text-[11px] text-slate-400 pointer-events-none">
              {tool === 'move'
                ? t('vtt.hintMove', '1 клетка = 5 фт.')
                : tool === 'wisp'
                ? t('vtt.hintWisp', 'Кликните по карте — пинг-указатель вспыхнет для всех')
                : tool === 'ruler'
                ? t('vtt.hintRuler', 'Тяните от токена или точки для измерения')
                : t('vtt.hintAoe', 'Зажмите и тяните — AoE-шаблон виден всем')}
            </div>

            {/* Всплывающая по центру экрана надпись номера раунда при начале боя и смене раундов */}
            {roundBanner && (
              <div
                key={roundBanner.key}
                className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none px-4"
              >
                <div className="vtt-round-banner relative px-10 sm:px-16 py-4 sm:py-5 text-center">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-950/90 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/80 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-400/80 to-transparent"
                  />
                  <div className="relative space-y-1">
                    <div className="text-[10px] sm:text-xs font-serif font-bold uppercase tracking-[0.35em] text-amber-300/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                      {roundBanner.isStart ? t('vtt.combatStart', 'Начало боя') : t('vtt.newRound', 'Новый раунд')}
                    </div>
                    <div className="text-3xl sm:text-5xl font-serif font-extrabold uppercase tracking-[0.18em] text-amber-300 drop-shadow-[0_4px_24px_rgba(245,158,11,0.6)]">
                      {t('vtt.roundLabel', 'Раунд {n}').replace('{n}', roundBanner.round)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Нижняя пошаговая лента инициативы: открывается при активном бое */}
            {isCombatActive &&
              (visibleQueueCombatants.length === 0 ? (
                <div
                  data-vtt-ui="true"
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-end justify-center gap-2 sm:gap-3 pointer-events-none"
                >
                  <div className="pointer-events-auto flex flex-col items-center gap-1 pb-3 shrink-0">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] tabular-nums whitespace-nowrap">
                      {t('vtt.roundLabel', 'Раунд {n}').replace('{n}', roomData.round || 1)}
                    </span>
                    <div className="flex items-center gap-1">
                      {isDmModeActive && ((roomData.round || 1) > 1 || normalizedTurnIndex > 0) && (
                        <button
                          type="button"
                          onClick={resetCombatRounds}
                          className="w-7 h-7 rounded-full bg-slate-950/85 hover:bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-amber-300 flex items-center justify-center shadow-lg transition-colors"
                          title={t('vtt.resetRounds', 'Сбросить раунды (вернуть к исходному порядку по инициативе)')}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {isDmModeActive && (
                        <button
                          type="button"
                          onClick={toggleCombatMode}
                          className="w-7 h-7 rounded-full bg-rose-950/85 hover:bg-rose-900 border border-rose-500/45 text-rose-300 flex items-center justify-center shadow-lg transition-colors"
                          title={t('vtt.endCombat', 'Завершить бой')}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <span className="pointer-events-auto text-[11px] text-slate-300/80 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] pb-4 px-2">
                    {t('vtt.noTokensOnMap', 'Нет токенов на карте')}
                  </span>
                </div>
              ) : (
                (() => {
                  const activeSlotW = 74;
                  const normalSlotW = 60;
                  const slotGap = 10;
                  const count = visibleQueueCombatants.length;
                  const trackWidth =
                    activeSlotW + Math.max(0, count - 1) * (normalSlotW + slotGap);

                  return (
                    <div
                      onMouseDown={(e) => e.stopPropagation()}
                      onTouchStart={(e) => e.stopPropagation()}
                      className="pointer-events-none"
                    >
                      {/* Раунд и управление очередью слева от центрального активного токена */}
                      <div
                        data-vtt-ui="true"
                        className="pointer-events-auto absolute bottom-12 sm:bottom-5 right-[calc(50%+46px)] z-20 flex flex-col items-center gap-1"
                      >
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] tabular-nums whitespace-nowrap">
                          {t('vtt.roundLabel', 'Раунд {n}').replace('{n}', roomData.round || 1)}
                        </span>
                        {isDmModeActive && (
                          <div className="flex items-center gap-1">
                            {((roomData.round || 1) > 1 || normalizedTurnIndex > 0) && (
                              <button
                                type="button"
                                onClick={resetCombatRounds}
                                className="w-7 h-7 rounded-full bg-slate-950/85 hover:bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-amber-300 flex items-center justify-center shadow-lg transition-colors"
                                title={t('vtt.resetRounds', 'Сбросить раунды (вернуть к исходному порядку по инициативе)')}
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={toggleCombatMode}
                              className="w-7 h-7 rounded-full bg-rose-950/85 hover:bg-rose-900 border border-rose-500/45 text-rose-300 flex items-center justify-center shadow-lg transition-colors"
                              title={t('vtt.endCombat', 'Завершить бой')}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Лента токенов с якорем на центре первого токена (50% - 53px + pl-4 + 37px = 50%) */}
                      <div className="absolute bottom-2.5 left-[calc(50%-53px)] right-2 z-20 flex items-end gap-2 sm:gap-3 pointer-events-none">
                        <div
                          data-vtt-ui="true"
                          className="pointer-events-auto min-w-0 overflow-x-auto pl-4 pr-3 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        >
                          <div
                            style={{ width: `${trackWidth}px`, height: '128px' }}
                            className="relative"
                          >
                            {visibleQueueCombatants.map((c, idx) => {
                              const isCurrentTurn = idx === 0;
                              const isEnemy = c.type === 'enemy';
                              const hideStats = !isRoomDM && isEnemy && (c.hideStats ?? true);
                              const condList = Array.isArray(c.conditions) ? c.conditions : [];
                              const hpPct = Math.max(
                                0,
                                Math.min(100, ((c.hpCurrent || 0) / (c.hpMax || 1)) * 100)
                              );
                              const isDefeated = (c.hpCurrent ?? 1) <= 0;
                              const isHiddenFromPlayers =
                                isEnemy && Boolean(c.hiddenForPlayers);
                              const isPopoverOpen = selectedQueueTokenId === c.id;
                              const tokenColor =
                                c.color || (isEnemy ? '#ef4444' : '#38bdf8');
                              const slotW = isCurrentTurn ? activeSlotW : normalSlotW;
                              const leftPx =
                                idx === 0 ? 0 : activeSlotW + slotGap + (idx - 1) * (normalSlotW + slotGap);
                              const isLastInQueue = count > 1 && idx === count - 1;

                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  data-queue-token-btn
                                  onClick={(e) => {
                                    if (isPopoverOpen) {
                                      setSelectedQueueTokenId(null);
                                      return;
                                    }
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const popW = 280;
                                    const left = Math.max(
                                      12,
                                      Math.min(
                                        window.innerWidth - popW - 12,
                                        rect.left + rect.width / 2 - popW / 2
                                      )
                                    );
                                    const bottom = Math.max(16, window.innerHeight - rect.top + 10);
                                    setQueuePopoverPos({ bottom, left });
                                    setSelectedQueueTokenId(c.id);
                                  }}
                                  style={{
                                    width: `${slotW}px`,
                                    transform: `translate3d(${leftPx}px, ${isCurrentTurn ? -3 : 0}px, 0)`,
                                    transition:
                                      'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), width 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease',
                                    zIndex: isCurrentTurn ? 25 : isLastInQueue ? 2 : 18 - Math.min(idx, 12)
                                  }}
                                  title={t('vtt.tokenInitTooltip', '{name} • Инициатива {init} (нажмите для управления)').replace('{name}', c.name).replace('{init}', c.initiative ?? 0)}
                                  className="group absolute bottom-0 left-0 flex flex-col items-center focus:outline-none hover:-translate-y-0.5"
                                >
                                  <span
                                    className={`h-4 flex items-center justify-center text-[10px] font-extrabold uppercase tracking-wider leading-none transition-opacity duration-200 pointer-events-none ${
                                      isCurrentTurn ? 'opacity-100 text-amber-300' : 'opacity-0'
                                    }`}
                                    style={{
                                      textShadow: '0 1px 4px rgba(0, 0, 0, 1)'
                                    }}
                                  >
                                    {t('vtt.turnShort', 'Ход')}
                                  </span>

                                  <div
                                    className={`relative mt-1.5 flex items-center justify-center transition-all duration-300 ${
                                      isPopoverOpen
                                        ? 'drop-shadow-[0_0_10px_rgba(255,255,255,0.85)]'
                                        : isCurrentTurn
                                        ? 'drop-shadow-[0_0_14px_rgba(245,158,11,0.45)]'
                                        : 'opacity-90 group-hover:opacity-100 drop-shadow-[0_6px_12px_rgba(0,0,0,0.8)]'
                                    }`}
                                  >
                                    {isCurrentTurn && (
                                      <span className="absolute -inset-1 rounded-full bg-amber-400/20 blur-sm pointer-events-none transition-opacity duration-300" />
                                    )}

                                    {(() => {
                                      const cVisual = resolveEnemyTokenVisual(c);
                                      return (
                                        <TokenFrameVisual
                                          compact
                                          avatar={cVisual.avatar}
                                          name={c.name || ''}
                                          color={tokenColor}
                                          tokenFrame={c.tokenFrame || 'default'}
                                          customFrameUrl={c.tokenCustomFrame || ''}
                                          frameScale={c.tokenFrameScale ?? 1}
                                          imageScale={c.tokenImageScale ?? 1}
                                          imageX={c.tokenImageX ?? 0}
                                          imageY={c.tokenImageY ?? 0}
                                          imageFit={cVisual.imageFit}
                                          imagePosition={cVisual.imagePosition}
                                          allowBorderOnNone={Boolean(c.tokenContourOnNone)}
                                          isActiveTurn={isCurrentTurn}
                                          isBlinded={condList.includes('blinded')}
                                          isInvisible={condList.includes('invisible')}
                                          isProne={condList.includes('prone')}
                                          isDefeated={isDefeated}
                                          isDimmed={isRoomDM && isHiddenFromPlayers}
                                          showHpBar={!hideStats}
                                          hpPct={hpPct}
                                          sizeClass={isCurrentTurn ? 'w-14 h-14' : 'w-11 h-11'}
                                          initialsClass={isCurrentTurn ? 'text-sm' : 'text-xs'}
                                        />
                                      );
                                    })()}

                                    {condList.length > 0 && (
                                      <span
                                        className="absolute -top-1 -right-1 z-20 w-4 h-4 rounded-full bg-purple-950 border border-purple-400 text-[9px] font-bold text-purple-200 flex items-center justify-center shadow"
                                        title={t('vtt.effectsCount', 'Эффекты: {n}').replace('{n}', condList.length)}
                                      >
                                        {condList.length}
                                      </span>
                                    )}
                                  </div>

                                  {/* Инициатива прямо под круглым токеном */}
                                  <span
                                    className={`mt-0.5 relative z-20 min-w-[22px] h-5 px-1.5 rounded-full flex items-center justify-center font-mono tabular-nums text-[11px] font-extrabold shadow-md border transition-colors duration-300 ${
                                      isCurrentTurn
                                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                                        : 'bg-slate-950/95 border-slate-700 text-amber-300'
                                    }`}
                                  >
                                    {c.initiative ?? 0}
                                  </span>

                                  <span
                                    className={`mt-0.5 w-full px-0.5 truncate text-center text-[10px] font-semibold transition-colors duration-300 ${
                                      isCurrentTurn ? 'text-amber-200' : 'text-slate-200/90'
                                    }`}
                                    style={{
                                      textShadow: '0 1px 4px rgba(0, 0, 0, 1)'
                                    }}
                                  >
                                    {c.name}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Кнопка «Следующий ход»: сдвигает текущий токен в конец очереди */}
                        {isDmModeActive && (
                          <div data-vtt-ui="true" className="pointer-events-auto pb-4 shrink-0">
                            <button
                              type="button"
                              onClick={nextTurn}
                              className="ud-btn-gold px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-full backdrop-blur-md active:scale-95 font-extrabold text-[11px] sm:text-xs flex items-center gap-1 sm:gap-1.5 transition-all whitespace-nowrap"
                              title={t('vtt.nextTurnTitle', 'Передать ход следующему (первый токен уйдёт в конец очереди)')}
                            >
                              <span className="hidden sm:inline">{t('vtt.nextTurn', 'След. ход')}</span>
                              <span className="sm:hidden">{t('vtt.turnShort', 'Ход')}</span>
                              <SkipForward className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()
              ))}

            {/* Всплывающий инспектор токена при клике на круглый токен внизу */}
            {selectedQueueToken &&
              typeof document !== 'undefined' &&
              (() => {
                const c = selectedQueueToken;
                const isEnemy = c.type === 'enemy';
                const hideStats = !isRoomDM && isEnemy && (c.hideStats ?? true);
                const canEditToken = isRoomDM || isOwnedByActor(c.ownerId);
                const condList = Array.isArray(c.conditions) ? c.conditions : [];
                const auraList = Array.isArray(c.auras) ? c.auras : [];
                const activeColor = c.color || (isEnemy ? '#ef4444' : '#38bdf8');
                const activeFrame = c.tokenFrame || 'default';

                return createPortal(
                  <div
                    data-queue-token-popover
                    style={{
                      bottom: `${queuePopoverPos.bottom}px`,
                      left: `${queuePopoverPos.left}px`,
                      width: '368px',
                      maxWidth: 'calc(100vw - 24px)'
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    className="ud-ornate ud-vtt-token-popover fixed z-[9999] flex flex-col bg-slate-900/95 backdrop-blur-xl border border-amber-500/40 rounded-2xl shadow-2xl text-slate-100"
                  >
                    <div className="ud-vtt-token-header flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-800 shrink-0">
                      <div className="min-w-0">
                        <div className="ud-vtt-token-name text-xs font-extrabold text-amber-300 truncate">{c.name}</div>
                        <div className="ud-vtt-token-meta text-[10px] text-slate-400">
                          {t('vtt.acShort', 'КД')}:{' '}
                          <span className="font-mono font-bold text-sky-300">
                            {hideStats ? '???' : `${c.ac ?? 10}${condList.includes('cover') ? t('vtt.coverBonus', ' (+укр.)') : ''}`}
                          </span>{' '}
                          • {t('vtt.hpShort', 'ХП')}:{' '}
                          <span className="font-mono font-bold text-rose-300">
                            {hideStats ? '???' : `${c.hpCurrent ?? 0}/${c.hpMax ?? 0}`}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => focusTokenOnMap(c)}
                          className="ud-vtt-token-icon-btn p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-amber-300 transition-colors"
                          title={t('vtt.findToken', 'Найти токен на карте')}
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedQueueTokenId(null)}
                          className="ud-vtt-token-icon-btn p-1.5 rounded-lg text-slate-400 hover:text-white transition-colors"
                          title={t('vtt.close', 'Закрыть')}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="ud-vtt-token-body max-h-[68vh] overflow-y-auto p-3 space-y-2.5">
                      <div className="ud-vtt-token-section flex items-center justify-between gap-2 rounded-xl p-2">
                        <span className="ud-vtt-token-label text-[11px] text-slate-400">{t('vtt.initiative', 'Инициатива')}</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          disabled={!canEditToken}
                          value={c.initiative ?? 0}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/(?!^)-|[^0-9-]/g, '');
                            updateToken(c.id, {
                              initiative: raw === '' || raw === '-' ? 0 : parseInt(raw, 10)
                            });
                          }}
                          className="ud-vtt-token-input w-14 py-1 rounded-lg bg-slate-950 border border-slate-700 text-center font-mono tabular-nums text-xs font-bold text-amber-400 focus:outline-none focus:border-amber-500 disabled:opacity-60"
                        />
                      </div>

                      {canEditToken && (
                        <div className="ud-vtt-token-section flex items-center justify-between gap-1.5 rounded-xl p-2">
                          <span className="ud-vtt-token-label text-[11px] text-slate-400">{t('vtt.health', 'Здоровье')}</span>
                          <div className="flex items-center gap-1">
                            {[-5, -1, 1, 5].map((delta) => (
                              <button
                                key={delta}
                                type="button"
                                onClick={() =>
                                  updateToken(c.id, {
                                    hpCurrent: Math.max(
                                      0,
                                      Math.min(c.hpMax || 999, (c.hpCurrent || 0) + delta)
                                    )
                                  })
                                }
                                className={`ud-vtt-hp-btn px-2 py-1 rounded-lg border font-mono text-[11px] font-bold transition-colors ${
                                  delta < 0
                                    ? 'bg-rose-950/80 hover:bg-rose-900 border-rose-500/40 text-rose-200'
                                    : 'bg-emerald-950/80 hover:bg-emerald-900 border-emerald-500/40 text-emerald-200'
                                }`}
                                data-dir={delta < 0 ? 'down' : 'up'}
                              >
                                {delta > 0 ? `+${delta}` : delta}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {canEditToken && (
                        <div className="ud-vtt-token-section space-y-2.5 rounded-xl p-2.5">
                          <div>
                            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                              <span className="ud-vtt-token-section-title">{t('vtt.borderColor', 'Цвет контура')}</span>
                              <span className="text-[9px] font-normal normal-case text-slate-500">
                                {activeColor === 'transparent' ? t('vtt.noBorder', 'без контура') : activeColor}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {TOKEN_BORDER_COLORS.map((preset) => {
                                const isTransparent = preset.hex === 'transparent';
                                const isSelected = activeColor === preset.hex;
                                return (
                                  <button
                                    key={preset.id}
                                    type="button"
                                    title={t(`tokenColor.${preset.id}`, preset.label)}
                                    onClick={() => updateToken(c.id, { color: preset.hex })}
                                    style={!isTransparent ? { backgroundColor: preset.hex } : undefined}
                                    className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                                      isTransparent ? 'bg-slate-950 text-slate-300' : ''
                                    } ${
                                      isSelected
                                        ? 'border-white ring-2 ring-amber-400/80 scale-110'
                                        : 'border-slate-600 opacity-85 hover:opacity-100'
                                    }`}
                                  >
                                    {isTransparent && <X className="w-3 h-3 text-rose-400" />}
                                  </button>
                                );
                              })}
                              <label
                                title={t('vtt.customBorderRgb', 'Выбрать произвольный RGB-цвет')}
                                className="w-5 h-5 rounded-full border border-slate-600 bg-slate-950 overflow-hidden cursor-pointer flex items-center justify-center hover:border-amber-400"
                              >
                                <input
                                  type="color"
                                  value={activeColor !== 'transparent' ? activeColor : '#38bdf8'}
                                  onChange={(e) => updateToken(c.id, { color: e.target.value })}
                                  className="w-7 h-7 cursor-pointer bg-transparent border-0 p-0"
                                />
                              </label>
                            </div>
                          </div>

                          <div>
                            <div className="ud-vtt-token-section-title text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                              {t('vtt.tokenFrame', 'Рамка токена')}
                            </div>
                            <div className="ud-vtt-token-frames grid grid-cols-2 gap-1 max-h-28 overflow-y-auto pr-0.5">
                              {TOKEN_FRAMES.filter(
                                (f) => f.id !== 'custom' || Boolean(c.tokenCustomFrame)
                              ).map((frame) => {
                                const selected = activeFrame === frame.id;
                                return (
                                  <button
                                    key={frame.id}
                                    type="button"
                                    data-active={selected ? 'true' : 'false'}
                                    onClick={() => updateToken(c.id, { tokenFrame: frame.id })}
                                    className={`ud-vtt-token-chip px-2 py-1 rounded-lg border text-[10px] font-semibold text-left truncate transition-all ${
                                      selected
                                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                        : 'bg-slate-950/90 border-slate-800 text-slate-400 hover:text-slate-200'
                                    }`}
                                  >
                                    {t(`tokenFrame.${frame.id}.label`, frame.label)}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {activeFrame !== 'default' && activeFrame !== 'none' && (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <span className="ud-vtt-token-section-title font-bold uppercase tracking-wider">{t('vtt.frameSize', 'Размер рамки')}</span>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-amber-300">
                                    {Math.round((c.tokenFrameScale ?? 1) * 100)}%
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateToken(c.id, { tokenFrameScale: 1 })}
                                    className="text-[9px] text-slate-400 hover:text-amber-300"
                                  >
                                    100%
                                  </button>
                                </div>
                              </div>
                              <input
                                type="range"
                                min={0.65}
                                max={1.75}
                                step={0.02}
                                value={c.tokenFrameScale ?? 1}
                                onChange={(e) =>
                                  updateToken(c.id, { tokenFrameScale: parseFloat(e.target.value) })
                                }
                                className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {canEditToken && (
                        <div className="ud-vtt-token-section space-y-1.5 rounded-xl p-2.5">
                          <div className="ud-vtt-token-section-title text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {t('vtt.conditionsHeading', 'Состояния D&D 5e')}
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {TOKEN_CONDITIONS.map((cond) => {
                              const active = condList.includes(cond.id);
                              return (
                                <button
                                  key={cond.id}
                                  type="button"
                                  title={t(`condition.${cond.id}.hint`, cond.ruleHint)}
                                  data-active={active ? 'true' : 'false'}
                                  onClick={() => toggleTokenCondition(c, cond.id)}
                                  className={`ud-vtt-token-chip ud-vtt-cond-btn px-2 py-1.5 rounded-lg border text-left text-[10px] font-semibold flex items-center gap-1.5 transition-all ${
                                    active
                                      ? `${cond.badgeClass} shadow-sm`
                                      : 'bg-slate-950/90 border-slate-800 text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  <span className="ud-vtt-cond-icon-wrap w-4 h-4 rounded-md flex items-center justify-center shrink-0">
                                    <TokenConditionIcon id={cond.id} className="w-3 h-3" />
                                  </span>
                                  <span className="truncate">{t(`condition.${cond.id}.label`, cond.label)}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {canEditToken && (
                        <div className="ud-vtt-token-section space-y-2 rounded-xl p-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="ud-vtt-token-section-title text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                              <CircleDot className="w-3 h-3 text-amber-400" />
                              {t('vtt.aurasHeading', 'Ауры')}
                            </span>
                            {auraList.length > 0 && (
                              <span className="text-[9px] font-mono text-amber-300">
                                {auraList.length} {t('vtt.activeShort', 'акт.')}
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {TOKEN_AURAS.map((aura) => {
                              const activeEntry = auraList.find((item) => item && item.id === aura.id);
                              const active = Boolean(activeEntry);
                              return (
                                <button
                                  key={aura.id}
                                  type="button"
                                  title={t(`aura.${aura.id}.hint`, aura.ruleHint)}
                                  data-active={active ? 'true' : 'false'}
                                  onClick={() => toggleTokenAura(c, aura)}
                                  style={
                                    active
                                      ? {
                                          '--aura-color': aura.color,
                                          '--aura-border': hexToRgba(aura.color, 0.9),
                                          '--aura-bg': hexToRgba(aura.color, 0.24),
                                          '--aura-glow': hexToRgba(aura.color, 0.42),
                                          '--aura-glow-soft': hexToRgba(aura.color, 0.18),
                                          borderColor: hexToRgba(aura.color, 0.85),
                                          backgroundColor: hexToRgba(aura.color, 0.2),
                                          boxShadow: `0 0 12px ${hexToRgba(aura.color, 0.35)}, inset 0 0 10px ${hexToRgba(aura.color, 0.16)}`
                                        }
                                      : undefined
                                  }
                                  className={`ud-vtt-token-chip ud-vtt-aura-btn px-2 py-1.5 rounded-lg border text-left text-[10px] font-semibold flex items-center gap-1.5 transition-all ${
                                    active
                                      ? 'text-slate-50 shadow-sm'
                                      : 'bg-slate-950/90 border-slate-800 text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  <span
                                    style={{
                                      backgroundColor: aura.color,
                                      boxShadow: active
                                        ? `0 0 10px ${hexToRgba(aura.color, 0.95)}, 0 0 4px ${hexToRgba(aura.color, 0.9)}`
                                        : undefined
                                    }}
                                    className="ud-vtt-aura-dot w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
                                  />
                                  <span className="truncate flex-1">{t(`aura.${aura.id}.label`, aura.label)}</span>
                                  <span className="ud-vtt-aura-ft text-[9px] font-mono opacity-80 shrink-0">
                                    {activeEntry ? activeEntry.radiusFt : aura.defaultRadiusFt}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {auraList.length > 0 && (
                            <div className="space-y-1.5 pt-1.5 border-t border-slate-800/80">
                              {auraList.map((entry) => {
                                if (!entry || !entry.id) return null;
                                const meta = TOKEN_AURAS.find((item) => item.id === entry.id);
                                if (!meta) return null;
                                return (
                                  <div key={entry.id} className="space-y-1">
                                    <div className="flex items-center justify-between text-[10px]">
                                      <span className="text-slate-300 flex items-center gap-1.5 truncate">
                                        <span
                                          style={{ backgroundColor: entry.color || meta.color }}
                                          className="w-2 h-2 rounded-full shrink-0"
                                        />
                                        <span className="truncate">{t(`aura.${meta.id}.label`, meta.label)}</span>
                                      </span>
                                      <span className="font-mono text-amber-300 shrink-0">
                                        {entry.radiusFt} {t('vtt.ft', 'фт.')}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1 flex-wrap">
                                      {TOKEN_AURA_RADII.map((rFt) => {
                                        const isCur = Number(entry.radiusFt) === rFt;
                                        return (
                                          <button
                                            key={rFt}
                                            type="button"
                                            data-active={isCur ? 'true' : 'false'}
                                            onClick={() => updateTokenAuraRadius(c, entry.id, rFt)}
                                            className={`ud-vtt-aura-radius px-1.5 py-0.5 rounded border font-mono text-[9px] font-bold transition-all ${
                                              isCur
                                                ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                                                : 'bg-slate-950/90 border-slate-800 text-slate-400 hover:text-slate-200'
                                            }`}
                                          >
                                            {rFt}
                                          </button>
                                        );
                                      })}
                                      <label className="inline-flex items-center gap-1 ml-0.5 text-[9px] text-slate-400">
                                        <input
                                          key={`${entry.id}-${entry.radiusFt}`}
                                          type="number"
                                          min={5}
                                          max={1000}
                                          step={5}
                                          defaultValue={Number(entry.radiusFt) || 10}
                                          onBlur={(e) => {
                                            const val = Number(e.target.value);
                                            if (Number.isFinite(val) && val !== Number(entry.radiusFt)) {
                                              updateTokenAuraRadius(c, entry.id, val);
                                            }
                                          }}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                              e.currentTarget.blur();
                                            }
                                          }}
                                          aria-label={t('vtt.customAuraRadiusAria', 'Свой радиус ауры в футах')}
                                          className="w-12 px-1 py-0.5 rounded border border-slate-700 bg-slate-950/90 font-mono text-[9px] font-bold text-amber-200 focus:outline-none focus:border-amber-400"
                                        />
                                        <span>{t('vtt.ft', 'фт.')}</span>
                                      </label>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {isDmModeActive && (
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                          {isEnemy ? (
                            <button
                              type="button"
                              onClick={() => updateToken(c.id, { hideStats: !(c.hideStats ?? true) })}
                              className={`ud-vtt-token-chip flex-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                                c.hideStats ?? true
                                  ? 'bg-slate-950 border-slate-700 text-slate-300 hover:text-amber-300'
                                  : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                              }`}
                            >
                              {c.hideStats ?? true ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" />
                                  <span>{t('vtt.statsHidden', 'Статы скрыты')}</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>{t('vtt.statsVisible', 'Статы видны')}</span>
                                </>
                              )}
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-500">{t('vtt.playerToken', 'Токен игрока')}</span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              deleteToken(c.id);
                              setSelectedQueueTokenId(null);
                            }}
                            className="ud-vtt-token-delete px-2.5 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-300 text-[11px] font-semibold flex items-center gap-1"
                            title={t('vtt.removeTokenTitle', 'Убрать токен с карты')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t('vtt.removeToken', 'Убрать')}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>,
                  document.body
                );
              })()}
          </div>

        </div>

        {/* Всплывающее модальное окно «Добавить Существо / Врага» */}
        <VttAddCreatureModal
          open={isDmModeActive && enemyModalOpen}
          onClose={() => setEnemyModalOpen(false)}
          enemyForm={enemyForm}
          setEnemyForm={setEnemyForm}
          onSubmit={handleAddEnemyToken}
          bestiaryEntries={bestiaryEntries}
          onOpenBestiaryPicker={onOpenBestiaryPicker}
          isDraggingEnemyImage={isDraggingEnemyImage}
          setIsDraggingEnemyImage={setIsDraggingEnemyImage}
          enemyImagePanelOpen={enemyImagePanelOpen}
          setEnemyImagePanelOpen={setEnemyImagePanelOpen}
          enemyFramePanelOpen={enemyFramePanelOpen}
          setEnemyFramePanelOpen={setEnemyFramePanelOpen}
          enemyImageDragRef={enemyImageDragRef}
          enemyPreviewStageRef={enemyPreviewStageRef}
          enemyAvatarInputRef={enemyAvatarInputRef}
          processEnemyAvatarFile={processEnemyAvatarFile}
          handleEnemyAvatarUpload={handleEnemyAvatarUpload}
          handleEnemyCustomFrameUpload={handleEnemyCustomFrameUpload}
        />
        <SpiritualWeaponModal
          open={spiritualWeaponModalOpen}
          onClose={() => setSpiritualWeaponModalOpen(false)}
          onSummon={handleSummonSpiritualWeapon}
          spellAttackBonus={swAttackBonus}
          spellAbilityMod={swAbilityMod}
          existingToken={mySpiritualWeaponToken}
        />
        <InitiativeRollOverlay
          rollEvent={initiativeRollEvent}
          isDM={isRoomDM}
          actorUid={actorUid}
          onRollEntry={handleInitRollEntry}
          onManualEntry={handleInitManualEntry}
          onRollAll={handleInitRollAll}
          onStartCombat={handleInitStartCombat}
          onClose={handleCloseInitiativeRoll}
        />
      </div>
    </div>
  );
}
