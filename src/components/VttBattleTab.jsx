import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  collection, doc, setDoc, getDoc, updateDoc, deleteDoc, addDoc
} from 'firebase/firestore';
import {
  LogOut, DoorOpen, Image as ImageIcon, CloudRain, Volume2, VolumeX, X,
  BookOpen, Skull, Sword, Crown, Check, Sparkles, Trash2, Upload, Eye,
  Users, Copy, EyeOff, Move, Ruler, Pencil, Circle, Triangle, Minus,
  Square, Grid, ZoomOut, ZoomIn, RotateCcw, SkipForward, MessageSquare, Settings
} from 'lucide-react';
import { db, appId } from '../firebase.js';
import { AOE_COLORS, TOKEN_CONDITIONS, WEATHER_PRESETS } from '../constants/dnd.js';
import { compressImageFile, getModifier, generateCode } from '../utils/dndHelpers.js';
import VttWeatherGpuOverlay from './VttWeatherGpuOverlay.jsx';

export default function VttBattleTab({
  user,
  profile,
  updateProfile,
  activeChar,
  bestiaryEntries,
  roomCode,
  setRoomCode,
  roomInput,
  setRoomInput,
  roomData,
  allRoomsList,
  tokens,
  roomLogs,
  onRoll,
  showToast
}) {
  const isRoomDM = Boolean(user?.uid && roomData?.hostId && roomData.hostId === user.uid);
  const isDmModeActive = isRoomDM && profile.role === 'dm';
  const canCreateRoom = profile.role === 'dm';

  const [pan, setPan] = useState({ x: 40, y: 40 });
  const [zoom, setZoom] = useState(1);
  const [tool, setTool] = useState('move');
  const [drawColor, setDrawColor] = useState('#f97316');
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [localWeatherEnabled, setLocalWeatherEnabled] = useState(true);
  const [weatherSoundEnabled, setWeatherSoundEnabled] = useState(false);

  const weatherAudioRef = useRef({
    ctx: null,
    masterGain: null,
    noiseBuffer: null,
    activeMode: 'none',
    nodes: [],
    timers: []
  });

  const stopWeatherAudioNodes = () => {
    const wa = weatherAudioRef.current;
    wa.timers.forEach((id) => {
      clearInterval(id);
      clearTimeout(id);
    });
    wa.timers = [];
    wa.nodes.forEach((node) => {
      try {
        if (typeof node.stop === 'function') node.stop();
        if (typeof node.disconnect === 'function') node.disconnect();
      } catch {}
    });
    wa.nodes = [];
    wa.activeMode = 'none';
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

      const sampleRate = ctx.sampleRate;
      const length = sampleRate * 3;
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

      wa.ctx = ctx;
      wa.masterGain = masterGain;
      wa.noiseBuffer = noiseBuffer;
    }
    if (wa.ctx.state === 'suspended') {
      wa.ctx.resume().catch(() => {});
    }
    return wa;
  };

  useEffect(() => {
    const mode = roomData?.weatherType || 'none';
    const intensity = Math.max(0.1, Math.min(1, roomData?.weatherIntensity ?? 0.65));
    const shouldPlay =
      Boolean(roomCode && roomData) &&
      localWeatherEnabled &&
      weatherSoundEnabled &&
      mode !== 'none';

    if (!shouldPlay) {
      const wa = weatherAudioRef.current;
      if (wa.ctx && wa.masterGain) {
        try {
          wa.masterGain.gain.setTargetAtTime(0.0001, wa.ctx.currentTime, 0.08);
        } catch {}
      }
      stopWeatherAudioNodes();
      return;
    }

    const wa = ensureWeatherAudioContext();
    if (!wa || !wa.ctx || !wa.masterGain) return;
    const { ctx, masterGain, noiseBuffer } = wa;

    if (wa.activeMode !== mode) {
      stopWeatherAudioNodes();
      wa.activeMode = mode;

      if (mode === 'rain' || mode === 'storm') {
        const isStorm = mode === 'storm';
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        src.loop = true;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = isStorm ? 550 : 750;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = isStorm ? 4600 : 3400;

        const rainGain = ctx.createGain();
        rainGain.gain.value = isStorm ? 0.42 : 0.28;

        src.connect(hp);
        hp.connect(lp);
        lp.connect(rainGain);
        rainGain.connect(masterGain);
        src.start();
        wa.nodes.push(src, hp, lp, rainGain);

        if (isStorm) {
          const triggerThunder = () => {
            if (!wa.ctx || wa.activeMode !== 'storm') return;
            const now = wa.ctx.currentTime;
            const thunderSrc = wa.ctx.createBufferSource();
            thunderSrc.buffer = noiseBuffer;
            thunderSrc.loop = true;

            const lowFilter = wa.ctx.createBiquadFilter();
            lowFilter.type = 'lowpass';
            lowFilter.frequency.setValueAtTime(160, now);
            lowFilter.frequency.exponentialRampToValueAtTime(52, now + 2.8);

            const tGain = wa.ctx.createGain();
            tGain.gain.setValueAtTime(0.0001, now);
            tGain.gain.linearRampToValueAtTime(0.65, now + 0.25);
            tGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

            thunderSrc.connect(lowFilter);
            lowFilter.connect(tGain);
            tGain.connect(masterGain);
            thunderSrc.start(now);
            thunderSrc.stop(now + 3.3);
          };

          triggerThunder();
          const intervalId = setInterval(triggerThunder, 8500);
          wa.timers.push(intervalId);
        }
      } else if (mode === 'snow') {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        src.loop = true;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 420;
        bp.Q.value = 2.4;

        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.16;

        const lfoDepth = ctx.createGain();
        lfoDepth.gain.value = 180;

        const windGain = ctx.createGain();
        windGain.gain.value = 0.24;

        lfo.connect(lfoDepth);
        lfoDepth.connect(bp.frequency);
        src.connect(bp);
        bp.connect(windGain);
        windGain.connect(masterGain);

        src.start();
        lfo.start();
        wa.nodes.push(src, bp, lfo, lfoDepth, windGain);
      } else if (mode === 'fog') {
        // Таинственный влажный ветер в низине + редкое далёкое эхо
        const mistWind = ctx.createBufferSource();
        mistWind.buffer = noiseBuffer;
        mistWind.loop = true;

        const bp1 = ctx.createBiquadFilter();
        bp1.type = 'bandpass';
        bp1.frequency.value = 260;
        bp1.Q.value = 3.2;

        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.09;

        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 85;

        const fogGain = ctx.createGain();
        fogGain.gain.value = 0.34;

        lfo.connect(lfoGain);
        lfoGain.connect(bp1.frequency);
        mistWind.connect(bp1);
        bp1.connect(fogGain);
        fogGain.connect(masterGain);

        mistWind.start();
        lfo.start();
        wa.nodes.push(mistWind, bp1, lfo, lfoGain, fogGain);

        const echoTimer = setInterval(() => {
          if (!wa.ctx || wa.activeMode !== 'fog') return;
          const now = wa.ctx.currentTime;
          const baseFreq = 310 + Math.random() * 140;
          const call = wa.ctx.createOscillator();
          call.type = 'sine';
          call.frequency.setValueAtTime(baseFreq, now);
          call.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, now + 0.9);

          const callFilter = wa.ctx.createBiquadFilter();
          callFilter.type = 'lowpass';
          callFilter.frequency.value = 520;

          const cGain = wa.ctx.createGain();
          cGain.gain.setValueAtTime(0.0001, now);
          cGain.gain.linearRampToValueAtTime(0.022, now + 0.25);
          cGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

          call.connect(callFilter);
          callFilter.connect(cGain);
          cGain.connect(masterGain);
          call.start(now);
          call.stop(now + 1.2);
        }, 5200);
        wa.timers.push(echoTimer);
      } else if (mode === 'embers') {
        // Мягкий, тёплый звук очага и тлеющих углей (без резких высоких частот)
        const hearthRumble = ctx.createBufferSource();
        hearthRumble.buffer = noiseBuffer;
        hearthRumble.loop = true;

        const rumbleLp = ctx.createBiquadFilter();
        rumbleLp.type = 'lowpass';
        rumbleLp.frequency.value = 110;

        const rumbleLfo = ctx.createOscillator();
        rumbleLfo.type = 'sine';
        rumbleLfo.frequency.value = 0.18;

        const rumbleLfoGain = ctx.createGain();
        rumbleLfoGain.gain.value = 25;

        const rumbleGain = ctx.createGain();
        rumbleGain.gain.value = 0.36;

        rumbleLfo.connect(rumbleLfoGain);
        rumbleLfoGain.connect(rumbleLp.frequency);
        hearthRumble.connect(rumbleLp);
        rumbleLp.connect(rumbleGain);
        rumbleGain.connect(masterGain);

        hearthRumble.start();
        rumbleLfo.start();

        // Тёплое приглушённое дыхание пламени
        const warmFlame = ctx.createBufferSource();
        warmFlame.buffer = noiseBuffer;
        warmFlame.loop = true;

        const flameLp = ctx.createBiquadFilter();
        flameLp.type = 'lowpass';
        flameLp.frequency.value = 240;

        const flameGain = ctx.createGain();
        flameGain.gain.value = 0.18;

        warmFlame.connect(flameLp);
        flameLp.connect(flameGain);
        flameGain.connect(masterGain);
        warmFlame.start();

        wa.nodes.push(
          hearthRumble,
          rumbleLp,
          rumbleLfo,
          rumbleLfoGain,
          rumbleGain,
          warmFlame,
          flameLp,
          flameGain
        );

        const softEmberTimer = setInterval(() => {
          if (!wa.ctx || wa.activeMode !== 'embers') return;
          const now = wa.ctx.currentTime;

          // Редкий, очень мягкий приглушённый треск тлеющего уголька
          if (Math.random() < 0.45) {
            const dur = 0.025 + Math.random() * 0.025;
            const popBuf = wa.ctx.createBuffer(
              1,
              Math.ceil(wa.ctx.sampleRate * dur),
              wa.ctx.sampleRate
            );
            const ch = popBuf.getChannelData(0);
            for (let s = 0; s < ch.length; s++) {
              const progress = s / ch.length;
              const env = Math.sin(progress * Math.PI) * Math.pow(1 - progress, 1.8);
              ch[s] = (Math.random() * 2 - 1) * env;
            }

            const popSrc = wa.ctx.createBufferSource();
            popSrc.buffer = popBuf;

            const softLp = wa.ctx.createBiquadFilter();
            softLp.type = 'lowpass';
            softLp.frequency.setValueAtTime(340 + Math.random() * 220, now);

            const popGain = wa.ctx.createGain();
            popGain.gain.setValueAtTime(0.05 + Math.random() * 0.05, now);

            popSrc.connect(softLp);
            softLp.connect(popGain);
            popGain.connect(masterGain);
            popSrc.start(now);
          }
        }, 550);
        wa.timers.push(softEmberTimer);
      } else if (mode === 'night') {
        const breezeSrc = ctx.createBufferSource();
        breezeSrc.buffer = noiseBuffer;
        breezeSrc.loop = true;

        const nightLp = ctx.createBiquadFilter();
        nightLp.type = 'lowpass';
        nightLp.frequency.value = 320;

        const nightGain = ctx.createGain();
        nightGain.gain.value = 0.14;

        breezeSrc.connect(nightLp);
        nightLp.connect(nightGain);
        nightGain.connect(masterGain);
        breezeSrc.start();
        wa.nodes.push(breezeSrc, nightLp, nightGain);

        const cricketTimer = setInterval(() => {
          if (!wa.ctx || wa.activeMode !== 'night') return;
          const now = wa.ctx.currentTime;
          for (let i = 0; i < 3; i++) {
            const startAt = now + i * 0.09;
            const chirp = wa.ctx.createOscillator();
            chirp.type = 'sine';
            chirp.frequency.setValueAtTime(4100, startAt);

            const cGain = wa.ctx.createGain();
            cGain.gain.setValueAtTime(0.0001, startAt);
            cGain.gain.linearRampToValueAtTime(0.025, startAt + 0.015);
            cGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.065);

            chirp.connect(cGain);
            cGain.connect(masterGain);
            chirp.start(startAt);
            chirp.stop(startAt + 0.07);
          }
        }, 3400);
        wa.timers.push(cricketTimer);
      }
    }

    try {
      masterGain.gain.setTargetAtTime(0.18 + intensity * 0.55, ctx.currentTime, 0.12);
    } catch {}
  }, [roomCode, Boolean(roomData), roomData?.weatherType, roomData?.weatherIntensity, localWeatherEnabled, weatherSoundEnabled]);

  useEffect(() => {
    return () => {
      stopWeatherAudioNodes();
      if (weatherAudioRef.current.ctx) {
        weatherAudioRef.current.ctx.close().catch(() => {});
        weatherAudioRef.current.ctx = null;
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

  // Реал-тайм синхронизация линейки и черновика рисования через Firestore
  const liveRuler = roomData?.liveRuler || null;
  const liveDrawing = roomData?.liveDrawing || null;
  const lastLiveSyncRef = useRef(0);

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

  const [enemyForm, setEnemyForm] = useState({
    name: 'Гоблин',
    avatar: '',
    color: '#ef4444',
    size: 1,
    hp: 7,
    ac: 15,
    initiative: 12
  });

  const [mapUrlInput, setMapUrlInput] = useState('');
  const [newMapTitle, setNewMapTitle] = useState('');
  const [selectedBestiaryId, setSelectedBestiaryId] = useState('');
  const [bestiaryDropdownOpen, setBestiaryDropdownOpen] = useState(false);
  const bestiaryDropdownRef = useRef(null);
  const [openConditionMenuTokenId, setOpenConditionMenuTokenId] = useState(null);
  const [conditionMenuPos, setConditionMenuPos] = useState({ top: 0, left: 0 });
  const [mapImageBounds, setMapImageBounds] = useState(null);
  const viewportRef = useRef(null);

  useEffect(() => {
    if (!roomData?.mapImage) {
      setMapImageBounds(null);
    }
  }, [roomData?.mapImage]);

  useEffect(() => {
    if (!bestiaryDropdownOpen) return;
    const handleOutside = (e) => {
      if (bestiaryDropdownRef.current && !bestiaryDropdownRef.current.contains(e.target)) {
        setBestiaryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [bestiaryDropdownOpen]);

  useEffect(() => {
    if (!openConditionMenuTokenId) return;
    const handleCloseCondMenu = (e) => {
      if (
        !e.target.closest?.('[data-condition-picker]') &&
        !e.target.closest?.('[data-condition-menu-portal]')
      ) {
        setOpenConditionMenuTokenId(null);
      }
    };
    const handleRepositionOrClose = () => {
      setOpenConditionMenuTokenId(null);
    };
    document.addEventListener('mousedown', handleCloseCondMenu);
    document.addEventListener('touchstart', handleCloseCondMenu);
    window.addEventListener('resize', handleRepositionOrClose);
    window.addEventListener('scroll', handleRepositionOrClose, true);
    return () => {
      document.removeEventListener('mousedown', handleCloseCondMenu);
      document.removeEventListener('touchstart', handleCloseCondMenu);
      window.removeEventListener('resize', handleRepositionOrClose);
      window.removeEventListener('scroll', handleRepositionOrClose, true);
    };
  }, [openConditionMenuTokenId]);

  const persistActiveRoom = async (code) => {
    if (!user) return;
    try {
      if (code) {
        window.localStorage?.setItem(`arcane_vtt_room_${appId}_${user.uid}`, code);
      } else {
        window.localStorage?.removeItem(`arcane_vtt_room_${appId}_${user.uid}`);
      }
    } catch {}
    const nextSaved = code
      ? Array.from(new Set([code, ...(profile.savedRooms || [])])).slice(0, 8)
      : profile.savedRooms || [];
    await updateProfile({ activeRoomId: code, savedRooms: nextSaved });
  };

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || !roomCode || !roomData) return;

    const handleNativeWheel = (e) => {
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
  }, [roomCode, Boolean(roomData)]);

  const handleCreateRoom = async () => {
    if (!user || !canCreateRoom) {
      showToast('Создавать комнаты может только пользователь в роли Мастера.');
      return;
    }
    const code = generateCode();
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', code);
    await setDoc(roomRef, {
      code,
      hostId: user.uid,
      hostName: profile.displayName,
      mapImage: '',
      activeMapId: '',
      maps: [],
      gridEnabled: true,
      gridType: 'square',
      gridSize: 50,
      gridOffsetX: 0,
      gridOffsetY: 0,
      gridColor: '#f59e0b',
      gridOpacity: 0.35,
      weatherType: 'none',
      weatherIntensity: 0.65,
      activeTurnIndex: 0,
      round: 1,
      drawings: [],
      liveRuler: null,
      liveDrawing: null,
      members: {
        [user.uid]: {
          uid: user.uid,
          name: profile.displayName,
          role: 'dm',
          characterId: '',
          joinedAt: Date.now(),
          online: true
        }
      },
      createdAt: Date.now()
    });
    setRoomCode(code);
    setRoomInput(code);
    await persistActiveRoom(code);
    showToast(`Постоянное лобби ${code} создано! Передайте код игрокам.`);
  };

  const joinRoomByCode = async (rawCode) => {
    if (!user || !rawCode?.trim()) return;
    const code = rawCode.trim().toUpperCase();
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', code);
    const snap = await getDoc(roomRef);
    if (!snap.exists()) {
      showToast(`Комната с кодом ${code} не найдена!`);
      return;
    }

    const targetRoom = snap.data();
    const isHost = targetRoom.hostId === user.uid || profile.role === 'dm';

    await updateDoc(roomRef, {
      [`members.${user.uid}`]: {
        uid: user.uid,
        name: isHost ? profile.displayName : activeChar?.name || profile.displayName,
        role: isHost ? 'dm' : 'player',
        characterId: isHost ? '' : activeChar?.id || '',
        joinedAt: targetRoom.members?.[user.uid]?.joinedAt || Date.now(),
        online: true
      }
    });

    setRoomCode(code);
    setRoomInput(code);
    await persistActiveRoom(code);

    if (!isHost && activeChar) {
      const tokenId = `player_${user.uid}_${activeChar.id}`;
      const tokenRef = doc(db, 'artifacts', appId, 'public', 'data', `vtt_tokens_${code}`, tokenId);
      const existing = await getDoc(tokenRef);
      const dexMod = getModifier(activeChar.stats?.dex);
      const autoInit = Math.floor(Math.random() * 20) + 1 + dexMod + (Number(activeChar.initiativeBonus) || 0);

      await setDoc(
        tokenRef,
        {
          ownerId: user.uid,
          type: 'player',
          name: activeChar.name,
          avatar: activeChar.avatar || '',
          color: '#38bdf8',
          size: 1,
          hpCurrent: activeChar.hpCurrent ?? 10,
          hpMax: activeChar.hpMax ?? 10,
          ac: activeChar.ac ?? 10,
          initiative: existing.exists() ? existing.data().initiative : autoInit,
          x: existing.exists() ? existing.data().x : 100,
          y: existing.exists() ? existing.data().y : 100
        },
        { merge: true }
      );
    }
    showToast(`Вы подключены к лобби ${code}`);
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    await joinRoomByCode(roomInput);
  };

  const handleLeaveLobbyPermanently = async () => {
    if (!user || !roomCode) return;
    const code = roomCode;
    try {
      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', code);
      const snap = await getDoc(roomRef);
      if (snap.exists()) {
        const nextMembers = { ...(snap.data().members || {}) };
        delete nextMembers[user.uid];
        await updateDoc(roomRef, { members: nextMembers });
      }
      const myTokens = tokens.filter((t) => t.ownerId === user.uid && t.type === 'player');
      await Promise.all(
        myTokens.map((t) => deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `vtt_tokens_${code}`, t.id)))
      );
    } catch (err) {
      console.error('Ошибка при выходе из лобби:', err);
    }
    const nextSaved = (profile.savedRooms || []).filter((c) => c !== code);
    try {
      window.localStorage?.removeItem(`arcane_vtt_room_${appId}_${user.uid}`);
    } catch {}
    await updateProfile({ activeRoomId: '', savedRooms: nextSaved });
    setRoomCode('');
    showToast('Вы вышли из лобби.');
  };

  const handleStepOutToMenu = () => {
    setRoomCode('');
    showToast('Сессия сохранена. Вы можете вернуться в неё в любой момент.');
  };

  const updateRoomSettings = async (patch) => {
    if (!user || !roomCode || !isRoomDM) return;
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
    await updateDoc(roomRef, patch);
  };

  const applyMapToRoom = async (mapImageUrl, mapId = '', title = '') => {
    await updateRoomSettings({
      mapImage: mapImageUrl || '',
      activeMapId: mapId || ''
    });
    if (title) {
      showToast(`Активирована карта: «${title}»`);
    }
  };

  const saveMapToLibrary = async (imageUrl, customTitle = '') => {
    if (!isRoomDM || !imageUrl?.trim()) return;
    const existingMaps = Array.isArray(roomData?.maps) ? roomData.maps : [];
    const cleanTitle =
      customTitle.trim() || newMapTitle.trim() || `Карта #${existingMaps.length + 1}`;
    const newMapItem = {
      id: 'map_' + Date.now().toString() + Math.random().toString(36).slice(2, 5),
      title: cleanTitle,
      image: imageUrl.trim()
    };
    const nextMaps = [...existingMaps, newMapItem];
    await updateRoomSettings({
      maps: nextMaps,
      activeMapId: newMapItem.id,
      mapImage: newMapItem.image
    });
    setNewMapTitle('');
    showToast(`Карта «${cleanTitle}» добавлена в список лобби!`);
  };

  const handleSelectSavedMap = async (mapItem) => {
    if (!isRoomDM || !mapItem) return;
    await applyMapToRoom(mapItem.image, mapItem.id, mapItem.title);
  };

  const handleDeleteSavedMap = async (mapId) => {
    if (!isRoomDM) return;
    const existingMaps = Array.isArray(roomData?.maps) ? roomData.maps : [];
    const nextMaps = existingMaps.filter((m) => m.id !== mapId);
    const patch = { maps: nextMaps };
    if (roomData?.activeMapId === mapId) {
      const fallback = nextMaps[0] || null;
      patch.activeMapId = fallback ? fallback.id : '';
      patch.mapImage = fallback ? fallback.image : '';
    }
    await updateRoomSettings(patch);
    showToast('Карта удалена из набора лобби');
  };

  const handleMapFileUpload = (e) => {
    if (!isRoomDM) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = async () => {
        const MAX_DIM = 1400;
        let w = img.width;
        let h = img.height;
        if (w > MAX_DIM || h > MAX_DIM) {
          if (w > h) {
            h = Math.round((h * MAX_DIM) / w);
            w = MAX_DIM;
          } else {
            w = Math.round((w * MAX_DIM) / h);
            h = MAX_DIM;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.72);
        await saveMapToLibrary(compressedDataUrl, newMapTitle.trim() || file.name.replace(/\.[^.]+$/, ''));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddEnemyToken = async (e) => {
    e.preventDefault();
    if (!user || !roomCode || !isRoomDM || !enemyForm.name.trim()) return;
    const tokensCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_tokens_${roomCode}`);
    await addDoc(tokensCol, {
      ownerId: user.uid,
      type: 'enemy',
      name: enemyForm.name,
      avatar: enemyForm.avatar || '',
      color: enemyForm.color,
      size: Number(enemyForm.size) || 1,
      hpCurrent: Number(enemyForm.hp) || 10,
      hpMax: Number(enemyForm.hp) || 10,
      ac: Number(enemyForm.ac) || 12,
      initiative: Number(enemyForm.initiative) || 10,
      conditions: [],
      hideStats: true,
      x: 150,
      y: 150
    });
    setEnemyForm((prev) => ({ ...prev, avatar: '' }));
    setSelectedBestiaryId('');
    showToast(`Добавлен токен: ${enemyForm.name}`);
  };

  const handleSelectFromBestiary = (monsterId) => {
    setSelectedBestiaryId(monsterId);
    if (!monsterId) return;
    const monster = (bestiaryEntries || []).find((m) => m.id === monsterId);
    if (!monster) return;

    const dexMod = getModifier(monster.stats?.dex ?? 10);
    const rolledInit = Math.floor(Math.random() * 20) + 1 + dexMod;
    const sizeNum =
      monster.size === 'Огромный' || monster.size === 'Громадный'
        ? 3
        : monster.size === 'Большой'
        ? 2
        : 1;

    setEnemyForm({
      name: monster.name || 'Существо',
      avatar: monster.avatar || '',
      color: '#ef4444',
      size: sizeNum,
      hp: Number(monster.hp) || 10,
      ac: Number(monster.ac) || 12,
      initiative: rolledInit
    });
    showToast(`Загружен шаблон «${monster.name}» (инициатива ${rolledInit})`);
  };

  const handleEnemyAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 256, 0.78);
      setEnemyForm((prev) => ({ ...prev, avatar: dataUrl }));
      showToast('Портрет врага загружен!');
    } catch {
      showToast('Не удалось обработать изображение.');
    }
  };

  const saveDrawingsToRoom = async (nextDrawings) => {
    if (!user || !roomCode) return;
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
    await updateDoc(roomRef, { drawings: nextDrawings });
  };

  const handleClearMyDrawings = async () => {
    const current = roomData?.drawings || [];
    const filtered = current.filter((d) => d.ownerId !== user?.uid);
    await saveDrawingsToRoom(filtered);
    showToast('Ваши рисунки и шаблоны очищены.');
  };

  const handleClearAllDrawings = async () => {
    if (!isRoomDM) return;
    setSelectedDrawingId(null);
    await saveDrawingsToRoom([]);
    showToast('Все рисунки на карте очищены Мастером.');
  };

  const handleUndoLastDrawing = async () => {
    const current = roomData?.drawings || [];
    if (current.length === 0) return;

    let idxToRemove = -1;
    if (isRoomDM) {
      idxToRemove = current.length - 1;
    } else {
      for (let i = current.length - 1; i >= 0; i--) {
        if (current[i].ownerId === user?.uid) {
          idxToRemove = i;
          break;
        }
      }
    }

    if (idxToRemove === -1) {
      showToast('У вас нет рисунков для отмены.');
      return;
    }

    const removed = current[idxToRemove];
    if (selectedDrawingId === removed?.id) {
      setSelectedDrawingId(null);
    }
    const next = current.filter((_, idx) => idx !== idxToRemove);
    await saveDrawingsToRoom(next);
    showToast('Последний рисунок удалён.');
  };

  const handleDeleteSingleDrawing = async (drawingId) => {
    const current = roomData?.drawings || [];
    const target = current.find((d) => d.id === drawingId);
    if (!target) return;
    if (!isRoomDM && target.ownerId !== user?.uid) return;
    if (selectedDrawingId === drawingId) setSelectedDrawingId(null);
    await saveDrawingsToRoom(current.filter((d) => d.id !== drawingId));
  };

  const updateToken = async (tokenId, patch) => {
    if (!user || !roomCode) return;
    const target = tokens.find((t) => t.id === tokenId);
    if (!target) return;
    if (!isRoomDM && target.ownerId !== user?.uid) return;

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
    if (!isRoomDM && token.ownerId !== user.uid) return;
    const current = Array.isArray(token.conditions) ? token.conditions : [];
    const exists = current.includes(conditionId);
    const next = exists
      ? current.filter((c) => c !== conditionId)
      : [...current, conditionId];
    await updateToken(token.id, { conditions: next });
  };

  const handleCloseRoom = async () => {
    if (!user || !roomCode || !isRoomDM) return;
    const code = roomCode;
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', code));
    const nextSaved = (profile.savedRooms || []).filter((c) => c !== code);
    try {
      window.localStorage?.removeItem(`arcane_vtt_room_${appId}_${user.uid}`);
    } catch {}
    await updateProfile({ activeRoomId: '', savedRooms: nextSaved });
    setRoomCode('');
    showToast('Лобби закрыто и удалено для всех участников.');
  };

  const sortedCombatants = [...tokens].sort((a, b) => (b.initiative || 0) - (a.initiative || 0));

  const nextTurn = async () => {
    if (!isRoomDM || sortedCombatants.length === 0) return;
    const curIdx = roomData?.activeTurnIndex || 0;
    let nextIdx = curIdx + 1;
    let nextRound = roomData?.round || 1;
    if (nextIdx >= sortedCombatants.length) {
      nextIdx = 0;
      nextRound += 1;
    }
    await updateRoomSettings({ activeTurnIndex: nextIdx, round: nextRound });
  };

  const resetCombatRounds = async () => {
    if (!isRoomDM) return;
    await updateRoomSettings({ activeTurnIndex: 0, round: 1 });
    showToast('Раунды и порядок хода сброшены (Раунд 1).');
  };

  const screenToWorld = (clientX, clientY) => {
    if (!viewportRef.current) return { x: 0, y: 0 };
    const rect = viewportRef.current.getBoundingClientRect();
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom
    };
  };

  const handlePointerDownCanvas = (e) => {
    if (e.button !== 0 && e.type !== 'touchstart') return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const worldPos = { x: Math.round(screenToWorld(clientX, clientY).x), y: Math.round(screenToWorld(clientX, clientY).y) };

    if (tool === 'move' && selectedDrawingId) {
      setSelectedDrawingId(null);
    }

    if (tool === 'ruler') {
      setRulerStart(worldPos);
      setRulerEnd(worldPos);
      lastLiveSyncRef.current = Date.now();
      syncLiveRuler({
        ownerId: user?.uid || 'anon',
        ownerName: profile.displayName,
        start: worldPos,
        end: worldPos
      });
      return;
    }

    if (['freehand', 'circle', 'cone', 'line', 'square'].includes(tool)) {
      const draft = {
        id: 'draw_' + Date.now().toString() + Math.random().toString(36).slice(2, 5),
        ownerId: user?.uid || 'anon',
        ownerName: profile.displayName,
        type: tool,
        color: drawColor,
        start: worldPos,
        end: worldPos,
        points: [worldPos]
      };
      setActiveDrawing(draft);
      lastLiveSyncRef.current = Date.now();
      syncLiveDrawing(draft);
      return;
    }

    setIsPanning(true);
    setPanStart({ x: clientX - pan.x, y: clientY - pan.y });
  };

  const handlePointerDownToken = (e, token) => {
    e.stopPropagation();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const curPos = localTokenPos[token.id] || { x: token.x || 0, y: token.y || 0 };
    const gsCur = roomData?.gridSize || 50;
    const tokenPx = gsCur * (token.size || 1);
    const tokenCenter = {
      x: Math.round(curPos.x + tokenPx / 2),
      y: Math.round(curPos.y + tokenPx / 2)
    };

    if (tool === 'ruler') {
      setRulerStart(tokenCenter);
      setRulerEnd(tokenCenter);
      lastLiveSyncRef.current = Date.now();
      syncLiveRuler({
        ownerId: user?.uid || 'anon',
        ownerName: profile.displayName,
        start: tokenCenter,
        end: tokenCenter
      });
      return;
    }

    if (['freehand', 'circle', 'cone', 'line', 'square'].includes(tool)) {
      const worldPos = {
        x: Math.round(screenToWorld(clientX, clientY).x),
        y: Math.round(screenToWorld(clientX, clientY).y)
      };
      const draft = {
        id: 'draw_' + Date.now().toString() + Math.random().toString(36).slice(2, 5),
        ownerId: user?.uid || 'anon',
        ownerName: profile.displayName,
        type: tool,
        color: drawColor,
        start: worldPos,
        end: worldPos,
        points: [worldPos]
      };
      setActiveDrawing(draft);
      lastLiveSyncRef.current = Date.now();
      syncLiveDrawing(draft);
      return;
    }

    if (tool !== 'move') return;
    if (!isRoomDM && token.ownerId !== user?.uid) {
      showToast('Вы можете перемещать только своего персонажа.');
      return;
    }
    const worldPos = screenToWorld(clientX, clientY);

    setDraggingTokenId(token.id);
    setDragOriginPos({ x: curPos.x, y: curPos.y });
    setDragOffset({ x: worldPos.x - curPos.x, y: worldPos.y - curPos.y });
  };

  const handlePointerDownDrawing = (e, drawing, mode = 'move') => {
    e.stopPropagation();
    if (tool !== 'move') return;
    if (!isRoomDM && drawing.ownerId !== user?.uid) {
      showToast('Вы можете изменять только свои рисунки.');
      return;
    }
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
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
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const rawWorld = screenToWorld(clientX, clientY);
    const worldPos = { x: Math.round(rawWorld.x), y: Math.round(rawWorld.y) };

    if (editingDrawingAction) {
      const { mode, pointerStart, original } = editingDrawingAction;
      const dx = worldPos.x - pointerStart.x;
      const dy = worldPos.y - pointerStart.y;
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
        } else {
          updated.end = { x: worldPos.x, y: worldPos.y };
        }
      }

      setLocalDrawingOverride(updated);
      return;
    }

    if (tool === 'ruler' && rulerStart) {
      setRulerEnd(worldPos);
      const now = Date.now();
      if (now - lastLiveSyncRef.current >= 65) {
        lastLiveSyncRef.current = now;
        syncLiveRuler({
          ownerId: user?.uid || 'anon',
          ownerName: profile.displayName,
          start: rulerStart,
          end: worldPos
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
        nextDraft = {
          ...activeDrawing,
          end: worldPos
        };
        setActiveDrawing(nextDraft);
      }

      if (nextDraft) {
        const now = Date.now();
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
      let nx = rawWorld.x - dragOffset.x;
      let ny = rawWorld.y - dragOffset.y;

      if (snapToGrid && roomData?.gridEnabled) {
        const gs = roomData.gridSize || 50;
        const ox = roomData.gridOffsetX || 0;
        const oy = roomData.gridOffsetY || 0;
        nx = Math.round((nx - ox) / gs) * gs + ox;
        ny = Math.round((ny - oy) / gs) * gs + oy;
      }

      setLocalTokenPos((prev) => ({ ...prev, [draggingTokenId]: { x: nx, y: ny } }));
      return;
    }

    if (isPanning) {
      setPan({ x: clientX - panStart.x, y: clientY - panStart.y });
    }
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
      const id = draggingTokenId;
      setDraggingTokenId(null);
      setDragOriginPos(null);
      if (finalPos) {
        await updateToken(id, { x: Math.round(finalPos.x), y: Math.round(finalPos.y) });
        setLocalTokenPos((prev) => {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        });
      }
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

  const renderDrawingShape = (rawD, isPreview = false) => {
    const d = !isPreview && localDrawingOverride?.id === rawD.id ? localDrawingOverride : rawD;
    if (!d || !d.start) return null;
    const gs = roomData?.gridSize || 50;
    const sx = d.start.x;
    const sy = d.start.y;
    const ex = d.end?.x ?? sx;
    const ey = d.end?.y ?? sy;
    const dx = ex - sx;
    const dy = ey - sy;
    const distPx = Math.hypot(dx, dy);
    const distFeet = Math.round((distPx / gs) * 5);
    const color = d.color || '#f97316';
    const canEdit = !isPreview && tool === 'move' && (isRoomDM || d.ownerId === user?.uid);
    const isSelected = !isPreview && selectedDrawingId === d.id && canEdit;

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
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            opacity="0.7"
          />
          <g
            transform={`translate(${sx}, ${sy})`}
            onMouseDown={(e) => handlePointerDownDrawing(e, d, 'move')}
            onTouchStart={(e) => handlePointerDownDrawing(e, d, 'move')}
            className="cursor-move"
          >
            <circle r="10" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
            <circle r="3.5" fill="#f59e0b" />
          </g>
          <g
            transform={`translate(${handleX}, ${handleY})`}
            onMouseDown={(e) => handlePointerDownDrawing(e, d, 'resize')}
            onTouchStart={(e) => handlePointerDownDrawing(e, d, 'resize')}
            className="cursor-nwse-resize"
          >
            <circle r="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
            <circle r="3.5" fill="#38bdf8" />
          </g>
          <g
            transform={`translate(${sx + 22}, ${sy - 22})`}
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
            <circle r="10" fill="#9f1239" stroke="#fda4af" strokeWidth="1.5" />
            <text x="0" y="4" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">
              ×
            </text>
          </g>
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
            r={distPx}
            fill={color}
            fillOpacity={isSelected ? 0.3 : 0.22}
            stroke={isSelected ? '#ffffff' : color}
            strokeWidth={isSelected ? '3' : '2.5'}
            strokeDasharray={isPreview ? '6 4' : undefined}
          />
          <circle cx={sx} cy={sy} r="4" fill={color} />
          {distFeet > 0 && (
            <g transform={`translate(${sx}, ${sy - distPx - 12})`} className="pointer-events-none">
              <rect x="-46" y="-11" width="92" height="20" rx="5" fill="#0f172a" stroke={color} />
              <text x="0" y="3" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">
                R: {distFeet} фт. (Ø{distFeet * 2})
              </text>
            </g>
          )}
          {renderEditControls()}
        </g>
      );
    }

    if (d.type === 'cone') {
      const angle = Math.atan2(dy, dx);
      const halfAngle = (26.5 * Math.PI) / 180;
      const x1 = sx + distPx * Math.cos(angle - halfAngle);
      const y1 = sy + distPx * Math.sin(angle - halfAngle);
      const x2 = sx + distPx * Math.cos(angle + halfAngle);
      const y2 = sy + distPx * Math.sin(angle + halfAngle);
      return (
        <g
          key={d.id}
          onMouseDown={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
          onTouchStart={(e) => canEdit && handlePointerDownDrawing(e, d, 'move')}
          className={canEdit ? 'cursor-move pointer-events-auto' : 'pointer-events-none'}
        >
          <polygon
            points={`${sx},${sy} ${x1},${y1} ${x2},${y2}`}
            fill={color}
            fillOpacity={isSelected ? 0.33 : 0.25}
            stroke={isSelected ? '#ffffff' : color}
            strokeWidth={isSelected ? '3' : '2.5'}
            strokeDasharray={isPreview ? '6 4' : undefined}
          />
          {distFeet > 0 && (
            <g transform={`translate(${ex}, ${ey - 14})`} className="pointer-events-none">
              <rect x="-38" y="-11" width="76" height="20" rx="5" fill="#0f172a" stroke={color} />
              <text x="0" y="3" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">
                Конус {distFeet} фт.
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
          {distFeet > 0 && (
            <g transform={`translate(${(sx + ex) / 2}, ${(sy + ey) / 2 - 14})`} className="pointer-events-none">
              <rect x="-36" y="-11" width="72" height="20" rx="5" fill="#0f172a" stroke={color} />
              <text x="0" y="3" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">
                Луч {distFeet} фт.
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
      const wFeet = Math.round((rw / gs) * 5);
      const hFeet = Math.round((rh / gs) * 5);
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
          {(wFeet > 0 || hFeet > 0) && (
            <g transform={`translate(${rx + rw / 2}, ${ry - 12})`} className="pointer-events-none">
              <rect x="-42" y="-11" width="84" height="20" rx="5" fill="#0f172a" stroke={color} />
              <text x="0" y="3" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">
                {wFeet}×{hFeet} фт.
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

  const activeRulerStart = rulerStart || (liveRuler?.ownerId !== user?.uid ? liveRuler?.start : null);
  const activeRulerEnd = rulerEnd || (liveRuler?.ownerId !== user?.uid ? liveRuler?.end : null);

  const getRulerDistance = () => {
    if (!activeRulerStart || !activeRulerEnd) return null;
    const gs = roomData?.gridSize || 50;
    const dx = activeRulerEnd.x - activeRulerStart.x;
    const dy = activeRulerEnd.y - activeRulerStart.y;
    const px = Math.hypot(dx, dy);
    const cells = Math.round((px / gs) * 10) / 10;
    const feet = Math.round((px / gs) * 5);
    return { cells, feet };
  };

  if (!roomCode || !roomData) {
    const myPersistentRooms = allRoomsList.filter(
      (r) =>
        r.hostId === user?.uid ||
        Boolean(r.members?.[user?.uid]) ||
        (profile.savedRooms || []).includes(r.code)
    );

    return (
      <div className="max-w-2xl mx-auto py-8 space-y-6">
        <div className="bg-slate-900 border border-amber-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center mx-auto text-amber-400">
              <Sword className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-amber-300">Тактический Боевой Стол (VTT)</h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
              Постоянные лобби с синхронизацией карты, сетки, AoE-шаблонов заклинаний и токенов в реальном времени.
            </p>
          </div>

          {myPersistentRooms.length > 0 && (
            <div className="bg-slate-950/90 border border-amber-500/25 rounded-2xl p-4 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <DoorOpen className="w-4 h-4" /> Ваши активные лобби (постоянные сессии)
              </div>
              <div className="space-y-2">
                {myPersistentRooms.map((r) => {
                  const isOwner = r.hostId === user?.uid;
                  const membersCount = Object.values(r.members || {}).filter(
                    (m) => m.uid !== r.hostId && m.role !== 'dm'
                  ).length;
                  return (
                    <div
                      key={r.code}
                      className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 rounded-xl px-3.5 py-2.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-extrabold text-sm text-amber-300 tracking-wider">
                            {r.code}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isOwner
                                ? 'bg-purple-950 text-purple-300 border border-purple-500/30'
                                : 'bg-sky-950 text-sky-300 border border-sky-500/30'
                            }`}
                          >
                            {isOwner ? 'Вы Мастер' : 'Игрок в лобби'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Ведущий: {r.hostName || 'Мастер'} • Игроков: {membersCount}
                        </p>
                      </div>
                      <button
                        onClick={() => joinRoomByCode(r.code)}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all"
                      >
                        Вернуться за стол
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              className={`p-5 rounded-2xl border space-y-4 ${
                canCreateRoom
                  ? 'bg-purple-950/25 border-purple-500/40'
                  : 'bg-slate-950/60 border-slate-800 opacity-75'
              }`}
            >
              <div className="flex items-center gap-2 text-purple-300 font-bold text-sm">
                <Crown className="w-5 h-5 text-amber-400" />
                <span>Создать стол (Для Мастера)</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Создайте постоянное лобби, загрузите карту сражения, настройте сетку и добавьте врагов.
              </p>
              <button
                onClick={handleCreateRoom}
                disabled={!canCreateRoom}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs transition-all shadow-lg shadow-amber-500/15"
              >
                {canCreateRoom
                  ? 'Создать постоянное лобби'
                  : 'Переключите роль на «Мастер» в шапке'}
              </button>
            </div>

            <form
              onSubmit={handleJoinRoom}
              className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4"
            >
              <div className="flex items-center gap-2 text-sky-300 font-bold text-sm">
                <Users className="w-5 h-5" />
                <span>Войти в лобби (Для Игрока)</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Введите 6-значный код от Мастера. Вы останетесь в лобби до нажатия кнопки «Выйти из комнаты».
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={8}
                  placeholder="КОД ЛОББИ"
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 font-mono text-sm uppercase tracking-widest text-amber-300 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs"
                >
                  Войти
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const gs = roomData.gridSize || 50;
  const gOffX = roomData.gridOffsetX || 0;
  const gOffY = roomData.gridOffsetY || 0;
  const hasMapImage = Boolean(roomData.mapImage);
  const gridAreaWidth = hasMapImage
    ? mapImageBounds?.width || 1400
    : 1400;
  const gridAreaHeight = hasMapImage
    ? mapImageBounds?.height || 1000
    : 1000;
  const drawingsList = roomData.drawings || [];
  const membersList = Object.values(roomData.members || {}).filter(
    (m) => m.uid !== roomData.hostId && m.role !== 'dm'
  );

  // Проверка по правилам D&D 5e: ослеплён ли текущий игрок (его активный токен)
  const myOwnedTokens = tokens.filter((t) => t.ownerId === user?.uid && t.type === 'player');
  const myPrimaryToken =
    myOwnedTokens.find((t) => activeChar && t.id === `player_${user?.uid}_${activeChar.id}`) ||
    myOwnedTokens[0] ||
    null;
  const isViewerBlinded =
    !isRoomDM &&
    Boolean(myPrimaryToken && Array.isArray(myPrimaryToken.conditions) && myPrimaryToken.conditions.includes('blinded'));

  return (
    <div className="space-y-4">
      <div className="relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen space-y-4">
        <div className="relative">
          <div
            ref={viewportRef}
            onMouseDown={handlePointerDownCanvas}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
            onTouchStart={handlePointerDownCanvas}
            onTouchMove={handlePointerMove}
            onTouchEnd={handlePointerUp}
            className={`relative w-full h-[80vh] min-h-[600px] max-h-[900px] bg-slate-950 border-y-2 border-slate-800 overflow-hidden select-none overscroll-contain touch-none shadow-inner ${
              tool !== 'move' ? 'cursor-crosshair' : isPanning ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
                width: '2400px',
                height: '2400px'
              }}
              className="relative"
            >
              {roomData.mapImage ? (
                <img
                  src={roomData.mapImage}
                  alt="Боевая карта"
                  draggable={false}
                  onLoad={(e) => {
                    const imgEl = e.currentTarget;
                    if (imgEl.naturalWidth && imgEl.naturalHeight) {
                      setMapImageBounds({
                        width: imgEl.naturalWidth,
                        height: imgEl.naturalHeight
                      });
                    }
                  }}
                  className="block max-w-none pointer-events-none"
                />
              ) : (
                <div className="w-[1400px] h-[1000px] bg-slate-900/60 border border-dashed border-slate-700 flex items-center justify-center text-slate-600 text-sm">
                  {isRoomDM
                    ? 'Загрузите карту в панели настроек ниже'
                    : 'Ожидание загрузки карты Мастером...'}
                </div>
              )}

              {roomData.gridEnabled && (
                <svg
                  style={{
                    width: `${gridAreaWidth}px`,
                    height: `${gridAreaHeight}px`,
                    opacity: roomData.gridOpacity ?? 0.35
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
                        stroke={roomData.gridColor || '#f59e0b'}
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
                {!activeDrawing && liveDrawing && liveDrawing.ownerId !== user?.uid && (
                  renderDrawingShape(liveDrawing, true)
                )}
              </svg>

              {tokens.map((t) => {
                const pos = localTokenPos[t.id] || { x: t.x || 100, y: t.y || 100 };
                const tokenPx = gs * (t.size || 1);
                const isBeingDragged = draggingTokenId === t.id && Boolean(dragOriginPos);
                const dragDistPx = isBeingDragged
                  ? Math.hypot(pos.x - dragOriginPos.x, pos.y - dragOriginPos.y)
                  : 0;
                const dragFeet = isBeingDragged ? Math.round((dragDistPx / gs) * 5) : 0;
                const heroSpeed =
                  t.ownerId === user?.uid && t.type === 'player' && activeChar?.speed
                    ? Number(activeChar.speed)
                    : null;
                const isOverSpeed = heroSpeed !== null && dragFeet > heroSpeed;
                const hpPct = Math.max(0, Math.min(100, ((t.hpCurrent || 0) / (t.hpMax || 1)) * 100));
                const isActiveTurn = sortedCombatants[roomData.activeTurnIndex || 0]?.id === t.id;
                const canDrag = isRoomDM || t.ownerId === user?.uid;
                const isStatsHiddenForPlayer =
                  !isRoomDM && t.type === 'enemy' && (t.hideStats ?? true);

                const condList = Array.isArray(t.conditions) ? t.conditions : [];
                const isBlinded = condList.includes('blinded');
                const isPoisoned = condList.includes('poisoned');
                const isProne = condList.includes('prone');
                const hasConcentration = condList.includes('concentration');
                const hasCover = condList.includes('cover');
                const isInvisible = condList.includes('invisible');

                // Невидимость D&D 5e: вражеский невидимый токен полностью скрыт от игроков
                if (!isRoomDM && t.type === 'enemy' && isInvisible) {
                  return null;
                }

                // Слепота D&D 5e: ослеплённый игрок не видит другие токены на поле (видит только свой токен)
                if (isViewerBlinded && t.ownerId !== user?.uid) {
                  return null;
                }

                return (
                  <div
                    key={t.id}
                    onMouseDown={(e) => handlePointerDownToken(e, t)}
                    onTouchStart={(e) => handlePointerDownToken(e, t)}
                    style={{
                      transform: `translate(${pos.x}px, ${pos.y}px)`,
                      width: `${tokenPx}px`,
                      height: `${tokenPx}px`
                    }}
                    className={`absolute top-0 left-0 group ${
                      tool === 'ruler'
                        ? 'cursor-crosshair'
                        : canDrag && tool === 'move'
                        ? 'cursor-grab active:cursor-grabbing'
                        : 'cursor-default'
                    }`}
                  >
                    {isActiveTurn && (
                      <div className="absolute -inset-1.5 rounded-full border-2 border-amber-400 animate-ping pointer-events-none" />
                    )}

                    {/* Аура отравления (зелёное свечение) */}
                    {isPoisoned && (
                      <div className="absolute -inset-1 rounded-full bg-emerald-500/25 ring-2 ring-emerald-400/70 pointer-events-none" />
                    )}

                    {/* Аура концентрации (фиолетовое кольцо) */}
                    {hasConcentration && (
                      <div className="absolute -inset-2 rounded-full border border-dashed border-purple-400/90 pointer-events-none" />
                    )}

                    {/* Аура укрытия (голубой щитовой контур) */}
                    {hasCover && (
                      <div className="absolute -inset-1 rounded-full ring-2 ring-sky-400/80 pointer-events-none" />
                    )}

                    <div
                      style={{ borderColor: t.color || '#38bdf8' }}
                      className={`w-full h-full rounded-full border-2 bg-slate-900 overflow-hidden shadow-lg flex items-center justify-center relative transition-transform duration-200 ${
                        isActiveTurn ? 'ring-2 ring-amber-400' : ''
                      } ${isInvisible ? 'opacity-45 border-dashed' : ''} ${
                        isProne ? 'rotate-90 scale-90' : ''
                      }`}
                    >
                      {t.avatar ? (
                        <img
                          src={t.avatar}
                          alt={t.name}
                          draggable={false}
                          className={`w-full h-full object-cover pointer-events-none ${
                            isBlinded ? 'grayscale brightness-75' : ''
                          }`}
                        />
                      ) : (
                        <span
                          style={{ color: t.color || '#38bdf8' }}
                          className="font-extrabold text-xs uppercase select-none"
                        >
                          {t.name?.slice(0, 2)}
                        </span>
                      )}

                      {isBlinded && (
                        <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center pointer-events-none">
                          <EyeOff className="w-4 h-4 text-slate-200" />
                        </div>
                      )}
                    </div>

                    {/* Плашка имени и ХП над токеном */}
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap bg-slate-950/90 border border-slate-800 px-1.5 py-0.5 rounded text-[10px] font-semibold text-slate-200 pointer-events-none shadow">
                      {t.name}
                      {!isStatsHiddenForPlayer && (
                        <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                          <div
                            style={{ width: `${hpPct}%` }}
                            className={`h-full ${
                              hpPct > 50 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-500' : 'bg-rose-500'
                            }`}
                          />
                        </div>
                      )}
                    </div>

                    {/* Компактные значки активных эффектов прямо под токеном */}
                    {condList.length > 0 && !isBeingDragged && (
                      <div className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-0.5 pointer-events-none z-10">
                        {condList.map((cid) => {
                          const meta = TOKEN_CONDITIONS.find((item) => item.id === cid);
                          if (!meta) return null;
                          return (
                            <span
                              key={cid}
                              className={`w-4 h-4 rounded-full border flex items-center justify-center text-[9px] leading-none shadow ${meta.badgeClass}`}
                            >
                              {meta.icon}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Пройденная дистанция при перетаскивании токена */}
                    {isBeingDragged && (
                      <div
                        className={`absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-lg border font-mono text-[11px] font-extrabold pointer-events-none shadow-lg z-30 ${
                          isOverSpeed
                            ? 'bg-rose-950/95 border-rose-500 text-rose-200'
                            : 'bg-slate-950/95 border-sky-400 text-sky-200'
                        }`}
                      >
                        {dragFeet} фт.
                        {heroSpeed !== null && (
                          <span className="opacity-75 font-normal"> / {heroSpeed}</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Линия пути перетаскиваемого токена от исходной клетки */}
              {draggingTokenId && dragOriginPos && (() => {
                const draggedToken = tokens.find((item) => item.id === draggingTokenId);
                if (!draggedToken) return null;
                const curDragPos = localTokenPos[draggingTokenId] || dragOriginPos;
                const half = (gs * (draggedToken.size || 1)) / 2;
                const sx = dragOriginPos.x + half;
                const sy = dragOriginPos.y + half;
                const ex = curDragPos.x + half;
                const ey = curDragPos.y + half;
                const distPx = Math.hypot(ex - sx, ey - sy);
                if (distPx < 2) return null;
                const feet = Math.round((distPx / gs) * 5);
                const heroSpeed =
                  draggedToken.ownerId === user?.uid &&
                  draggedToken.type === 'player' &&
                  activeChar?.speed
                    ? Number(activeChar.speed)
                    : null;
                const strokeCol = heroSpeed !== null && feet > heroSpeed ? '#f43f5e' : '#38bdf8';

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
                const labelText = rulerDist ? `${rulerDist.feet} фт. (${rulerDist.cells} кл.)` : '0 фт.';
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
            </div>

            {localWeatherEnabled && (
              <VttWeatherGpuOverlay
                mode={roomData.weatherType || 'none'}
                intensity={roomData.weatherIntensity ?? 0.65}
                pan={pan}
                zoom={zoom}
              />
            )}

            {/* Оверлей слепоты по правилам D&D 5e: ослеплённый персонаж не видит карту */}
            {isViewerBlinded && (
              <div className="absolute inset-0 z-15 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center pointer-events-none">
                <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center mb-3 shadow-2xl">
                  <EyeOff className="w-8 h-8 text-amber-400" />
                </div>
                <h4 className="text-base sm:text-lg font-extrabold text-slate-100">
                  Ваш персонаж ослеплён (Состояние: Ослеплён)
                </h4>
                <p className="text-xs sm:text-sm text-slate-400 max-w-md mt-1.5 leading-relaxed">
                  По правилам D&amp;D 5e вы ничего не видите и автоматически проваливаете проверки характеристик, связанные со зрением. Броски атаки совершаются с помехой, а атаки по вам — с преимуществом.
                </p>
                <span className="mt-3 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-amber-300">
                  Карта откроется автоматически, когда эффект «Ослеплён» будет снят
                </span>
              </div>
            )}

            {activeRulerStart && activeRulerEnd && (
              <div className="absolute top-3 left-3 bg-slate-900/95 border border-amber-500/50 px-3 py-1.5 rounded-xl text-xs font-mono text-amber-300 shadow-lg pointer-events-none">
                {liveRuler?.ownerId && liveRuler.ownerId !== user?.uid && (
                  <span className="text-amber-200 font-sans font-semibold mr-2">
                    {liveRuler.ownerName || 'Игрок'}:
                  </span>
                )}
                Дистанция: <strong>{getRulerDistance()?.feet} фт.</strong>
              </div>
            )}

            {/* Плавающая панель инструментов по центру вверху карты */}
            <div
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-24px)] flex flex-wrap items-center justify-center gap-1.5 bg-transparent border-none rounded-2xl shadow-2xl"
            >
              <div className="flex items-center bg-slate-950/90 border border-slate-800 rounded-xl p-1 gap-0.5">
                {[
                  { id: 'move', label: 'Токены', icon: Move },
                  { id: 'ruler', label: 'Линейка', icon: Ruler },
                  { id: 'freehand', label: 'Кисть', icon: Pencil },
                  { id: 'circle', label: 'Сфера', icon: Circle },
                  { id: 'cone', label: 'Конус', icon: Triangle },
                  { id: 'line', label: 'Линия', icon: Minus },
                  { id: 'square', label: 'Куб', icon: Square }
                ].map((item) => {
                  const IconComp = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setTool(item.id)}
                      title={item.label}
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                        tool === item.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <IconComp className="w-3.5 h-3.5" />
                      <span className="hidden xl:inline">{item.label}</span>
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
                      title={c.name}
                      className={`w-4 h-4 rounded-full transition-transform ${
                        drawColor === c.hex ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              )}

              {drawingsList.length > 0 && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={handleUndoLastDrawing}
                    className="px-2.5 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-[11px] font-semibold text-amber-300"
                    title="Убрать последний нарисованный элемент"
                  >
                    Убрать последний
                  </button>
                  <button
                    onClick={handleClearMyDrawings}
                    className="px-2.5 py-1 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300"
                    title="Удалить только ваши рисунки и шаблоны"
                  >
                    Очистить мои
                  </button>
                  {isRoomDM && (
                    <button
                      onClick={handleClearAllDrawings}
                      className="px-2.5 py-1 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/30 text-[11px] text-rose-300"
                      title="Очистить все рисунки на поле"
                    >
                      Стереть всё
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
                <Grid className="w-3.5 h-3.5" /> Сетка: {snapToGrid ? 'Вкл' : 'Выкл'}
              </button>

              {(roomData.weatherType && roomData.weatherType !== 'none') && (
                <>
                  <button
                    type="button"
                    onClick={() => setLocalWeatherEnabled((prev) => !prev)}
                    title={
                      localWeatherEnabled
                        ? 'Скрыть GPU-эффект погоды у себя'
                        : 'Показать GPU-эффект погоды'
                    }
                    className={`px-2.5 py-1 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                      localWeatherEnabled
                        ? 'bg-sky-950/70 border-sky-500/40 text-sky-300'
                        : 'bg-slate-950/90 border-slate-800 text-slate-500'
                    }`}
                  >
                    <CloudRain className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">
                      {localWeatherEnabled ? 'Эффекты: Вкл' : 'Эффекты: Выкл'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !weatherSoundEnabled;
                      setWeatherSoundEnabled(next);
                      if (next) {
                        ensureWeatherAudioContext();
                      }
                    }}
                    title={
                      weatherSoundEnabled
                        ? 'Выключить звук погоды'
                        : 'Включить звук погоды'
                    }
                    className={`px-2.5 py-1 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                      weatherSoundEnabled
                        ? 'bg-amber-950/70 border-amber-500/40 text-amber-300'
                        : 'bg-slate-950/90 border-slate-800 text-slate-500'
                    }`}
                  >
                    {weatherSoundEnabled ? (
                      <Volume2 className="w-3.5 h-3.5" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden md:inline">
                      {weatherSoundEnabled ? 'Звук: Вкл' : 'Звук: Выкл'}
                    </span>
                  </button>
                </>
              )}
            </div>

            <div
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              className="absolute top-3 left-3 z-20 flex items-center gap-1 bg-slate-900/95 border border-slate-700/90 p-1 rounded-xl shadow-lg"
            >
              <button
                type="button"
                onClick={() => handleZoomByStep(-0.15)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-amber-400 transition-colors"
                title="Отдалить карту"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 font-mono text-[11px] font-bold text-slate-200 min-w-[44px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => handleZoomByStep(0.15)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-amber-400 transition-colors"
                title="Приблизить карту"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 40, y: 40 });
                }}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white border-l border-slate-800 ml-0.5 pl-2 transition-colors"
                title="Сбросить масштаб 100%"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="absolute bottom-3 left-3 bg-slate-950/85 border border-slate-800 px-3 py-1.5 rounded-xl text-[11px] text-slate-400 pointer-events-none">
              {tool === 'move'
                ? 'Нажмите на рисунок, чтобы переместить или изменить размер • 1 клетка = 5 фт.'
                : tool === 'ruler'
                ? 'Тяните от любого токена или точки на карте, чтобы измерить дистанцию в футах'
                : 'Зажмите и тяните по карте — AoE-шаблон виден всем в реальном времени'}
            </div>
          </div>

          {/* Правая колонка боевого стола поверх карты */}
          <div
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className="lg:absolute lg:top-3 lg:right-3 lg:bottom-3 lg:w-[348px] z-20 px-3 sm:px-6 lg:px-0 mt-4 lg:mt-0 space-y-3 lg:overflow-y-auto lg:pr-1 pointer-events-auto"
          >
            <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-2xl p-3.5 space-y-2 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Users className="w-4 h-4" /> Игроки в лобби ({membersList.length})
                </h3>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(roomCode);
                      showToast(`Код лобби ${roomCode} скопирован!`);
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-950/90 hover:bg-slate-800 border border-slate-800 font-mono text-[10px] font-bold text-amber-300 flex items-center gap-1 transition-colors"
                    title={`Скопировать код комнаты: ${roomCode}`}
                  >
                    <span>{roomCode}</span>
                    <Copy className="w-3 h-3 text-slate-400" />
                  </button>
                  <button
                    type="button"
                    onClick={handleStepOutToMenu}
                    className="p-1.5 rounded-lg bg-slate-950/90 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-amber-300 transition-colors"
                    title="Сменить комнату"
                  >
                    <DoorOpen className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={isRoomDM ? handleCloseRoom : handleLeaveLobbyPermanently}
                    className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-300 transition-colors"
                    title={isRoomDM ? 'Закрыть лобби для всех' : 'Выйти из комнаты'}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {membersList.length === 0 ? (
                <p className="text-xs text-slate-500 italic">Игроки ещё не подключились</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {membersList.map((m, idx) => (
                    <span
                      key={m.uid || `${m.name || 'player'}_${idx}`}
                      className="px-2.5 py-1 rounded-lg bg-slate-950/90 border border-slate-800 text-xs flex items-center gap-1.5"
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          m.online ? 'bg-emerald-400' : 'bg-slate-600'
                        }`}
                      />
                      {m.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-2xl p-3.5 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  Порядок боя • Раунд {roomData.round || 1}
                </h3>
                {isDmModeActive && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {((roomData.round || 1) > 1 || (roomData.activeTurnIndex || 0) > 0) && (
                      <button
                        type="button"
                        onClick={resetCombatRounds}
                        className="p-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-amber-300 transition-colors"
                        title="Обнулить раунды (вернуть к 1-му раунду)"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {sortedCombatants.length > 0 && (
                      <button
                        type="button"
                        onClick={nextTurn}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1"
                      >
                        <span>След. ход</span> <SkipForward className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {sortedCombatants.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">
                  Нет токенов на поле
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {sortedCombatants.map((c, idx) => {
                    const isTurn = (roomData.activeTurnIndex || 0) === idx;
                    const isEnemy = c.type === 'enemy';
                    const hideStats = !isRoomDM && isEnemy && (c.hideStats ?? true);
                    const canEditToken = isRoomDM || c.ownerId === user?.uid;
                    const condList = Array.isArray(c.conditions) ? c.conditions : [];
                    const isPickerOpen = openConditionMenuTokenId === c.id;

                    // Скрываем невидимого врага из списка инициативы для игроков
                    if (!isRoomDM && isEnemy && condList.includes('invisible')) {
                      return null;
                    }

                    return (
                      <div
                        key={c.id}
                        className={`p-2.5 rounded-xl border transition-all relative ${
                          isTurn
                            ? 'bg-amber-500/20 border-amber-500'
                            : 'bg-slate-950/90 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <input
                              type="text"
                              inputMode="numeric"
                              disabled={!canEditToken}
                              value={c.initiative ?? 0}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/(?!^)-|[^0-9-]/g, '');
                                updateToken(c.id, { initiative: raw === '' || raw === '-' ? 0 : parseInt(raw, 10) });
                              }}
                              className="w-9 py-0.5 rounded bg-slate-900 border border-slate-700 text-center font-mono text-xs font-bold text-amber-400"
                              title="Инициатива"
                            />
                            <span className="font-bold text-xs text-slate-200 truncate">{c.name}</span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {canEditToken && (
                              <div data-condition-picker className="relative">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    if (isPickerOpen) {
                                      setOpenConditionMenuTokenId(null);
                                      return;
                                    }
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const menuWidth = 248;
                                    const menuHeight = 168;
                                    const left = Math.max(
                                      12,
                                      Math.min(
                                        window.innerWidth - menuWidth - 12,
                                        rect.right - menuWidth
                                      )
                                    );
                                    const top =
                                      rect.bottom + 6 + menuHeight > window.innerHeight - 12
                                        ? Math.max(12, rect.top - menuHeight - 6)
                                        : rect.bottom + 6;
                                    setConditionMenuPos({ top, left });
                                    setOpenConditionMenuTokenId(c.id);
                                  }}
                                  className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition-colors ${
                                    condList.length > 0
                                      ? 'bg-purple-950/70 border-purple-500/50 text-purple-200'
                                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-amber-300'
                                  }`}
                                  title="Статусы и эффекты D&D 5e"
                                >
                                  <Sparkles className="w-3 h-3" />
                                  <span>Эффекты{condList.length > 0 ? ` (${condList.length})` : ''}</span>
                                </button>

                                {isPickerOpen &&
                                  typeof document !== 'undefined' &&
                                  createPortal(
                                    <div
                                      data-condition-menu-portal
                                      style={{
                                        top: `${conditionMenuPos.top}px`,
                                        left: `${conditionMenuPos.left}px`,
                                        width: '248px'
                                      }}
                                      onMouseDown={(e) => e.stopPropagation()}
                                      onTouchStart={(e) => e.stopPropagation()}
                                      className="fixed bg-slate-900/95 backdrop-blur-xl border border-amber-500/40 rounded-xl p-2 shadow-2xl z-[9999] space-y-1"
                                    >
                                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 pb-1 border-b border-slate-800">
                                        Состояния D&amp;D 5e
                                      </div>
                                      <div className="grid grid-cols-2 gap-1 pt-0.5">
                                        {TOKEN_CONDITIONS.map((cond) => {
                                          const active = condList.includes(cond.id);
                                          return (
                                            <button
                                              key={cond.id}
                                              type="button"
                                              title={cond.ruleHint}
                                              onClick={() => toggleTokenCondition(c, cond.id)}
                                              className={`px-2 py-1.5 rounded-lg border text-left text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
                                                active
                                                  ? `${cond.badgeClass} shadow-sm`
                                                  : 'bg-slate-950/90 border-slate-800 text-slate-400 hover:text-slate-200'
                                              }`}
                                            >
                                              <span>{cond.icon}</span>
                                              <span className="truncate">{cond.label}</span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>,
                                    document.body
                                  )}
                              </div>
                            )}

                            {isDmModeActive && isEnemy && (
                              <button
                                onClick={() => updateToken(c.id, { hideStats: !(c.hideStats ?? true) })}
                                className={`p-1 rounded-lg border transition-colors ${
                                  c.hideStats ?? true
                                    ? 'bg-slate-900 border-slate-700 text-slate-400 hover:text-amber-300'
                                    : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                                }`}
                                title={
                                  c.hideStats ?? true
                                    ? 'КД и ХП скрыты от игроков (нажмите, чтобы показать)'
                                    : 'КД и ХП видны игрокам (нажмите, чтобы скрыть)'
                                }
                              >
                                {c.hideStats ?? true ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}

                            {isDmModeActive && (
                              <button
                                onClick={() => deleteToken(c.id)}
                                className="p-1 text-slate-500 hover:text-rose-400"
                                title="Убрать токен с карты"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Активные бейджи состояний под именем в списке боя */}
                        {condList.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            {condList.map((cid) => {
                              const meta = TOKEN_CONDITIONS.find((item) => item.id === cid);
                              if (!meta) return null;
                              return (
                                <button
                                  key={cid}
                                  type="button"
                                  disabled={!canEditToken}
                                  onClick={() => canEditToken && toggleTokenCondition(c, cid)}
                                  title={`${meta.ruleHint}${canEditToken ? ' (нажмите, чтобы снять)' : ''}`}
                                  className={`px-1.5 py-0.5 rounded-md border text-[10px] font-semibold flex items-center gap-1 transition-opacity ${
                                    meta.badgeClass
                                  } ${canEditToken ? 'hover:opacity-80 cursor-pointer' : 'cursor-default'}`}
                                >
                                  <span>{meta.icon}</span>
                                  <span>{meta.short}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                          <div className="flex items-center gap-2">
                            <span>
                              КД:{' '}
                              <strong className="text-sky-300 font-mono">
                                {hideStats
                                  ? '???'
                                  : `${c.ac ?? 10}${condList.includes('cover') ? ' (+укр.)' : ''}`}
                              </strong>
                            </span>
                            <span>
                              ХП:{' '}
                              <strong className="text-rose-300 font-mono">
                                {hideStats ? '???' : `${c.hpCurrent ?? 0}/${c.hpMax ?? 0}`}
                              </strong>
                            </span>
                          </div>

                          {canEditToken && (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() =>
                                  updateToken(c.id, { hpCurrent: Math.max(0, (c.hpCurrent || 0) - 1) })
                                }
                                className="px-1.5 py-0.5 rounded bg-rose-950 border border-rose-500/40 text-rose-300 font-mono"
                              >
                                -1
                              </button>
                              <button
                                onClick={() =>
                                  updateToken(c.id, {
                                    hpCurrent: Math.min(c.hpMax || 999, (c.hpCurrent || 0) + 1)
                                  })
                                }
                                className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-mono"
                              >
                                +1
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {isDmModeActive && (
              <form
                onSubmit={handleAddEnemyToken}
                className="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-2xl p-3.5 space-y-3 shadow-2xl"
              >
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                  <Skull className="w-4 h-4" /> Добавить Существо / Врага
                </h3>

                <div ref={bestiaryDropdownRef} className="relative">
                  {(() => {
                    const selectedMonster = bestiaryEntries.find((m) => m.id === selectedBestiaryId);
                    const hasEntries = bestiaryEntries.length > 0;
                    return (
                      <>
                        <button
                          type="button"
                          onClick={() => hasEntries && setBestiaryDropdownOpen((prev) => !prev)}
                          disabled={!hasEntries}
                          className={`w-full px-3 py-2 rounded-xl bg-slate-950/90 border text-left flex items-center justify-between gap-2 transition-all ${
                            hasEntries
                              ? 'hover:bg-slate-900 border-slate-800 hover:border-amber-500/50 cursor-pointer'
                              : 'border-slate-800/60 opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-6 h-6 rounded-lg bg-slate-900 border border-slate-700/80 overflow-hidden flex items-center justify-center shrink-0">
                              {selectedMonster?.avatar ? (
                                <img
                                  src={selectedMonster.avatar}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-amber-300 truncate">
                                {selectedMonster
                                  ? selectedMonster.name
                                  : hasEntries
                                  ? 'Выбрать из Бестиария кампании'
                                  : 'Бестиарий кампании пуст'}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {selectedMonster
                                  ? `КД ${selectedMonster.ac ?? 12} • ХП ${selectedMonster.hp ?? 10}${
                                      selectedMonster.cr ? ` • ПО ${selectedMonster.cr}` : ''
                                    }`
                                  : hasEntries
                                  ? `Доступно шаблонов: ${bestiaryEntries.length}`
                                  : 'Добавьте существ во вкладке «Бестиарий»'}
                              </div>
                            </div>
                          </div>
                          {hasEntries && (
                            <svg
                              className={`w-4 h-4 text-amber-400 shrink-0 transition-transform duration-200 ${
                                bestiaryDropdownOpen ? 'rotate-180' : ''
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
                          )}
                        </button>

                        {bestiaryDropdownOpen && hasEntries && (
                          <div className="absolute left-0 right-0 mt-1.5 max-h-56 overflow-y-auto bg-slate-900/95 backdrop-blur-xl border border-amber-500/40 rounded-2xl p-1.5 shadow-2xl z-30 space-y-1">
                            {selectedBestiaryId && (
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectFromBestiary('');
                                  setBestiaryDropdownOpen(false);
                                }}
                                className="w-full px-2.5 py-1.5 rounded-xl text-left text-[11px] font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 transition-colors"
                              >
                                Сбросить выбор шаблона
                              </button>
                            )}
                            {bestiaryEntries.map((m) => {
                              const isSelected = m.id === selectedBestiaryId;
                              return (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => {
                                    handleSelectFromBestiary(m.id);
                                    setBestiaryDropdownOpen(false);
                                  }}
                                  className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-all ${
                                    isSelected
                                      ? 'bg-amber-500/20 border border-amber-400/50 text-amber-200 shadow-sm'
                                      : 'hover:bg-slate-800/85 border border-transparent text-slate-200'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <div className="w-7 h-7 rounded-lg bg-slate-950 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                                      {m.avatar ? (
                                        <img
                                          src={m.avatar}
                                          alt=""
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <Skull className="w-3.5 h-3.5 text-rose-400/80" />
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <div className="text-xs font-bold truncate">{m.name}</div>
                                      <div className="text-[10px] text-slate-400 truncate">
                                        КД <span className="text-sky-300 font-mono">{m.ac ?? 12}</span> • ХП{' '}
                                        <span className="text-rose-300 font-mono">{m.hp ?? 10}</span>
                                        {m.cr ? ` • ПО ${m.cr}` : ''}
                                      </div>
                                    </div>
                                  </div>
                                  {isSelected && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>

                <div className="flex items-center gap-2">
                  <label
                    className="relative group w-9 h-9 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-slate-700 hover:border-amber-500/60 overflow-hidden flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    title="Нажмите, чтобы загрузить свою картинку для токена врага"
                  >
                    {enemyForm.avatar ? (
                      <img src={enemyForm.avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <Skull className="w-4 h-4 text-rose-400/70 group-hover:text-amber-300 transition-colors" />
                    )}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Upload className="w-3.5 h-3.5 text-amber-300" />
                    </div>
                    <input type="file" accept="image/*" onChange={handleEnemyAvatarUpload} className="hidden" />
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Имя врага"
                    value={enemyForm.name}
                    onChange={(e) => setEnemyForm({ ...enemyForm, name: e.target.value })}
                    className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs"
                  />
                </div>

                <div className="grid grid-cols-4 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 block">ХП</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={enemyForm.hp}
                      onChange={(e) =>
                        setEnemyForm({ ...enemyForm, hp: parseInt(e.target.value.replace(/\D/g, '') || '0', 10) })
                      }
                      className="w-full px-2 py-1 rounded-lg bg-slate-950/90 border border-slate-800 font-mono text-center"
                    />
                  </div>
                  <div>
                    <span className="text-slate-500 block">КД</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={enemyForm.ac}
                      onChange={(e) =>
                        setEnemyForm({ ...enemyForm, ac: parseInt(e.target.value.replace(/\D/g, '') || '0', 10) })
                      }
                      className="w-full px-2 py-1 rounded-lg bg-slate-950/90 border border-slate-800 font-mono text-center"
                    />
                  </div>
                  <div>
                    <span className="text-slate-500 block">Иниц.</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={enemyForm.initiative}
                      onChange={(e) =>
                        setEnemyForm({
                          ...enemyForm,
                          initiative: parseInt(e.target.value.replace(/(?!^)-|[^0-9-]/g, '') || '0', 10)
                        })
                      }
                      className="w-full px-2 py-1 rounded-lg bg-slate-950/90 border border-slate-800 font-mono text-center"
                    />
                  </div>
                  <div>
                    <span className="text-slate-500 block">Клеток</span>
                    <select
                      value={enemyForm.size}
                      onChange={(e) => setEnemyForm({ ...enemyForm, size: Number(e.target.value) })}
                      className="w-full px-1.5 py-1 rounded-lg bg-slate-950/90 border border-slate-800 font-mono"
                    >
                      <option value={1}>1x1</option>
                      <option value={2}>2x2</option>
                      <option value={3}>3x3</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                >
                  + На карту
                </button>
              </form>
            )}

            <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-2xl p-3.5 space-y-2 shadow-2xl">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4" /> Лог стола и бросков
              </h3>
              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                {roomLogs.length === 0 ? (
                  <p className="text-xs text-slate-500">Броски участников появятся здесь...</p>
                ) : (
                  [...roomLogs].reverse().map((log) => (
                    <div
                      key={log.id}
                      className="p-2 rounded-xl bg-slate-950/90 border border-slate-800/80 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-300 truncate">{log.roller}</span>
                        {log.total !== null && (
                          <span
                            className={`font-mono font-extrabold ${
                              log.isCrit
                                ? 'text-emerald-400'
                                : log.isFumble
                                ? 'text-rose-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {log.total}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">{log.label}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {isDmModeActive && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6">
            <div className="bg-slate-900 border border-purple-500/30 rounded-2xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  <Settings className="w-4 h-4" /> Настройки Карты и Тактической Сетки (Мастер)
                </h3>
                <button
                  type="button"
                  onClick={() => updateRoomSettings({ gridEnabled: !roomData.gridEnabled })}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold border ${
                    roomData.gridEnabled
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Сетка: {roomData.gridEnabled ? 'Показана' : 'Скрыта'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                <input
                  type="text"
                  placeholder="Название карты (Таверна, Лес...)"
                  value={newMapTitle}
                  onChange={(e) => setNewMapTitle(e.target.value)}
                  className="sm:col-span-3 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
                />
                <input
                  type="text"
                  placeholder="URL изображения карты (https://...)"
                  value={mapUrlInput}
                  onChange={(e) => setMapUrlInput(e.target.value)}
                  className="sm:col-span-5 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
                />
                <div className="sm:col-span-4 flex items-center gap-2">
                  <label className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-amber-300 flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Загрузить файл
                    <input type="file" accept="image/*" onChange={handleMapFileUpload} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!mapUrlInput.trim()) return;
                      await saveMapToLibrary(mapUrlInput, newMapTitle);
                      setMapUrlInput('');
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shrink-0"
                  >
                    + Добавить карту
                  </button>
                </div>
              </div>

              {(roomData.maps || []).length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" /> Сохранённые карты лобби ({(roomData.maps || []).length})
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Нажмите на карту, чтобы переключить её для всех
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(roomData.maps || []).map((m, idx) => {
                      const isActive =
                        roomData.activeMapId
                          ? roomData.activeMapId === m.id
                          : roomData.mapImage === m.image;
                      return (
                        <div
                          key={m.id || idx}
                          className={`group flex items-center gap-1.5 rounded-xl border px-2 py-1.5 transition-all ${
                            isActive
                              ? 'bg-amber-500/20 border-amber-500 text-amber-200 shadow-sm'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectSavedMap(m)}
                            className="flex items-center gap-2 text-left"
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
                            <div className="max-w-[140px]">
                              <div className="text-xs font-bold truncate">{m.title}</div>
                              <div className="text-[10px] opacity-75">
                                {isActive ? 'Активна на столе' : 'Нажмите для смены'}
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSavedMap(m.id)}
                            className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900"
                            title="Удалить карту из набора"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-800">
                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-medium">Размер клетки</span>
                    <span className="font-mono font-bold text-amber-400 bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 px-2 py-0.5 rounded-md">
                      {Number(roomData.gridSize) || 50} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={160}
                    step={1}
                    value={Number(roomData.gridSize) || 50}
                    onChange={(e) => updateRoomSettings({ gridSize: parseInt(e.target.value, 10) })}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-600">
                    <span>20px</span>
                    <span>160px</span>
                  </div>
                </div>

                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-medium">Сдвиг сетки X</span>
                    <span className="font-mono font-bold text-amber-400 bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 px-2 py-0.5 rounded-md">
                      {Number(roomData.gridOffsetX) || 0} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-150}
                    max={150}
                    step={1}
                    value={Number(roomData.gridOffsetX) || 0}
                    onChange={(e) => updateRoomSettings({ gridOffsetX: parseInt(e.target.value, 10) })}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-600">
                    <span>-150px</span>
                    <button
                      type="button"
                      onClick={() => updateRoomSettings({ gridOffsetX: 0 })}
                      className="text-slate-500 hover:text-amber-400 transition-colors"
                    >
                      0
                    </button>
                    <span>+150px</span>
                  </div>
                </div>

                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-medium">Сдвиг сетки Y</span>
                    <span className="font-mono font-bold text-amber-400 bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 px-2 py-0.5 rounded-md">
                      {Number(roomData.gridOffsetY) || 0} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-150}
                    max={150}
                    step={1}
                    value={Number(roomData.gridOffsetY) || 0}
                    onChange={(e) => updateRoomSettings({ gridOffsetY: parseInt(e.target.value, 10) })}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-600">
                    <span>-150px</span>
                    <button
                      type="button"
                      onClick={() => updateRoomSettings({ gridOffsetY: 0 })}
                      className="text-slate-500 hover:text-amber-400 transition-colors"
                    >
                      0
                    </button>
                    <span>+150px</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-800">
                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-medium">Цвет сетки</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {[
                      { label: 'Золотой', hex: '#f59e0b' },
                      { label: 'Белый', hex: '#f8fafc' },
                      { label: 'Чёрный', hex: '#020617' },
                      { label: 'Небесный', hex: '#38bdf8' },
                      { label: 'Изумрудный', hex: '#10b981' },
                      { label: 'Алый', hex: '#ef4444' },
                      { label: 'Фиолетовый', hex: '#a855f7' }
                    ].map((presetColor) => {
                      const active = (roomData.gridColor || '#f59e0b').toLowerCase() === presetColor.hex;
                      return (
                        <button
                          key={presetColor.hex}
                          type="button"
                          title={presetColor.label}
                          onClick={() => updateRoomSettings({ gridColor: presetColor.hex })}
                          style={{ backgroundColor: presetColor.hex }}
                          className={`w-6 h-6 rounded-full border transition-transform ${
                            active
                              ? 'border-white scale-115 ring-2 ring-amber-400/70'
                              : 'border-slate-600 hover:scale-110'
                          }`}
                        />
                      );
                    })}
                    <label
                      title="Выбрать произвольный цвет сетки"
                      className="ml-auto px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-300 flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>RGB</span>
                      <input
                        type="color"
                        value={roomData.gridColor || '#f59e0b'}
                        onChange={(e) => updateRoomSettings({ gridColor: e.target.value })}
                        className="w-6 h-6 rounded-full bg-transparent border-0 p-0 appearance-none [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border [&::-webkit-color-swatch]:border-white/40 [&::-moz-color-swatch]:rounded-full [&::-moz-color-swatch]:border [&::-moz-color-swatch]:border-white/40"
                      />
                    </label>
                  </div>
                </div>

                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-medium">Прозрачность сетки</span>
                    <span className="font-mono font-bold text-amber-400 bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 px-2 py-0.5 rounded-md">
                      {Math.round((roomData.gridOpacity ?? 0.35) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    step={5}
                    value={Math.round((roomData.gridOpacity ?? 0.35) * 100)}
                    onChange={(e) =>
                      updateRoomSettings({
                        gridOpacity: parseInt(e.target.value, 10) / 100
                      })
                    }
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-600">
                    <span>5% (еле заметна)</span>
                    <button
                      type="button"
                      onClick={() => updateRoomSettings({ gridOpacity: 0.35 })}
                      className="text-slate-500 hover:text-amber-400 transition-colors"
                    >
                      35%
                    </button>
                    <span>100%</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                    <CloudRain className="w-3.5 h-3.5" /> Погода и GPU-эффекты атмосферы (Видно всем игрокам)
                  </span>
                  <span className="text-[10px] text-slate-500">
                    WebGL шейдер в реальном времени
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-8 flex flex-wrap gap-1.5">
                    {WEATHER_PRESETS.map((preset) => {
                      const active = (roomData.weatherType || 'none') === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => updateRoomSettings({ weatherType: preset.id })}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                            active
                              ? 'bg-sky-500 border-sky-400 text-slate-950 font-bold shadow-sm'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="md:col-span-4 bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 font-medium">Интенсивность</span>
                      <span className="font-mono font-bold text-sky-400">
                        {Math.round((roomData.weatherIntensity ?? 0.65) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      value={Math.round((roomData.weatherIntensity ?? 0.65) * 100)}
                      onChange={(e) =>
                        updateRoomSettings({
                          weatherIntensity: parseInt(e.target.value, 10) / 100
                        })
                      }
                      className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
