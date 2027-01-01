import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseProfile
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import {
  BookOpen,
  Crown,
  Heart,
  Inbox,
  Library,
  MessageSquare,
  Music,
  ScrollText,
  Shield,
  Sparkles,
  Sword,
  User
} from 'lucide-react';
import { appId, auth, db } from './firebase.js';
import { DEFAULT_CHARACTER } from './constants/dnd.js';
import { createUniqueId, getNowTimestamp, rollDiceFormula } from './utils/dndHelpers.js';
import { useI18n } from './i18n/useI18n.js';
import {
  DEFAULT_SITE_BG_BLUR,
  DEFAULT_SITE_BG_DIM,
  resolveSiteBgUrl
} from './i18n/translations.js';
import {
  CHANGELOG_STORAGE_KEY,
  LATEST_CHANGELOG_VERSION
} from './data/changelog.js';
import AuthGate, { AuthLoadingScreen } from './components/AuthGate.jsx';
import DiceDrawer from './components/DiceDrawer.jsx';
import ProfileSettingsModal from './components/ProfileSettingsModal.jsx';
import ChangelogModal from './components/ChangelogModal.jsx';
import SupportProjectModal from './components/SupportProjectModal.jsx';
import FeedbackModal from './components/FeedbackModal.jsx';
import RavenChronicler from './components/RavenChronicler.jsx';
import MusicPlayer from './components/MusicPlayer.jsx';
import { MiniEqualizer } from './components/MusicEqualizer.jsx';
import { isFeedbackAdminUser } from './utils/feedback.js';

const CURRENT_YEAR = new Date().getFullYear();

function lazyWithRetry(importer) {
  return lazy(async () => {
    const delays = [350, 900];
    for (let attempt = 0; attempt <= delays.length; attempt++) {
      try {
        return await importer();
      } catch (err) {
        if (attempt >= delays.length) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
      }
    }
    return importer();
  });
}

class TabErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[40vh] flex flex-col items-center justify-center gap-3 text-center px-4">
          <div className="bg-slate-900/90 border border-amber-500/35 rounded-2xl p-6 max-w-md w-full space-y-3 shadow-xl">
            <p className="text-sm font-bold text-amber-300">
              Не удалось загрузить раздел
            </p>
            <p className="text-xs text-slate-400">
              Соединение с сервером прервалось или приложение обновилось. Попробуйте загрузить раздел снова.
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-bold text-xs transition-colors"
              >
                Повторить
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition-colors"
              >
                Обновить страницу
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const CharacterSheetTab = lazyWithRetry(() => import('./components/CharacterSheetTab.jsx'));
const LoreChronicleTab = lazyWithRetry(() => import('./components/LoreChronicleTab.jsx'));
const CompendiumTab = lazyWithRetry(() => import('./components/CompendiumTab.jsx'));
const VttBattleTab = lazyWithRetry(() => import('./components/VttBattleTab.jsx'));

function TabFallback() {
  return (
    <div className="min-h-[40vh] flex flex-col items-center justify-center gap-3 text-slate-400">
      <div className="w-8 h-8 rounded-full border-2 border-amber-500/30 border-t-amber-400 animate-spin" />
      <span className="text-xs font-serif tracking-wider uppercase text-amber-400/90">
        Загрузка раздела...
      </span>
    </div>
  );
}

export default function App() {
  const { setLanguage, t } = useI18n();
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [gateAuthenticated, setGateAuthenticated] = useState(false);
  const [authTab, setAuthTab] = useState('login');
  const [authForm, setAuthForm] = useState({
    displayName: '',
    email: '',
    password: ''
  });
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [profile, setProfile] = useState({
    displayName: 'Странник',
    role: 'player',
    activeCharId: '',
    activeRoomId: '',
    savedRooms: [],
    siteBgId: 'obsidian',
    siteBgCustomUrl: '',
    siteBgDim: DEFAULT_SITE_BG_DIM,
    siteBgBlur: DEFAULT_SITE_BG_BLUR,
    language: 'ru'
  });
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackInitialTab, setFeedbackInitialTab] = useState('board');
  const [pendingFeedbackCount, setPendingFeedbackCount] = useState(0);
  const [musicOpen, setMusicOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicEqState, setMusicEqState] = useState({
    isPlaying: false,
    isAudioActive: false,
    category: 'tavern'
  });
  const musicBtnRef = useRef(null);
  const [hasUnreadChangelog, setHasUnreadChangelog] = useState(() => {
    try {
      return window.localStorage?.getItem(CHANGELOG_STORAGE_KEY) !== LATEST_CHANGELOG_VERSION;
    } catch {
      return false;
    }
  });

  const handleOpenChangelog = useCallback(() => {
    setChangelogOpen(true);
    setHasUnreadChangelog(false);
    try {
      window.localStorage?.setItem(CHANGELOG_STORAGE_KEY, LATEST_CHANGELOG_VERSION);
    } catch {}
  }, []);

  const effectiveUid = user && !user.isAnonymous ? user.uid : '';
  const isFeedbackAdmin = isFeedbackAdminUser(user);

  const handleOpenFeedback = useCallback((initial = 'board') => {
    setFeedbackInitialTab(initial);
    setFeedbackOpen(true);
  }, []);

  useEffect(() => {
    if (!isFeedbackAdmin || !effectiveUid) {
      return undefined;
    }
    const postsCol = collection(db, 'artifacts', appId, 'public', 'data', 'feedback_posts');
    const qPending = query(postsCol, where('status', '==', 'new'), limit(50));
    const unsub = onSnapshot(
      qPending,
      (snap) => {
        setPendingFeedbackCount(snap.size);
      },
      () => {
        setPendingFeedbackCount(0);
      }
    );
    return () => unsub();
  }, [isFeedbackAdmin, effectiveUid]);

  const visiblePendingFeedbackCount = isFeedbackAdmin && effectiveUid ? pendingFeedbackCount : 0;

  const [activeTab, setActiveTab] = useState('character');
  const [characters, setCharacters] = useState([]);
  const [saveStatus, setSaveStatus] = useState('saved');

  const charactersRef = useRef([]);
  const pendingCharPatchesRef = useRef(new Map());
  const inFlightCharPatchesRef = useRef(new Map());
  const charWriteTimersRef = useRef(new Map());
  const charWriteChainRef = useRef(new Map());
  const creatingDefaultCharForUidRef = useRef('');
  const lastSyncedPartySheetSigRef = useRef(new Map());

  useEffect(() => {
    charactersRef.current = characters;
  }, [characters]);

  const [campaignCode, setCampaignCode] = useState('DEFAULT');
  const [worldsList, setWorldsList] = useState([]);
  const [activeWorldId, setActiveWorldId] = useState('');
  const [loreEntries, setLoreEntries] = useState([]);
  const [atlasFullscreen, setAtlasFullscreen] = useState(false);
  const [bestiaryEntries, setBestiaryEntries] = useState([]);
  const [baseBestiary, setBaseBestiary] = useState([]);
  const [baseBestiaryError, setBaseBestiaryError] = useState(false);
  const [compendiumSection, setCompendiumSection] = useState('classes');
  const [bestiaryPickMode, setBestiaryPickMode] = useState(false);
  const [pendingBattleSpawns, setPendingBattleSpawns] = useState(null);
  const [rollPulse, setRollPulse] = useState(null); // { id, kind: 'crit' | 'fumble' }
  const [ravenRollReaction, setRavenRollReaction] = useState(null); // { id, kind: 'crit' | 'fumble' }
  const rollPulseTimerRef = useRef(null);

  useEffect(() => () => {
    if (rollPulseTimerRef.current) clearTimeout(rollPulseTimerRef.current);
  }, []);

  const fireRollEffect = (entry) => {
    const kind = entry?.isCrit ? 'crit' : entry?.isFumble ? 'fumble' : null;
    if (!kind) return;
    const effectId = Date.now() + Math.random();
    setRollPulse({ id: effectId, kind });
    if (rollPulseTimerRef.current) clearTimeout(rollPulseTimerRef.current);
    rollPulseTimerRef.current = setTimeout(() => {
      setRollPulse(null);
      rollPulseTimerRef.current = null;
    }, 950);
    setRavenRollReaction({ id: effectId, kind });
  };

  const needsBaseBestiary =
    activeTab === 'battle' || (activeTab === 'compendium' && compendiumSection === 'bestiary');

  useEffect(() => {
    if (!needsBaseBestiary || baseBestiary.length > 0 || baseBestiaryError) return undefined;
    let cancelled = false;
    import('./data/compendium/bestiary.json')
      .then((mod) => {
        const list = Array.isArray(mod?.default) ? mod.default : [];
        if (!cancelled) {
          setBaseBestiary(list.map((m) => ({ ...m, isBase: true })));
        }
      })
      .catch((err) => {
        console.error('Ошибка загрузки базового бестиария:', err);
        if (!cancelled) setBaseBestiaryError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [needsBaseBestiary, baseBestiary.length, baseBestiaryError]);

  const isLoadingBaseBestiary = needsBaseBestiary && baseBestiary.length === 0 && !baseBestiaryError;

  const mergedBestiaryEntries = useMemo(() => {
    const custom = bestiaryEntries.map((m) => ({ ...m, isBase: false }));
    return [...baseBestiary, ...custom].sort((a, b) =>
      (a.name || '').localeCompare(b.name || '', 'ru')
    );
  }, [baseBestiary, bestiaryEntries]);

  const handleOpenBestiaryPicker = useCallback(() => {
    setBestiaryPickMode(true);
    setCompendiumSection('bestiary');
    setActiveTab('compendium');
  }, []);

  const handlePickMonsterForBattle = useCallback((monster, options = {}) => {
    if (!monster) return;
    const quantity = Math.max(1, Math.min(12, Number(options.quantity) || 1));
    const hiddenForPlayers = options.hiddenForPlayers !== false;
    setPendingBattleSpawns({
      monster,
      quantity,
      hiddenForPlayers,
      nonce: Date.now() + Math.random()
    });
    setBestiaryPickMode(false);
    setActiveTab('battle');
  }, []);

  const handleCancelBestiaryPick = useCallback(() => {
    setBestiaryPickMode(false);
    setActiveTab('battle');
  }, []);

  const handleConsumeBattleSpawns = useCallback(() => {
    setPendingBattleSpawns(null);
  }, []);

  const [roomCode, setRoomCode] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [roomData, setRoomData] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [roomLogs, setRoomLogs] = useState([]);
  const [allRoomsList, setAllRoomsList] = useState([]);
  const autoReconnectedRef = useRef(false);

  const [diceDrawerOpen, setDiceDrawerOpen] = useState(false);
  const [localRolls, setLocalRolls] = useState([]);
  const [rollFeedOpen, setRollFeedOpen] = useState(false);
  const [quickDiceCounts, setQuickDiceCounts] = useState({});
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const updateProfile = useCallback(
    async (patch) => {
      if (!user || !effectiveUid) return;
      setProfile((prev) => ({ ...prev, ...patch }));
      const profileRef = doc(db, 'artifacts', appId, 'users', effectiveUid, 'settings', 'profile');
      await setDoc(profileRef, patch, { merge: true });
    },
    [user, effectiveUid]
  );

  const activeChar = useMemo(() => {
    if (characters.length === 0) return null;
    return characters.find((c) => c.id === profile.activeCharId) || characters[0];
  }, [characters, profile.activeCharId]);

  const activeCharRef = useRef(activeChar);
  useEffect(() => {
    activeCharRef.current = activeChar;
  }, [activeChar]);

  // 1. Инициализация Firebase Auth (только проверенные аккаунты без небезопасных обходов)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u && !u.isAnonymous) {
        setUser(u);
        setGateAuthenticated(true);
      } else {
        setUser(null);
        setGateAuthenticated(false);
      }
      setAuthChecking(false);
    });
    return () => unsub();
  }, []);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      const gUser = cred.user;
      const gName = gUser.displayName || gUser.email?.split('@')[0] || 'Герой';

      setGateAuthenticated(true);
      const profileRef = doc(db, 'artifacts', appId, 'users', gUser.uid, 'settings', 'profile');
      const snap = await getDoc(profileRef);
      if (!snap.exists()) {
        await setDoc(
          profileRef,
          { displayName: gName, email: gUser.email || '', role: 'player', activeRoomId: '', savedRooms: [] },
          { merge: true }
        );
      }
      showToast(`Добро пожаловать, ${gName}!`);
    } catch (err) {
      if (err?.code === 'auth/popup-closed-by-user') {
        setAuthError('Окно входа через Google было закрыто.');
      } else if (err?.code === 'auth/popup-blocked') {
        setAuthError('Браузер заблокировал окно входа. Разрешите всплывающие окна для этого сайта и повторите.');
      } else if (err?.code === 'auth/unauthorized-domain') {
        setAuthError('Этот домен ещё не добавлен в Authorized Domains в консоли Firebase.');
      } else if (err?.code === 'auth/operation-not-allowed') {
        setAuthError('Вход через Google временно отключён в настройках Firebase Authentication.');
      } else {
        setAuthError(err?.message || 'Не удалось выполнить вход через Google.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError('');
    setAuthNotice('');
    const emailClean = authForm.email.trim().toLowerCase();
    if (!emailClean || !emailClean.includes('@')) {
      setAuthError('Сначала введите свой Email, чтобы получить ссылку для сброса пароля.');
      return;
    }
    setAuthLoading(true);
    try {
      await sendPasswordResetEmail(auth, emailClean);
      setAuthNotice(`Письмо для сброса пароля отправлено на ${emailClean}. Проверьте почту (и папку «Спам»).`);
    } catch (err) {
      if (err?.code === 'auth/user-not-found' || err?.code === 'auth/invalid-email') {
        setAuthError('Проверьте правильность указанного Email.');
      } else if (err?.code === 'auth/too-many-requests') {
        setAuthError('Слишком много попыток. Попробуйте чуть позже.');
      } else {
        setAuthError(err?.message || 'Не удалось отправить письмо для сброса пароля.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleManualAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    const emailClean = authForm.email.trim().toLowerCase();
    const passwordClean = authForm.password;
    const nameClean = authForm.displayName.trim() || emailClean.split('@')[0] || 'Странник';

    if (!emailClean || !passwordClean) {
      setAuthError('Введите Email и пароль.');
      return;
    }
    if (passwordClean.length < 6) {
      setAuthError('Пароль должен содержать минимум 6 символов.');
      return;
    }

    setAuthLoading(true);
    try {
      let targetUid = '';
      if (authTab === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, emailClean, passwordClean);
        await updateFirebaseProfile(cred.user, { displayName: nameClean });
        targetUid = cred.user.uid;
      } else {
        const cred = await signInWithEmailAndPassword(auth, emailClean, passwordClean);
        targetUid = cred.user.uid;
      }

      const profileRef = doc(db, 'artifacts', appId, 'users', targetUid, 'settings', 'profile');
      const snap = await getDoc(profileRef);
      if (!snap.exists() || authTab === 'register') {
        await setDoc(
          profileRef,
          {
            displayName: nameClean,
            email: emailClean,
            role: 'player',
            activeRoomId: '',
            savedRooms: []
          },
          { merge: true }
        );
      }

      setGateAuthenticated(true);
      showToast(
        authTab === 'register'
          ? `Аккаунт создан! Добро пожаловать, ${nameClean}!`
          : `С возвращением, ${snap.data()?.displayName || nameClean}!`
      );
    } catch (fbErr) {
      if (fbErr?.code === 'auth/email-already-in-use') {
        setAuthError('Этот Email уже зарегистрирован. Переключитесь на вкладку «Вход».');
      } else if (
        fbErr?.code === 'auth/invalid-credential' ||
        fbErr?.code === 'auth/wrong-password' ||
        fbErr?.code === 'auth/user-not-found'
      ) {
        setAuthError('Неверный Email или пароль.');
      } else if (fbErr?.code === 'auth/weak-password') {
        setAuthError('Пароль слишком простой. Используйте минимум 6 символов.');
      } else if (
        fbErr?.code === 'auth/operation-not-allowed' ||
        fbErr?.code === 'auth/admin-restricted-operation'
      ) {
        setAuthError('Вход по Email/паролю отключён в настройках Firebase Authentication.');
      } else if (fbErr?.code === 'auth/too-many-requests') {
        setAuthError('Слишком много неудачных попыток. Попробуйте чуть позже.');
      } else {
        setAuthError(fbErr?.message || 'Ошибка авторизации.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOutAccount = async () => {
    await flushAllCharacterWrites();
    try {
      window.localStorage?.removeItem(`arcane_auth_gate_${appId}`);
      if (effectiveUid) {
        window.localStorage?.removeItem(`arcane_vtt_room_${appId}_${effectiveUid}`);
      }
    } catch {}
    setGateAuthenticated(false);
    setRoomCode('');
    setRoomData(null);
    setTokens([]);
    setRoomLogs([]);
    setCharacters([]);
    setAllRoomsList([]);
    setWorldsList([]);
    setIsEditingProfile(false);
    autoReconnectedRef.current = false;
    creatingDefaultCharForUidRef.current = '';
    try {
      await signOut(auth);
    } catch {}
    showToast('Вы вышли из аккаунта.');
  };

  // 2. Подписка на профиль, список комнат и персонажей пользователя
  useEffect(() => {
    if (!user || !gateAuthenticated || !effectiveUid) return;

    const profileRef = doc(db, 'artifacts', appId, 'users', effectiveUid, 'settings', 'profile');
    const unsubProfile = onSnapshot(
      profileRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setProfile((prev) => ({ ...prev, ...data }));
          if (data.language) {
            setLanguage(data.language);
          }
          if (data.lastCampaignCode) {
            setCampaignCode(data.lastCampaignCode);
          }
          if (data.activeWorldId) {
            setActiveWorldId(data.activeWorldId);
          }
          if (!autoReconnectedRef.current) {
            autoReconnectedRef.current = true;
            let savedRoom = data.activeRoomId || '';
            try {
              const localRoom = window.localStorage?.getItem(`arcane_vtt_room_${appId}_${effectiveUid}`);
              if (!savedRoom && localRoom) savedRoom = localRoom;
            } catch {}
            if (savedRoom) {
              setRoomInput(savedRoom);
            }
          }
        } else {
          setDoc(
            profileRef,
            { displayName: `Герой_${effectiveUid.slice(0, 4)}`, role: 'player', activeRoomId: '', savedRooms: [] },
            { merge: true }
          );
        }
      },
      (err) => console.error('Ошибка чтения профиля:', err)
    );

    const allRoomsCol = collection(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms');
    let hostRooms = [];
    let memberRooms = [];
    const mergeUserRooms = () => {
      const byId = new Map();
      hostRooms.forEach((r) => byId.set(r.id, r));
      memberRooms.forEach((r) => byId.set(r.id, r));
      setAllRoomsList(Array.from(byId.values()));
    };
    const unsubHostRooms = onSnapshot(
      query(allRoomsCol, where('hostId', '==', effectiveUid)),
      (snap) => {
        hostRooms = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        mergeUserRooms();
      },
      (err) => console.error('Ошибка списка комнат (host):', err)
    );
    const unsubMemberRooms = onSnapshot(
      query(allRoomsCol, where('memberIds', 'array-contains', effectiveUid)),
      (snap) => {
        memberRooms = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        mergeUserRooms();
      },
      (err) => console.error('Ошибка списка комнат (member):', err)
    );

    const charsCol = collection(db, 'artifacts', appId, 'users', effectiveUid, 'characters');
    const unsubChars = onSnapshot(
      charsCol,
      async (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (list.length === 0) {
          if (creatingDefaultCharForUidRef.current === effectiveUid) return;
          creatingDefaultCharForUidRef.current = effectiveUid;
          try {
            const newDoc = doc(charsCol);
            await setDoc(newDoc, { ...DEFAULT_CHARACTER, createdAt: Date.now() });
          } catch (createErr) {
            creatingDefaultCharForUidRef.current = '';
            console.error('Ошибка создания персонажа по умолчанию:', createErr);
          }
        } else {
          creatingDefaultCharForUidRef.current = effectiveUid;
          const mergedList = list.map((serverChar) => {
            const inFlight = inFlightCharPatchesRef.current.get(serverChar.id);
            const pending = pendingCharPatchesRef.current.get(serverChar.id);
            if (!inFlight && !pending) return serverChar;
            return {
              ...serverChar,
              ...(inFlight || {}),
              ...(pending || {})
            };
          });
          setCharacters(mergedList);
        }
      },
      (err) => console.error('Ошибка чтения персонажей:', err)
    );

    const bestiaryCol = collection(db, 'artifacts', appId, 'users', effectiveUid, 'bestiary');
    const unsubBestiary = onSnapshot(
      bestiaryCol,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        items.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        setBestiaryEntries(items);
      },
      (err) => console.error('Ошибка чтения личного бестиария:', err)
    );

    return () => {
      unsubProfile();
      unsubHostRooms();
      unsubMemberRooms();
      unsubChars();
      unsubBestiary();
    };
  }, [user, gateAuthenticated, effectiveUid, setLanguage]);

  // Подписка только на миры Хроники, где пользователь — создатель или участник
  useEffect(() => {
    if (!user || !gateAuthenticated || !effectiveUid) return;
    const worldsCol = collection(db, 'artifacts', appId, 'public', 'data', 'lore_worlds');
    let hostWorlds = [];
    let memberWorlds = [];
    const mergeUserWorlds = () => {
      const byId = new Map();
      hostWorlds.forEach((w) => byId.set(w.id, w));
      memberWorlds.forEach((w) => byId.set(w.id, w));
      const merged = Array.from(byId.values());
      merged.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setWorldsList(merged);
    };
    const unsubHostWorlds = onSnapshot(
      query(worldsCol, where('hostId', '==', effectiveUid)),
      (snap) => {
        hostWorlds = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        mergeUserWorlds();
      },
      (err) => console.error('Ошибка чтения миров (host):', err)
    );
    const unsubMemberWorlds = onSnapshot(
      query(worldsCol, where('memberIds', 'array-contains', effectiveUid)),
      (snap) => {
        memberWorlds = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        mergeUserWorlds();
      },
      (err) => console.error('Ошибка чтения миров (member):', err)
    );
    return () => {
      unsubHostWorlds();
      unsubMemberWorlds();
    };
  }, [user, gateAuthenticated, effectiveUid]);

  // Синхронизация снимков листов персонажей в общую коллекцию мира lore_party_{worldKey},
  // чтобы Мастер мог просматривать их в режиме только чтения без доступа к личным документам игрока.
  const joinedWorldKeys = useMemo(() => {
    if (!effectiveUid) return [];
    const keys = new Set();
    worldsList.forEach((w) => {
      if (
        w &&
        w.hostId !== effectiveUid &&
        Array.isArray(w.memberIds) &&
        w.memberIds.includes(effectiveUid)
      ) {
        const key = w.code || w.id;
        if (key) keys.add(key);
      }
    });
    return Array.from(keys);
  }, [worldsList, effectiveUid]);

  useEffect(() => {
    lastSyncedPartySheetSigRef.current.clear();
  }, [effectiveUid]);

  useEffect(() => {
    if (!user || !gateAuthenticated || !effectiveUid) return;
    if (joinedWorldKeys.length === 0 || characters.length === 0) return;

    const ownerName = profile?.displayName || 'Игрок';
    const timer = setTimeout(() => {
      joinedWorldKeys.forEach((worldKey) => {
        characters.forEach((charItem) => {
          if (!charItem?.id) return;
          const cacheKey = `${worldKey}::${charItem.id}`;
          const snapshotPayload = {
            ...charItem,
            rawId: charItem.id,
            ownerUid: effectiveUid,
            ownerName,
            worldKey
          };
          let sig = '';
          try {
            sig = JSON.stringify(snapshotPayload);
          } catch {
            return;
          }
          if (lastSyncedPartySheetSigRef.current.get(cacheKey) === sig) return;
          lastSyncedPartySheetSigRef.current.set(cacheKey, sig);
          const snapRef = doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            `lore_party_${worldKey}`,
            `${effectiveUid}__${charItem.id}`
          );
          setDoc(snapRef, { ...snapshotPayload, updatedAt: Date.now() }).catch((err) => {
            lastSyncedPartySheetSigRef.current.delete(cacheKey);
            console.warn('Не удалось синхронизировать снимок листа игрока:', err?.code || err?.message);
          });
        });
      });
    }, 800);

    return () => clearTimeout(timer);
  }, [user, gateAuthenticated, effectiveUid, joinedWorldKeys, characters, profile?.displayName]);

  // 3. Подписка на Хронологию и Бестиарий кампании
  useEffect(() => {
    if (!user || !gateAuthenticated) return;
    const activeWorldKey = activeWorldId || campaignCode || 'DEFAULT';
    const loreCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_${activeWorldKey}`);
    const unsubLore = onSnapshot(
      loreCol,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setLoreEntries(items);
      },
      (err) => console.error('Ошибка чтения хроники:', err)
    );

    return () => {
      unsubLore();
    };
  }, [user, gateAuthenticated, activeWorldId, campaignCode]);

  // 4. Подписка на комнату VTT
  useEffect(() => {
    if (!user || !gateAuthenticated || !roomCode) return;

    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
    const unsubRoom = onSnapshot(
      roomRef,
      (snap) => {
        if (snap.exists()) {
          setRoomData({ id: snap.id, ...snap.data() });
        } else {
          showToast('Лобби не найдено или было закрыто Мастером.');
          setRoomCode('');
          try {
            window.localStorage?.removeItem(`arcane_vtt_room_${appId}_${effectiveUid}`);
          } catch {}
          updateProfile({ activeRoomId: '' });
        }
      },
      (err) => console.error('Ошибка комнаты VTT:', err)
    );

    const tokensCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_tokens_${roomCode}`);
    const unsubTokens = onSnapshot(
      tokensCol,
      (snap) => {
        setTokens(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error('Ошибка токенов VTT:', err)
    );

    const logsCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_logs_${roomCode}`);
    const unsubLogs = onSnapshot(
      logsCol,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
        setRoomLogs(list.slice(-40));
      },
      (err) => console.error('Ошибка логов VTT:', err)
    );

    return () => {
      unsubRoom();
      unsubTokens();
      unsubLogs();
    };
  }, [user, gateAuthenticated, effectiveUid, roomCode, showToast, updateProfile]);

  const effectiveRoomData = roomCode ? roomData : null;
  const effectiveTokens = roomCode ? tokens : [];
  const effectiveRoomLogs = roomCode ? roomLogs : [];
  const hasRoomData = Boolean(effectiveRoomData);
  const roomHostId = effectiveRoomData?.hostId || '';

  // Heartbeat присутствия в постоянном лобби
  useEffect(() => {
    if (!user || !gateAuthenticated || !effectiveUid || !roomCode || !hasRoomData) return;

    const pingPresence = async (isOnline) => {
      try {
        const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCode);
        const isHostMember = roomHostId === effectiveUid;
        const playerName = profile.displayName || 'Игрок';
        const charName = activeChar?.name || '';
        const patch = {
          [`members.${effectiveUid}.uid`]: effectiveUid,
          [`members.${effectiveUid}.role`]: isHostMember ? 'dm' : 'player',
          [`members.${effectiveUid}.online`]: isOnline,
          [`members.${effectiveUid}.lastSeen`]: getNowTimestamp(),
          [`members.${effectiveUid}.playerName`]: playerName
        };
        if (isHostMember) {
          patch[`members.${effectiveUid}.name`] = playerName;
        } else {
          patch[`members.${effectiveUid}.name`] = charName || playerName;
          patch[`members.${effectiveUid}.characterId`] = activeChar?.id || '';
          patch[`members.${effectiveUid}.characterName`] = charName;
        }
        await updateDoc(roomRef, patch);
      } catch {}
    };

    pingPresence(true);
    const interval = setInterval(() => pingPresence(true), 25000);

    const handleVisibility = () => pingPresence(!document.hidden);
    const handleBeforeUnload = () => pingPresence(false);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [
    user,
    gateAuthenticated,
    effectiveUid,
    roomCode,
    hasRoomData,
    roomHostId,
    activeChar?.id,
    activeChar?.name,
    profile.displayName
  ]);

  const TOKEN_SYNC_FIELDS = useMemo(
    () =>
      new Set([
        'name',
        'hpCurrent',
        'hpMax',
        'ac',
        'avatar',
        'tokenColor',
        'tokenFrame',
        'tokenFrameScale',
        'tokenCustomFrame',
        'tokenImageScale',
        'tokenImageX',
        'tokenImageY',
        'tokenImageFit',
        'tokenShowName',
        'tokenShowHp',
        'isSpecial'
      ]),
    []
  );

  const flushCharacterWrites = useCallback(
    async (targetCharId) => {
      if (!user || !effectiveUid || !targetCharId) return;
      const existingTimer = charWriteTimersRef.current.get(targetCharId);
      if (existingTimer) {
        clearTimeout(existingTimer);
        charWriteTimersRef.current.delete(targetCharId);
      }

      const pendingPatch = pendingCharPatchesRef.current.get(targetCharId);
      if (!pendingPatch || Object.keys(pendingPatch).length === 0) return;

      pendingCharPatchesRef.current.delete(targetCharId);
      const prevInFlight = inFlightCharPatchesRef.current.get(targetCharId) || {};
      inFlightCharPatchesRef.current.set(targetCharId, { ...prevInFlight, ...pendingPatch });

      const prevChain = charWriteChainRef.current.get(targetCharId) || Promise.resolve();
      const nextChain = prevChain
        .catch(() => {})
        .then(async () => {
          try {
            const charRef = doc(db, 'artifacts', appId, 'users', effectiveUid, 'characters', targetCharId);
            await setDoc(charRef, pendingPatch, { merge: true });

            const needsTokenSync = Object.keys(pendingPatch).some((k) => TOKEN_SYNC_FIELDS.has(k));
            if (needsTokenSync && roomCode) {
              const latestChar =
                charactersRef.current.find((c) => c.id === targetCharId) || activeCharRef.current;
              if (latestChar) {
                const myTokenId = `player_${effectiveUid}_${targetCharId}`;
                const tokenRef = doc(
                  db,
                  'artifacts',
                  appId,
                  'public',
                  'data',
                  `vtt_tokens_${roomCode}`,
                  myTokenId
                );
                const tokenSnap = await getDoc(tokenRef);
                if (tokenSnap.exists()) {
                  await updateDoc(tokenRef, {
                    name: latestChar.name,
                    hpCurrent: latestChar.hpCurrent,
                    hpMax: latestChar.hpMax,
                    ac: latestChar.ac,
                    avatar: latestChar.avatar || '',
                    color: latestChar.tokenColor || '#38bdf8',
                    tokenFrame: latestChar.tokenFrame || 'default',
                    tokenFrameScale: latestChar.tokenFrameScale ?? 1,
                    tokenCustomFrame: latestChar.tokenCustomFrame || '',
                    tokenImageScale: latestChar.tokenImageScale ?? 1,
                    tokenImageX: latestChar.tokenImageX ?? 0,
                    tokenImageY: latestChar.tokenImageY ?? 0,
                    tokenImageFit: latestChar.tokenImageFit || 'contain',
                    tokenShowName: latestChar.tokenShowName ?? true,
                    tokenShowHp: latestChar.tokenShowHp ?? true,
                    isSpecial: Boolean(latestChar.isSpecial)
                  });
                }
              }
            }

            const curInFlight = inFlightCharPatchesRef.current.get(targetCharId);
            if (curInFlight) {
              const remainingInFlight = { ...curInFlight };
              Object.keys(pendingPatch).forEach((k) => {
                if (remainingInFlight[k] === pendingPatch[k]) {
                  delete remainingInFlight[k];
                }
              });
              if (Object.keys(remainingInFlight).length > 0) {
                inFlightCharPatchesRef.current.set(targetCharId, remainingInFlight);
              } else {
                inFlightCharPatchesRef.current.delete(targetCharId);
              }
            }

            const stillPending = pendingCharPatchesRef.current.has(targetCharId);
            const stillInFlight = inFlightCharPatchesRef.current.has(targetCharId);
            if (!stillPending && !stillInFlight) {
              setSaveStatus('saved');
            }
          } catch (err) {
            console.error('Ошибка сохранения персонажа:', err);
            inFlightCharPatchesRef.current.delete(targetCharId);
            setSaveStatus('error');
          }
        });

      charWriteChainRef.current.set(targetCharId, nextChain);
      await nextChain;
    },
    [user, effectiveUid, roomCode, TOKEN_SYNC_FIELDS]
  );

  const flushAllCharacterWrites = useCallback(async () => {
    const ids = new Set([
      ...pendingCharPatchesRef.current.keys(),
      ...charWriteTimersRef.current.keys()
    ]);
    if (ids.size === 0) return;
    await Promise.all(Array.from(ids).map((id) => flushCharacterWrites(id)));
  }, [flushCharacterWrites]);

  useEffect(() => {
    const handleVisibilitySave = () => {
      if (document.hidden) {
        flushAllCharacterWrites();
      }
    };
    const handleBeforeUnloadSave = () => {
      flushAllCharacterWrites();
    };
    document.addEventListener('visibilitychange', handleVisibilitySave);
    window.addEventListener('beforeunload', handleBeforeUnloadSave);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilitySave);
      window.removeEventListener('beforeunload', handleBeforeUnloadSave);
    };
  }, [flushAllCharacterWrites]);

  const handleUpdateCharacter = (patch) => {
    const targetChar = activeCharRef.current;
    if (!user || !effectiveUid || !targetChar || !patch || typeof patch !== 'object') return;
    const targetCharId = targetChar.id;

    setSaveStatus('saving');
    setCharacters((prev) =>
      prev.map((c) => (c.id === targetCharId ? { ...c, ...patch } : c))
    );

    const prevPending = pendingCharPatchesRef.current.get(targetCharId) || {};
    pendingCharPatchesRef.current.set(targetCharId, { ...prevPending, ...patch });

    const existingTimer = charWriteTimersRef.current.get(targetCharId);
    if (existingTimer) clearTimeout(existingTimer);

    const timer = setTimeout(() => {
      charWriteTimersRef.current.delete(targetCharId);
      flushCharacterWrites(targetCharId);
    }, 180);
    charWriteTimersRef.current.set(targetCharId, timer);
  };

  const handleAddToBackpack = (rawItem) => {
    const targetChar = activeCharRef.current;
    if (!targetChar || !rawItem) return;
    const prevItems = Array.isArray(targetChar.backpackItems) ? targetChar.backpackItems : [];
    const numericWeight = Math.max(0, Number(rawItem.weight) || 0);
    const isEquippable = Boolean(rawItem.equippable);
    const canStack = Boolean(rawItem.stackable) && !isEquippable && Boolean(rawItem.id);

    let nextItems;
    if (canStack) {
      const idx = prevItems.findIndex((it) => it.id === rawItem.id && !it.equipped);
      if (idx >= 0) {
        nextItems = prevItems.map((it, i) =>
          i === idx ? { ...it, quantity: (Number(it.quantity) || 1) + 1 } : it
        );
      } else {
        nextItems = [
          ...prevItems,
          {
            ...rawItem,
            instanceId: createUniqueId('bp'),
            weight: numericWeight,
            quantity: 1,
            equipped: false
          }
        ];
      }
    } else {
      nextItems = [
        ...prevItems,
        {
          ...rawItem,
          instanceId: createUniqueId('bp'),
          weight: numericWeight,
          quantity: 1,
          equipped: false
        }
      ];
    }

    handleUpdateCharacter({ backpackItems: nextItems });
    showToast(`«${rawItem.name}» добавлено в рюкзак!`);
  };

  const knownGrimoireSpellIds = useMemo(() => {
    const ids = new Set();
    const list = Array.isArray(activeChar?.spells) ? activeChar.spells : [];
    for (const s of list) {
      if (s?.catalogId) {
        ids.add(s.catalogId);
        ids.add(String(s.catalogId).replace(/^gr_/, ''));
      }
      if (s?.id) {
        ids.add(s.id);
        ids.add(String(s.id).replace(/^gr_/, ''));
      }
    }
    return Array.from(ids);
  }, [activeChar]);

  const knownGrimoireSpellNames = useMemo(() => {
    const names = new Set();
    const list = Array.isArray(activeChar?.spells) ? activeChar.spells : [];
    for (const s of list) {
      if (s?.name) names.add(s.name.trim().toLowerCase());
    }
    return Array.from(names);
  }, [activeChar]);

  const knownFeatIds = useMemo(() => {
    const ids = new Set();
    const list = Array.isArray(activeChar?.featList) ? activeChar.featList : [];
    for (const f of list) {
      if (f?.id) ids.add(String(f.id));
    }
    return Array.from(ids);
  }, [activeChar]);

  const knownFeatNames = useMemo(() => {
    const names = new Set();
    const list = Array.isArray(activeChar?.featList) ? activeChar.featList : [];
    for (const f of list) {
      if (f?.name) names.add(String(f.name).trim().toLowerCase());
    }
    return Array.from(names);
  }, [activeChar]);

  const customGrimoireSpells = useMemo(() => {
    const list = Array.isArray(activeChar?.spells) ? activeChar.spells : [];
    return list
      .filter((s) => s && !s.catalogId && !String(s.id || '').startsWith('gr_'))
      .map((s) => ({
        ...s,
        isCustom: true,
        source: s.source || 'HB'
      }));
  }, [activeChar]);

  const handleSaveCustomSpell = (spellPayload) => {
    const targetChar = activeCharRef.current;
    if (!targetChar) {
      showToast('Выберите персонажа, чтобы сохранить заклинание.');
      return null;
    }
    const cleanName = String(spellPayload?.name || '').trim();
    if (!cleanName) return null;

    const spellsList = Array.isArray(targetChar.spells) ? targetChar.spells : [];
    const incomingId = spellPayload?.id ? String(spellPayload.id) : '';
    const existing = incomingId ? spellsList.find((s) => s.id === incomingId) : null;

    if (existing) {
      if (existing.catalogId || String(existing.id || '').startsWith('gr_')) {
        showToast('Заклинания из общей базы нельзя изменять.');
        return null;
      }
      const updated = {
        ...existing,
        ...spellPayload,
        id: existing.id,
        name: cleanName,
        level: Number(spellPayload.level) || 0,
        school: spellPayload.school || 'Воплощение',
        castingTime: spellPayload.castingTime || '1 действие',
        range: spellPayload.range || '60 фт.',
        components: spellPayload.components || 'В, С',
        duration: spellPayload.duration || 'Мгновенная',
        concentration: Boolean(spellPayload.concentration),
        ritual: Boolean(spellPayload.ritual),
        isAttack: Boolean(spellPayload.isAttack),
        damageDice: spellPayload.damageDice || '',
        damageType: spellPayload.damageType || '',
        classes: Array.isArray(spellPayload.classes) ? spellPayload.classes : [],
        description: spellPayload.description || '',
        higherLevels: spellPayload.higherLevels || '',
        source: existing.source || 'HB',
        isCustom: true,
        prepared: existing.prepared !== undefined ? existing.prepared : true
      };
      handleUpdateCharacter({
        spells: spellsList.map((s) => (s.id === existing.id ? updated : s))
      });
      showToast(`Заклинание «${updated.name}» обновлено!`);
      return updated;
    }

    const created = {
      ...spellPayload,
      id: `sp_${Date.now()}`,
      name: cleanName,
      level: Number(spellPayload.level) || 0,
      school: spellPayload.school || 'Воплощение',
      castingTime: spellPayload.castingTime || '1 действие',
      range: spellPayload.range || '60 фт.',
      components: spellPayload.components || 'В, С',
      duration: spellPayload.duration || 'Мгновенная',
      concentration: Boolean(spellPayload.concentration),
      ritual: Boolean(spellPayload.ritual),
      isAttack: Boolean(spellPayload.isAttack),
      damageDice: spellPayload.damageDice || '',
      damageType: spellPayload.damageType || '',
      classes: Array.isArray(spellPayload.classes) ? spellPayload.classes : [],
      description: spellPayload.description || '',
      higherLevels: spellPayload.higherLevels || '',
      source: 'HB',
      isCustom: true,
      prepared: true
    };
    handleUpdateCharacter({ spells: [...spellsList, created] });
    showToast(`Заклинание «${created.name}» создано и добавлено в лист!`);
    return created;
  };

  const handleDeleteCustomSpell = (spellId, spellName = '') => {
    const targetChar = activeCharRef.current;
    if (!targetChar || !spellId) return false;
    const spellsList = Array.isArray(targetChar.spells) ? targetChar.spells : [];
    const target = spellsList.find((s) => s.id === spellId);
    if (!target || target.catalogId || String(target.id || '').startsWith('gr_')) {
      return false;
    }
    const next = spellsList.filter((s) => s.id !== spellId);
    handleUpdateCharacter({ spells: next });
    showToast(
      spellName || target.name
        ? `Заклинание «${spellName || target.name}» удалено.`
        : 'Заклинание удалено.'
    );
    return true;
  };

  const handleAddSpellFromGrimoire = (spell) => {
    const targetChar = activeCharRef.current;
    if (!targetChar) {
      showToast('Выберите персонажа, чтобы добавить заклинание.');
      return;
    }
    if (!spell?.name) return;
    const spellsList = Array.isArray(targetChar.spells) ? targetChar.spells : [];
    const normName = spell.name.trim().toLowerCase();
    const exists = spellsList.some(
      (s) =>
        (s?.catalogId &&
          (s.catalogId === spell.id ||
            String(s.catalogId).replace(/^gr_/, '') === spell.id)) ||
        s?.id === spell.id ||
        String(s?.id || '').replace(/^gr_/, '') === spell.id ||
        (s?.name && s.name.trim().toLowerCase() === normName)
    );
    if (exists) return;

    const fullDesc = spell.higherLevels
      ? `${spell.description || ''}\n\n${spell.higherLevels}`.trim()
      : spell.description || '';

    const created = {
      id: spell.id || `sp_${Date.now()}`,
      catalogId: spell.id,
      name: spell.name,
      level: Number(spell.level) || 0,
      school: spell.school || 'Воплощение',
      castingTime: spell.castingTime || '1 действие',
      range: spell.range || '60 футов',
      components: spell.components || 'В, С',
      duration: spell.duration || 'Мгновенная',
      concentration: Boolean(spell.concentration),
      ritual: Boolean(spell.ritual),
      isAttack: Boolean(spell.isAttack),
      damageDice: spell.damageDice || '',
      description: fullDesc,
      higherLevels: spell.higherLevels || '',
      prepared: true
    };
    handleUpdateCharacter({ spells: [...spellsList, created] });
    showToast(`Заклинание «${created.name}» добавлено из Гримуара!`);
  };

  const handleRemoveSpellFromGrimoire = (spellId, spellName = '') => {
    const targetChar = activeCharRef.current;
    if (!targetChar) return;
    const spellsList = Array.isArray(targetChar.spells) ? targetChar.spells : [];
    const cleanId = String(spellId || '').replace(/^gr_/, '');
    const normName = String(spellName || '').trim().toLowerCase();
    const next = spellsList.filter((s) => {
      const sId = String(s?.id || '').replace(/^gr_/, '');
      const sCatId = String(s?.catalogId || '').replace(/^gr_/, '');
      if (s?.id === spellId || s?.catalogId === spellId) return false;
      if (cleanId && (sId === cleanId || sCatId === cleanId)) return false;
      if (normName && s?.name && s.name.trim().toLowerCase() === normName) return false;
      return true;
    });
    if (next.length !== spellsList.length) {
      handleUpdateCharacter({ spells: next });
      showToast(
        spellName
          ? `Заклинание «${spellName}» убрано из листа.`
          : 'Заклинание убрано из листа.'
      );
    }
  };

  const handleAddFeatFromCompendium = (rawFeat) => {
    const targetChar = activeCharRef.current;
    if (!targetChar) {
      showToast('Выберите персонажа, чтобы добавить черту.');
      return false;
    }
    if (!rawFeat?.name) return false;
    const featList = Array.isArray(targetChar.featList) ? targetChar.featList : [];
    const normName = String(rawFeat.name).trim().toLowerCase();
    const exists = featList.some(
      (f) =>
        (f?.id && rawFeat.id && String(f.id) === String(rawFeat.id)) ||
        (f?.name && String(f.name).trim().toLowerCase() === normName)
    );
    if (exists) {
      showToast(`Черта «${rawFeat.name}» уже добавлена персонажу.`);
      return false;
    }

    const created = {
      id: rawFeat.id || `feat_${Date.now()}`,
      name: rawFeat.name,
      category: rawFeat.category || '',
      source: rawFeat.source || '',
      prerequisite: rawFeat.prerequisite || '',
      summary: rawFeat.summary || '',
      description: rawFeat.description || '',
      benefits: Array.isArray(rawFeat.benefits) ? rawFeat.benefits : []
    };
    handleUpdateCharacter({ featList: [...featList, created] });
    showToast(`Черта «${created.name}» добавлена в раздел «Черты»!`);
    return true;
  };

  const handleCreateCharacter = async () => {
    if (!user || !effectiveUid) return;
    if (characters.length >= 10) {
      showToast('Достигнут лимит: максимум 10 персонажей.');
      return;
    }
    await flushAllCharacterWrites();
    const charsCol = collection(db, 'artifacts', appId, 'users', effectiveUid, 'characters');
    const newDoc = doc(charsCol);
    await setDoc(newDoc, {
      ...DEFAULT_CHARACTER,
      name: `Герой #${characters.length + 1}`,
      createdAt: Date.now()
    });
    await updateProfile({ activeCharId: newDoc.id });
    showToast('Новый лист персонажа создан!');
  };

  const handleImportCharacter = async (charPayload) => {
    if (!user || !effectiveUid || !charPayload) return false;
    if (characters.length >= 10) {
      showToast('Достигнут лимит: максимум 10 персонажей.');
      return false;
    }
    try {
      await flushAllCharacterWrites();
      const charsCol = collection(db, 'artifacts', appId, 'users', effectiveUid, 'characters');
      const newDoc = doc(charsCol);
      await setDoc(newDoc, {
        ...DEFAULT_CHARACTER,
        ...charPayload,
        createdAt: Date.now()
      });
      await updateProfile({ activeCharId: newDoc.id });
      showToast(`Персонаж «${charPayload.name || 'Герой'}» импортирован!`);
      return true;
    } catch (err) {
      console.error('Ошибка импорта персонажа:', err);
      showToast('Не удалось сохранить импортированного персонажа.');
      return false;
    }
  };

  const handleDeleteCharacter = async (charId) => {
    if (!user || !effectiveUid || characters.length <= 1) return;
    const pendingTimer = charWriteTimersRef.current.get(charId);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      charWriteTimersRef.current.delete(charId);
    }
    pendingCharPatchesRef.current.delete(charId);
    inFlightCharPatchesRef.current.delete(charId);
    await deleteDoc(doc(db, 'artifacts', appId, 'users', effectiveUid, 'characters', charId));
    joinedWorldKeys.forEach((worldKey) => {
      lastSyncedPartySheetSigRef.current.delete(`${worldKey}::${charId}`);
      deleteDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          `lore_party_${worldKey}`,
          `${effectiveUid}__${charId}`
        )
      ).catch(() => {});
    });
    const remaining = characters.filter((c) => c.id !== charId);
    if (remaining[0]) {
      await updateProfile({ activeCharId: remaining[0].id });
    }
    showToast('Персонаж удалён');
  };

  // Единый обработчик бросков кубиков и заклинаний
  const triggerRoll = async (label, formulaStr, spellMeta = null, customParsed = null) => {
    const parsed = customParsed || (formulaStr ? rollDiceFormula(formulaStr) : null);
    const isDmRoll = profile.role === 'dm';
    const rollerName =
      isDmRoll ? `${profile.displayName} (Мастер)` : activeChar?.name || profile.displayName;

    const entry = {
      id: createUniqueId(),
      roller: rollerName,
      label: isDmRoll ? `[Скрыто] ${label}` : label,
      formula: parsed ? parsed.formula : spellMeta ? `${spellMeta.level} кр.` : '',
      rolls: parsed ? parsed.rolls : [],
      modifier: parsed ? parsed.modifier : 0,
      total: parsed ? parsed.total : null,
      isCrit:
        typeof parsed?.isCrit === 'boolean'
          ? parsed.isCrit
          : Boolean(parsed && parsed.sides === 20 && parsed.count === 1 && parsed.rolls[0] === 20),
      isFumble:
        typeof parsed?.isFumble === 'boolean'
          ? parsed.isFumble
          : Boolean(parsed && parsed.sides === 20 && parsed.count === 1 && parsed.rolls[0] === 1),
      damageBreakdown: Array.isArray(parsed?.damageBreakdown) ? parsed.damageBreakdown : null,
      spellMeta: spellMeta
        ? {
            name: spellMeta.name,
            level: spellMeta.level,
            school: spellMeta.school,
            range: spellMeta.range,
            duration: spellMeta.duration,
            description: spellMeta.description,
            damageType: spellMeta.damageType || ''
          }
        : null,
      isSecret: isDmRoll,
      timestamp: Date.now()
    };

    if (parsed) {
      setLocalRolls((prev) => [entry, ...prev].slice(0, 25));
      setRollFeedOpen(true);
      fireRollEffect(entry);
    } else if (spellMeta) {
      showToast(`Сотворено заклинание: ${spellMeta.name}`);
    }

    if (user && roomCode && !isDmRoll) {
      try {
        const logsCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_logs_${roomCode}`);
        await addDoc(logsCol, entry);
      } catch (err) {
        console.error('Ошибка отправки броска в комнату:', err);
      }
    }
  };

  const rollQuickDicePool = async (options = {}) => {
    const rollMode = options?.mode || 'normal';
    const modValue = Number(options?.modifier) || 0;
    const modSuffix = modValue > 0 ? `+${modValue}` : modValue < 0 ? `${modValue}` : '';
    const isDmRoll = profile.role === 'dm';
    const rollerName =
      isDmRoll ? `${profile.displayName} (Мастер)` : activeChar?.name || profile.displayName;

    if (rollMode === 'advantage' || rollMode === 'disadvantage') {
      const r1 = Math.floor(Math.random() * 20) + 1;
      const r2 = Math.floor(Math.random() * 20) + 1;
      const chosen = rollMode === 'advantage' ? Math.max(r1, r2) : Math.min(r1, r2);
      const grandTotal = chosen + modValue;
      const isAdv = rollMode === 'advantage';
      const formulaLabel = `2d20 (${isAdv ? 'Преим.' : 'Помеха'})${modSuffix}`;
      const baseLabel = `${isAdv ? 'Преимущество' : 'Помеха'}: 2d20${modSuffix} [${r1}, ${r2}]`;

      const entry = {
        id: createUniqueId('roll'),
        roller: rollerName,
        label: isDmRoll ? `[Скрыто] ${baseLabel}` : baseLabel,
        formula: formulaLabel,
        rolls: [r1, r2],
        modifier: modValue,
        total: grandTotal,
        isCrit: chosen === 20,
        isFumble: chosen === 1,
        spellMeta: null,
        isSecret: isDmRoll,
        timestamp: Date.now()
      };

      setLocalRolls((prev) => [entry, ...prev].slice(0, 25));
      setRollFeedOpen(true);
      fireRollEffect(entry);

      if (user && roomCode && !isDmRoll) {
        try {
          const logsCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_logs_${roomCode}`);
          await addDoc(logsCol, entry);
        } catch (err) {
          console.error('Ошибка отправки броска в комнату:', err);
        }
      }
      return;
    }

    const isCustomPool = Boolean(options?.countsOverride);
    const sourceCounts = isCustomPool ? options.countsOverride : quickDiceCounts;
    const entries = Object.entries(sourceCounts).filter(([, qty]) => qty > 0);
    if (entries.length === 0) return;

    const allRolls = [];
    let grandTotal = modValue;
    const parts = [];

    for (const [sidesStr, qty] of entries) {
      const sides = Number(sidesStr);
      parts.push(`${qty}d${sides}`);
      for (let i = 0; i < qty; i++) {
        const r = Math.floor(Math.random() * sides) + 1;
        allRolls.push(r);
        grandTotal += r;
      }
    }

    const baseFormula = parts.join(' + ');
    const formulaLabel = `${baseFormula}${modSuffix}`;
    const isSingleD20 = entries.length === 1 && Number(entries[0][0]) === 20 && entries[0][1] === 1;
    const baseLabel = options?.labelOverride || `Быстрый бросок: ${formulaLabel}`;

    const entry = {
      id: createUniqueId('roll'),
      roller: rollerName,
      label: isDmRoll ? `[Скрыто] ${baseLabel}` : baseLabel,
      formula: formulaLabel,
      rolls: allRolls,
      modifier: modValue,
      total: grandTotal,
      isCrit: isSingleD20 && allRolls[0] === 20,
      isFumble: isSingleD20 && allRolls[0] === 1,
      spellMeta: null,
      isSecret: isDmRoll,
      timestamp: Date.now()
    };

    setLocalRolls((prev) => [entry, ...prev].slice(0, 25));
    setRollFeedOpen(true);
    fireRollEffect(entry);
    if (!isCustomPool) {
      setQuickDiceCounts({});
    }

    if (user && roomCode && !isDmRoll) {
      try {
        const logsCol = collection(db, 'artifacts', appId, 'public', 'data', `vtt_logs_${roomCode}`);
        await addDoc(logsCol, entry);
      } catch (err) {
        console.error('Ошибка отправки броска в комнату:', err);
      }
    }
  };

  if (authChecking) {
    return <AuthLoadingScreen />;
  }

  if (!gateAuthenticated) {
    return (
      <AuthGate
        authTab={authTab}
        setAuthTab={setAuthTab}
        authForm={authForm}
        setAuthForm={setAuthForm}
        authError={authError}
        setAuthError={setAuthError}
        authNotice={authNotice}
        setAuthNotice={setAuthNotice}
        authLoading={authLoading}
        onGoogleSignIn={handleGoogleSignIn}
        onManualAuthSubmit={handleManualAuthSubmit}
        onPasswordReset={handlePasswordReset}
      />
    );
  }

  const isBattleTableActive = activeTab === 'battle' && Boolean(roomCode && effectiveRoomData);
  const isFullHeightWorkspace =
    isBattleTableActive || (activeTab === 'lore' && atlasFullscreen);
  const siteBgUrl = resolveSiteBgUrl(profile.siteBgId, profile.siteBgCustomUrl);
  const siteBgDim =
    typeof profile.siteBgDim === 'number' ? profile.siteBgDim : DEFAULT_SITE_BG_DIM;
  const siteBgBlur =
    typeof profile.siteBgBlur === 'number' ? profile.siteBgBlur : DEFAULT_SITE_BG_BLUR;

  return (
    <div
      data-has-site-bg={siteBgUrl ? 'true' : 'false'}
      className={
        isFullHeightWorkspace
          ? 'ud-app-root relative h-dvh font-serif bg-gradient-to-t from-slate-950 to-slate-900 text-slate-100 flex flex-col overflow-hidden'
          : 'ud-app-root relative min-h-screen font-serif bg-gradient-to-t from-slate-950 to-slate-900 text-slate-100 flex flex-col overflow-x-clip'
      }
    >
      {siteBgUrl && (
        <div
          className="fixed inset-0 pointer-events-none overflow-hidden"
          style={{ zIndex: 0 }}
          aria-hidden="true"
        >
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-[filter,transform] duration-300"
            style={{
              backgroundImage: `url("${siteBgUrl}")`,
              filter: siteBgBlur > 0 ? `blur(${siteBgBlur}px)` : undefined,
              transform: siteBgBlur > 0 ? 'scale(1.04)' : undefined
            }}
          />
          <div
            className="absolute inset-0 transition-colors duration-300"
            style={{ backgroundColor: `rgba(8, 7, 10, ${siteBgDim / 100})` }}
          />
        </div>
      )}

      <header
        className={`ud-header ${
          activeTab === 'lore' ? 'relative' : 'sticky top-0'
        } z-40 backdrop-blur-md`}
      >
        <div className="ud-header-inner max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 sm:py-2.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-2 md:gap-4 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          {/* Left: Emblem + wordmark */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 lg:justify-self-start">
            <div className="w-10 h-10 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl bg-slate-900/5 overflow-hidden flex items-center justify-center shrink-0">
              <img
                src="/squadMain.png"
                alt="ULTIMA DRACONIS"
                className="w-full h-full object-cover"
              />
            </div>
            <h1 className="ud-logo text-xs sm:text-[15px] md:text-base font-serif font-bold tracking-[0.18em] text-amber-200 leading-none whitespace-nowrap">
              ULTIMA DRACONIS
            </h1>
          </div>

          {/* Center: Frameless sculpted navigation tabs */}
          <nav
            className="ud-nav grid grid-cols-4 md:flex items-center gap-1 sm:gap-2 lg:gap-5 order-3 md:order-2 w-full md:w-auto lg:justify-self-center pt-1 md:pt-0"
            aria-label="Main navigation"
          >
            {[
              { id: 'character', label: t('nav.character', 'Персонаж'), icon: Shield },
              { id: 'lore', label: t('nav.lore', 'Хроника'), icon: BookOpen },
              { id: 'compendium', label: t('nav.compendium', 'Компендиум'), icon: Library },
              { id: 'battle', label: t('nav.battle', 'Боевой стол'), icon: Sword }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-active={active ? 'true' : 'false'}
                  onClick={() => {
                    if (tab.id !== 'lore') setAtlasFullscreen(false);
                    if (tab.id !== 'compendium') setBestiaryPickMode(false);
                    if (tab.id === 'battle') setRoomCode('');
                    setActiveTab(tab.id);
                  }}
                  className="ud-nav-item min-w-0 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 lg:px-3 py-1.5 sm:py-2 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.08em] whitespace-nowrap cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate max-w-full">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Borderless, background-free icon-only utility buttons */}
          <div className="relative order-2 md:order-3 shrink-0 flex items-center justify-end gap-2 sm:gap-3 lg:justify-self-end">
            <button
              ref={musicBtnRef}
              type="button"
              onClick={() => setMusicOpen((prev) => !prev)}
              className="ud-header-icon-btn relative flex items-center justify-center gap-1.5 p-1.5 text-amber-200/80 hover:text-amber-200 transition-all cursor-pointer"
              title={t('music.title', 'Музыкальный плеер')}
              aria-label={t('music.title', 'Музыкальный плеер')}
              aria-expanded={musicOpen}
            >
              {musicPlaying && (
                <MiniEqualizer
                  active={musicEqState.isAudioActive}
                  category={musicEqState.category}
                  tone="gold"
                  className="h-3.5"
                />
              )}
              <Music className={`w-5 h-5 shrink-0 ${musicOpen || musicPlaying ? 'text-amber-300' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setProfileMenuOpen(true)}
              className="ud-header-icon-btn relative flex items-center justify-center p-1.5 transition-all cursor-pointer"
              title={`${profile.displayName} • ${
                profile.role === 'dm' ? t('role.dm', 'Мастер') : t('role.player', 'Игрок')
              } — ${t('header.profileTooltip', 'Профиль и настройки сайта')}`}
              aria-label={t('header.profileTooltip', 'Профиль и настройки сайта')}
            >
              {profile.role === 'dm' ? (
                <Crown className="w-5 h-5 text-purple-300/90 hover:text-purple-200" />
              ) : (
                <User className="w-5 h-5 text-sky-300/90 hover:text-sky-200" />
              )}
            </button>
          </div>
        </div>
        <div aria-hidden="true" className="ud-header-rule" />
      </header>

      <main
        className={
          isFullHeightWorkspace
            ? 'relative z-[1] flex-1 w-full flex flex-col min-h-0'
            : 'relative z-[1] flex-1 max-w-7xl w-full mx-auto px-2 sm:px-6 pt-3 sm:pt-4 pb-6'
        }
      >
        <TabErrorBoundary key={activeTab}>
          <Suspense fallback={<TabFallback />}>
              {activeTab === 'character' && (
                <CharacterSheetTab
                  characters={characters}
                  activeChar={activeChar}
                  saveStatus={saveStatus}
                  onSelectChar={async (id) => {
                    await flushAllCharacterWrites();
                    await updateProfile({ activeCharId: id });
                  }}
                  onCreateChar={handleCreateCharacter}
                  onImportChar={handleImportCharacter}
                  onDeleteChar={handleDeleteCharacter}
                  onUpdateChar={handleUpdateCharacter}
                  onOpenGrimoire={() => {
                    setBestiaryPickMode(false);
                    setCompendiumSection('spells');
                    setActiveTab('compendium');
                  }}
                  onRoll={triggerRoll}
                  inspirationMode={profile?.inspirationMode || 'standard'}
                  abilitiesLayout={profile?.abilitiesLayout || 'single'}
                  levelUpMode={profile?.levelUpMode || 'wizard'}
                  isDM={profile?.role === 'dm'}
                  showToast={showToast}
                />
              )}

              {activeTab === 'lore' && (
                <LoreChronicleTab
                  user={user}
                  effectiveUid={effectiveUid}
                  profile={profile}
                  updateProfile={updateProfile}
                  worldsList={worldsList}
                  activeWorldId={activeWorldId}
                  setActiveWorldId={setActiveWorldId}
                  loreEntries={loreEntries}
                  atlasFullscreen={atlasFullscreen}
                  setAtlasFullscreen={setAtlasFullscreen}
                  onRoll={triggerRoll}
                  showToast={showToast}
                />
              )}

              {activeTab === 'compendium' && (
                <CompendiumTab
                  user={user}
                  effectiveUid={effectiveUid}
                  bestiaryEntries={mergedBestiaryEntries}
                  isLoadingBestiary={isLoadingBaseBestiary}
                  activeChar={activeChar}
                  activeSection={compendiumSection}
                  onSectionChange={setCompendiumSection}
                  onAddToBackpack={handleAddToBackpack}
                  onAddSpell={handleAddSpellFromGrimoire}
                  onRemoveSpell={handleRemoveSpellFromGrimoire}
                  customSpells={customGrimoireSpells}
                  onSaveCustomSpell={handleSaveCustomSpell}
                  onDeleteCustomSpell={handleDeleteCustomSpell}
                  knownSpellIds={knownGrimoireSpellIds}
                  knownSpellNames={knownGrimoireSpellNames}
                  onAddFeat={handleAddFeatFromCompendium}
                  knownFeatIds={knownFeatIds}
                  knownFeatNames={knownFeatNames}
                  onBackToCharacter={() => setActiveTab('character')}
                  bestiaryPickMode={bestiaryPickMode}
                  onPickMonsterForBattle={handlePickMonsterForBattle}
                  onCancelBestiaryPick={handleCancelBestiaryPick}
                  onRoll={triggerRoll}
                  showToast={showToast}
                />
              )}

              {activeTab === 'battle' && (
                <VttBattleTab
                  user={user}
                  effectiveUid={effectiveUid}
                  profile={profile}
                  updateProfile={updateProfile}
                  activeChar={activeChar}
                  characters={characters}
                  bestiaryEntries={mergedBestiaryEntries}
                  roomCode={roomCode}
                  setRoomCode={setRoomCode}
                  roomInput={roomInput}
                  setRoomInput={setRoomInput}
                  roomData={effectiveRoomData}
                  allRoomsList={allRoomsList}
                  tokens={effectiveTokens}
                  roomLogs={effectiveRoomLogs}
                  onOpenBestiaryPicker={handleOpenBestiaryPicker}
                  pendingBattleSpawns={pendingBattleSpawns}
                  onConsumeBattleSpawns={handleConsumeBattleSpawns}
                  onRoll={triggerRoll}
                  showToast={showToast}
                />
              )}
            </Suspense>
        </TabErrorBoundary>
      </main>

      {!isFullHeightWorkspace && (
        <footer
          id="ud-site-footer"
          className="relative z-[1] shrink-0 w-full border-t border-amber-500/15 bg-slate-950/45 backdrop-blur-sm mt-auto"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-slate-400/90 font-serif">
            <span className="tracking-wide text-slate-400/75">
              © {CURRENT_YEAR} Ultima Draconis
            </span>
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
              <button
                type="button"
                onClick={handleOpenChangelog}
                title={`${t('header.changelogTooltip', 'Список изменений')} (v${LATEST_CHANGELOG_VERSION})`}
                className="group relative inline-flex items-center gap-1.5 text-slate-300/85 hover:text-amber-200 underline decoration-slate-500/35 hover:decoration-amber-300/70 underline-offset-4 transition-colors cursor-pointer"
              >
                <ScrollText className="w-3.5 h-3.5 text-amber-400/75 group-hover:text-amber-300 transition-colors shrink-0" />
                <span>{t('header.changelogTooltip', 'Список изменений')}</span>
                <span className="text-[10px] font-mono text-amber-300/70 no-underline">
                  v{LATEST_CHANGELOG_VERSION}
                </span>
                {hasUnreadChangelog && (
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)] shrink-0"
                  />
                )}
              </button>
              <button
                type="button"
                onClick={() => handleOpenFeedback('board')}
                className="group inline-flex items-center gap-1.5 text-slate-300/85 hover:text-amber-200 underline decoration-slate-500/35 hover:decoration-amber-300/70 underline-offset-4 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-amber-400/75 group-hover:text-amber-300 transition-colors shrink-0" />
                <span>{t('feedback.footerLink', 'Обратная связь')}</span>
              </button>
              {isFeedbackAdmin && (
                <button
                  type="button"
                  onClick={() => handleOpenFeedback('moderate')}
                  className="group relative inline-flex items-center gap-1.5 text-slate-300/85 hover:text-amber-200 underline decoration-slate-500/35 hover:decoration-amber-300/70 underline-offset-4 transition-colors cursor-pointer"
                >
                  <Inbox className="w-3.5 h-3.5 text-amber-400/75 group-hover:text-amber-300 transition-colors shrink-0" />
                  <span>{t('feedback.adminFooterLink', 'Отзывы')}</span>
                  {visiblePendingFeedbackCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-mono text-[10px] font-extrabold leading-none no-underline">
                      {visiblePendingFeedbackCount}
                    </span>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSupportOpen(true)}
                className="group inline-flex items-center gap-1.5 text-amber-300/85 hover:text-amber-200 underline decoration-amber-500/35 hover:decoration-amber-300/80 underline-offset-4 transition-colors cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5 text-amber-400/80 group-hover:text-amber-300 transition-colors shrink-0" />
                <span>{t('support.footerLink', 'Поддержать проект')}</span>
              </button>
            </div>
          </div>
        </footer>
      )}

      <DiceDrawer
        localRolls={localRolls}
        rollFeedOpen={rollFeedOpen}
        setRollFeedOpen={setRollFeedOpen}
        onClearRolls={() => {
          setLocalRolls([]);
          setRollFeedOpen(false);
        }}
        diceDrawerOpen={diceDrawerOpen}
        setDiceDrawerOpen={setDiceDrawerOpen}
        quickDiceCounts={quickDiceCounts}
        setQuickDiceCounts={setQuickDiceCounts}
        onRollQuickPool={rollQuickDicePool}
        battleActive={isBattleTableActive}
        hasFooter={!isFullHeightWorkspace}
      />

      <ProfileSettingsModal
        isOpen={profileMenuOpen}
        onClose={() => setProfileMenuOpen(false)}
        profile={profile}
        userEmail={user?.email || ''}
        effectiveUid={effectiveUid}
        onUpdateProfile={updateProfile}
        onSignOut={handleSignOutAccount}
        onOpenChangelog={handleOpenChangelog}
        showToast={showToast}
      />

      <ChangelogModal
        isOpen={changelogOpen}
        onClose={() => setChangelogOpen(false)}
      />

      <SupportProjectModal
        isOpen={supportOpen}
        onClose={() => setSupportOpen(false)}
        showToast={showToast}
      />

      <FeedbackModal
        isOpen={feedbackOpen}
        initialTab={feedbackInitialTab}
        onClose={() => setFeedbackOpen(false)}
        user={user}
        profile={profile}
        activeTab={activeTab}
        showToast={showToast}
      />

      {rollPulse && (
        <div
          key={rollPulse.id}
          aria-hidden="true"
          className={`fixed inset-0 z-[9995] pointer-events-none ${
            rollPulse.kind === 'crit' ? 'ud-roll-pulse-crit' : 'ud-roll-pulse-fumble'
          }`}
        />
      )}

      <MusicPlayer
        isOpen={musicOpen}
        onClose={() => setMusicOpen(false)}
        onPlayingChange={setMusicPlaying}
        onEqStateChange={setMusicEqState}
        anchorRef={musicBtnRef}
        roomCode={roomCode}
        roomData={effectiveRoomData}
        effectiveUid={effectiveUid}
        showToast={showToast}
      />

      <RavenChronicler
        enabled={profile?.ravenEnabled !== false}
        suppressed={activeTab === 'battle'}
        rollReaction={ravenRollReaction}
      />

      {toast && (
        <div className="ud-popover fixed bottom-4 left-4 z-50 bg-slate-900 border border-amber-500/50 text-amber-200 px-4 py-2.5 rounded-2xl shadow-2xl text-xs font-semibold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}