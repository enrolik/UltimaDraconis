import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  arrayUnion, collection, doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, addDoc
} from 'firebase/firestore';
import {
  Image as ImageIcon, X, Shield, BookOpen, Edit3, Plus, Trash2,
  Upload, Scroll, Users, Compass, Search, Eye, EyeOff,
  Link2, LayoutGrid, Network, Star, ArrowRight, Maximize2, MapPin,
  UserPlus, Check, RotateCcw
} from 'lucide-react';
import { db, appId } from '../firebase.js';
import {
  ABILITIES,
  ATLAS_NODE_SHAPES
} from '../constants/dnd.js';
import { localizeClassResourceName } from '../utils/levelUpHelpers.js';
import {
  ATLAS_ARCHIVE_IMAGE_ICON_ID,
  ATLAS_ENTRY_ICONS,
  LORE_CATEGORIES,
  getLoreCategoryMeta,
  getAtlasEntryIconComponent,
  getLoreImageFitClass,
  getLoreImageStyle
} from '../constants/atlasIcons.js';
import {
  getModifier, formatMod, getProficiencyBonus, generateCode, getNowTimestamp
} from '../utils/dndHelpers.js';
import { uploadMediaImage } from '../utils/mediaStorage.js';
import LoreAtlasCanvas, { AtlasShapePreviewIcon } from './LoreAtlasCanvas.jsx';
import LoreWorldMap from './LoreWorldMap.jsx';
import DiceFormulaText from './DiceFormulaText.jsx';
import { RichCharacterReadOnlyView } from './RichCharacterTextBlock.jsx';
import { FantasySelect } from './FantasyControls.jsx';
import LoreHomebrewCodex from './LoreHomebrewCodex.jsx';
import { useI18n } from '../i18n/useI18n.js';

export default function LoreChronicleTab({
  user,
  effectiveUid,
  profile,
  updateProfile,
  worldsList,
  activeWorldId,
  setActiveWorldId,
  loreEntries,
  setAtlasFullscreen,
  onRoll,
  showToast
}) {
  const { t } = useI18n();
  const actorUid = effectiveUid || user?.uid || '';
  const isDM = profile.role === 'dm';
  const [newWorldName, setNewWorldName] = useState('');
  const [newWorldDesc, setNewWorldDesc] = useState('');
  const [isCreatingWorld, setIsCreatingWorld] = useState(false);
  const [joinWorldCode, setJoinWorldCode] = useState('');
  const [worldToDelete, setWorldToDelete] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('list');
  const [selectedEntryId, setSelectedEntryId] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [quickLinkTargetId, setQuickLinkTargetId] = useState('');
  const [quickLinkLabel, setQuickLinkLabel] = useState('');
  const [modalLinkTargetId, setModalLinkTargetId] = useState('');
  const [modalLinkLabel, setModalLinkLabel] = useState('');
  const [partyRosterOpen, setPartyRosterOpen] = useState(false);
  const [partyRosterLoading, setPartyRosterLoading] = useState(false);
  const [partyCharactersList, setPartyCharactersList] = useState([]);
  const [inspectedCharId, setInspectedCharId] = useState('');
  const [inspectedSubTab, setInspectedSubTab] = useState('main');
  const [fullscreenInspectorOpen, setFullscreenInspectorOpen] = useState(false);
  const [tileDetailOpen, setTileDetailOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [inspectorIconPickerOpen, setInspectorIconPickerOpen] = useState(false);
  const [atlasEditMode, setAtlasEditMode] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  const inviteTimerRef = useRef(null);

  useEffect(() => () => {
    if (inviteTimerRef.current) clearTimeout(inviteTimerRef.current);
  }, []);

  const handleCopyWorldInvite = useCallback((codeValue) => {
    if (!codeValue) return;
    const done = () => {
      setInviteCopied(true);
      if (inviteTimerRef.current) clearTimeout(inviteTimerRef.current);
      inviteTimerRef.current = setTimeout(() => setInviteCopied(false), 2200);
      showToast('Код приглашения скопирован — отправьте его игрокам!');
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(codeValue).then(done).catch(() => {
        try {
          const ta = document.createElement('textarea');
          ta.value = codeValue;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          done();
        } catch {
          showToast('Не удалось скопировать код');
        }
      });
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = codeValue;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch {
        showToast('Не удалось скопировать код');
      }
    }
  }, [showToast]);

  const [formState, setFormState] = useState({
    category: 'npc',
    name: '',
    image: '',
    imageScale: 1,
    imageX: 0,
    imageY: 0,
    imageFit: 'cover',
    origin: '',
    faction: '',
    status: 'alive',
    eraDate: '',
    description: '',
    dmSecret: '',
    isMain: false,
    hiddenForPlayers: false,
    atlasShape: 'circle',
    atlasIcon: '',
    links: []
  });
  const imagePreviewRef = useRef(null);
  const imageDragRef = useRef(null);
  const [isDraggingLoreImage, setIsDraggingLoreImage] = useState(false);

  useEffect(() => {
    if (!isModalOpen || !formState.image) return undefined;
    const node = imagePreviewRef.current;
    if (!node) return undefined;
    const handleWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const factor = e.deltaY < 0 ? 0.1 : -0.1;
      setFormState((prev) => {
        const cur = Number.isFinite(Number(prev.imageScale)) ? Number(prev.imageScale) : 1;
        const next = Math.min(4, Math.max(0.5, Math.round((cur + factor) * 20) / 20));
        return { ...prev, imageScale: next };
      });
    };
    node.addEventListener('wheel', handleWheel, { passive: false });
    return () => node.removeEventListener('wheel', handleWheel);
  }, [isModalOpen, formState.image]);

  const isWorldOwner = (w) => Boolean(w && actorUid && w.hostId === actorUid);
  const joinedCodes = profile.joinedWorldCodes;
  const availableWorlds = useMemo(() => {
    const codes = Array.isArray(joinedCodes) ? joinedCodes : [];
    return worldsList.filter(
      (w) =>
        Boolean(actorUid && w.hostId === actorUid) ||
        codes.includes(w.code) ||
        codes.includes(w.id) ||
        (Array.isArray(w.memberIds) && Boolean(actorUid) && w.memberIds.includes(actorUid))
    );
  }, [worldsList, joinedCodes, actorUid]);

  const activeWorld = useMemo(
    () => availableWorlds.find((w) => w.id === activeWorldId || w.code === activeWorldId) || null,
    [availableWorlds, activeWorldId]
  );

  const canDeleteLoreEntry = (entry) => {
    if (!entry || !actorUid) return false;
    if (entry.authorId) return entry.authorId === actorUid;
    return isWorldOwner(activeWorld);
  };

  const handleSelectWorld = async (world) => {
    const idToUse = world?.code || world?.id || '';
    setActiveWorldId(idToUse);
    setSelectedEntryId('');
    await updateProfile({ activeWorldId: idToUse });
  };

  const handleCreateWorld = async (e) => {
    e.preventDefault();
    if (!user || !isDM || !newWorldName.trim()) return;
    const code = generateCode();
    const worldRef = doc(db, 'artifacts', appId, 'public', 'data', 'lore_worlds', code);
    await setDoc(worldRef, {
      code,
      name: newWorldName.trim(),
      description: newWorldDesc.trim(),
      hostId: actorUid,
      hostName: profile.displayName,
      memberIds: [actorUid],
      createdAt: getNowTimestamp()
    });
    setNewWorldName('');
    setNewWorldDesc('');
    setIsCreatingWorld(false);
    setActiveWorldId(code);
    await updateProfile({ activeWorldId: code });
    showToast(`Мир «${newWorldName.trim()}» создан! Код: ${code}`);
  };

  const handleJoinWorldByCode = async (e) => {
    e.preventDefault();
    const clean = joinWorldCode.trim().toUpperCase();
    if (!clean) return;
    const worldRef = doc(db, 'artifacts', appId, 'public', 'data', 'lore_worlds', clean);
    let snap = await getDoc(worldRef);
    let found = snap.exists() ? { id: snap.id, ...snap.data() } : null;
    if (!found) {
      found = worldsList.find((w) => (w.code || w.id)?.toUpperCase() === clean) || null;
    }
    if (!found) {
      showToast(`Мир с кодом ${clean} не найден.`);
      return;
    }
    const worldCodeKey = found.code || found.id;
    const prevCodes = Array.isArray(joinedCodes) ? joinedCodes : [];
    const nextJoined = Array.from(new Set([...prevCodes, worldCodeKey]));
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'lore_worlds', found.id), {
      memberIds: arrayUnion(actorUid)
    });
    setJoinWorldCode('');
    setActiveWorldId(worldCodeKey);
    await updateProfile({ activeWorldId: worldCodeKey, joinedWorldCodes: nextJoined });
    showToast(`Вы присоединились к миру «${found.name}»!`);
  };

  const handleConfirmDeleteWorld = async () => {
    if (!user || !worldToDelete) return;
    const target = worldToDelete;
    if (!isWorldOwner(target)) {
      showToast('Удалить мир может только тот, кто его создал.');
      setWorldToDelete(null);
      return;
    }
    const worldKey = target.code || target.id;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'lore_worlds', target.id));
      if (activeWorldId === target.id || activeWorldId === worldKey) {
        setActiveWorldId('');
        setSelectedEntryId('');
        await updateProfile({ activeWorldId: '' });
      }
      showToast(`Мир «${target.name}» удалён.`);
    } catch (err) {
      console.error('Ошибка удаления мира:', err);
      showToast('Не удалось удалить мир.');
    } finally {
      setWorldToDelete(null);
    }
  };

  const visibleLoreEntries = useMemo(
    () => (isDM ? loreEntries : loreEntries.filter((item) => !item.hiddenForPlayers)),
    [loreEntries, isDM]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleLoreEntries.filter((item) => {
      if (categoryFilter === 'main') {
        if (!item.isMain) return false;
      } else if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== 'all' && item.category === 'npc' && item.status !== statusFilter) return false;
      if (q) {
        const matchName = item.name?.toLowerCase().includes(q);
        const matchOrigin = item.origin?.toLowerCase().includes(q);
        const matchDesc = item.description?.toLowerCase().includes(q);
        const matchFaction = item.faction?.toLowerCase().includes(q);
        if (!matchName && !matchOrigin && !matchDesc && !matchFaction) return false;
      }
      return true;
    });
  }, [visibleLoreEntries, categoryFilter, statusFilter, searchQuery]);

  const selectedEntry =
    filteredEntries.find((item) => item.id === selectedEntryId) || null;

  // Двунаправленные связи для выбранной записи (исходящие + входящие из других записей)
  const entryMap = useMemo(
    () => new Map(visibleLoreEntries.map((item) => [item.id, item])),
    [visibleLoreEntries]
  );

  const selectedConnections = useMemo(() => {
    if (!selectedEntry) return [];
    const byTarget = new Map();

    // Исходящие связи из самой записи
    (Array.isArray(selectedEntry.links) ? selectedEntry.links : []).forEach((lnk) => {
      if (!lnk?.targetId || lnk.targetId === selectedEntry.id) return;
      const target = entryMap.get(lnk.targetId);
      if (!target) return;
      byTarget.set(target.id, {
        target,
        label: lnk.label || '',
        edgeStyle: lnk.edgeStyle || '',
        edgeColor: lnk.edgeColor || ''
      });
    });

    // Входящие связи из других записей (чтобы от таверны можно было сразу перейти к NPC/квесту и обратно)
    visibleLoreEntries.forEach((other) => {
      if (other.id === selectedEntry.id) return;
      const match = (Array.isArray(other.links) ? other.links : []).find(
        (lnk) => lnk?.targetId === selectedEntry.id
      );
      if (!match) return;
      const existing = byTarget.get(other.id);
      if (!existing) {
        byTarget.set(other.id, {
          target: other,
          label: match.label || '',
          edgeStyle: match.edgeStyle || '',
          edgeColor: match.edgeColor || ''
        });
      } else {
        if (!existing.label && match.label) existing.label = match.label;
        if (!existing.edgeStyle && match.edgeStyle) existing.edgeStyle = match.edgeStyle;
        if (!existing.edgeColor && match.edgeColor) existing.edgeColor = match.edgeColor;
      }
    });

    return Array.from(byTarget.values());
  }, [selectedEntry, entryMap, visibleLoreEntries]);

  const connectedIdsSet = useMemo(
    () => new Set(selectedConnections.map((c) => c.target.id)),
    [selectedConnections]
  );

  const handleJumpToEntry = (targetId) => {
    const target = entryMap.get(targetId);
    if (!target) return;
    if (categoryFilter !== 'all' && target.category !== categoryFilter) {
      setCategoryFilter('all');
    }
    if (statusFilter !== 'all' && target.category === 'npc' && target.status !== statusFilter) {
      setStatusFilter('all');
    }
    if (searchQuery.trim()) {
      setSearchQuery('');
    }
    setSelectedEntryId(targetId);
  };

  const handleCreateQuickLink = async (sourceId, targetId, customLabel = '') => {
    if (!user || !activeWorld || !isDM || !sourceId || !targetId || sourceId === targetId) return;
    const sourceEntry = entryMap.get(sourceId);
    const targetEntry = entryMap.get(targetId);
    if (!sourceEntry || !targetEntry) return;

    const alreadyLinked =
      (Array.isArray(sourceEntry.links) ? sourceEntry.links : []).some((l) => l.targetId === targetId) ||
      (Array.isArray(targetEntry.links) ? targetEntry.links : []).some((l) => l.targetId === sourceId);

    if (alreadyLinked) {
      showToast('Эти записи уже связаны!');
      return;
    }

    const worldKey = activeWorld.code || activeWorld.id;
    const loreCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_${worldKey}`);
    const nextLinks = [
      ...(Array.isArray(sourceEntry.links) ? sourceEntry.links : []),
      { targetId, label: customLabel.trim() }
    ];

    await updateDoc(doc(loreCol, sourceId), {
      links: nextLinks,
      updatedAt: getNowTimestamp()
    });
    showToast(`Связано: «${sourceEntry.name}» ↔ «${targetEntry.name}»`);
  };

  const handleRemoveLinkBetween = async (entryAId, entryBId) => {
    if (!user || !activeWorld || !isDM) return;
    const worldKey = activeWorld.code || activeWorld.id;
    const loreCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_${worldKey}`);
    const entryA = entryMap.get(entryAId);
    const entryB = entryMap.get(entryBId);

    if (entryA && Array.isArray(entryA.links) && entryA.links.some((l) => l.targetId === entryBId)) {
      await updateDoc(doc(loreCol, entryAId), {
        links: entryA.links.filter((l) => l.targetId !== entryBId),
        updatedAt: getNowTimestamp()
      });
    }
    if (entryB && Array.isArray(entryB.links) && entryB.links.some((l) => l.targetId === entryAId)) {
      await updateDoc(doc(loreCol, entryBId), {
        links: entryB.links.filter((l) => l.targetId !== entryAId),
        updatedAt: getNowTimestamp()
      });
    }
    showToast('Связь удалена');
  };

  const handleUpdateLinkStyle = async (entryAId, entryBId, patch) => {
    if (!user || !activeWorld || !isDM || !entryAId || !entryBId) return;
    const worldKey = activeWorld.code || activeWorld.id;
    const loreCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_${worldKey}`);
    const entryA = entryMap.get(entryAId);
    const entryB = entryMap.get(entryBId);
    const nowTs = getNowTimestamp();

    const applyPatch = (lnk) => {
      if (patch === null) {
        const cleaned = { targetId: lnk.targetId, label: lnk.label || '' };
        return cleaned;
      }
      const next = { ...lnk };
      if (Object.prototype.hasOwnProperty.call(patch, 'edgeStyle')) {
        if (patch.edgeStyle) next.edgeStyle = patch.edgeStyle;
        else delete next.edgeStyle;
      }
      if (Object.prototype.hasOwnProperty.call(patch, 'edgeColor')) {
        if (patch.edgeColor) next.edgeColor = patch.edgeColor;
        else delete next.edgeColor;
      }
      return next;
    };

    const aLinks = Array.isArray(entryA?.links) ? entryA.links : [];
    const bLinks = Array.isArray(entryB?.links) ? entryB.links : [];
    const aHas = aLinks.some((l) => l.targetId === entryBId);
    const bHas = bLinks.some((l) => l.targetId === entryAId);

    if (aHas) {
      await updateDoc(doc(loreCol, entryAId), {
        links: aLinks.map((l) => (l.targetId === entryBId ? applyPatch(l) : l)),
        updatedAt: nowTs
      });
    }
    if (bHas) {
      await updateDoc(doc(loreCol, entryBId), {
        links: bLinks.map((l) => (l.targetId === entryAId ? applyPatch(l) : l)),
        updatedAt: nowTs
      });
    }
  };


  const handleToggleMainEntry = async (entry) => {
    if (!user || !activeWorld || !isDM || !entry) return;
    const worldKey = activeWorld.code || activeWorld.id;
    const loreCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_${worldKey}`);
    await updateDoc(doc(loreCol, entry.id), {
      isMain: !entry.isMain,
      updatedAt: getNowTimestamp()
    });
    showToast(!entry.isMain ? 'Отмечено как главная запись' : 'Снята отметка главной записи');
  };

  const handleToggleHiddenEntry = async (entry) => {
    if (!user || !activeWorld || !isDM || !entry) return;
    const nextHidden = !entry.hiddenForPlayers;
    const worldKey = activeWorld.code || activeWorld.id;
    const loreCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_${worldKey}`);
    await updateDoc(doc(loreCol, entry.id), {
      hiddenForPlayers: nextHidden,
      updatedAt: getNowTimestamp()
    });
    showToast(
      nextHidden
        ? `Запись «${entry.name}» скрыта от игроков`
        : `Запись «${entry.name}» показана игрокам`
    );
  };

  const handleUpdateEntryShape = async (entryId, shapeId) => {
    if (!user || !activeWorld || !isDM || !entryId) return;
    const worldKey = activeWorld.code || activeWorld.id;
    const loreCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_${worldKey}`);
    await updateDoc(doc(loreCol, entryId), {
      atlasShape: shapeId,
      updatedAt: getNowTimestamp()
    });
  };

  const handleUpdateEntryIcon = async (entryId, iconId) => {
    if (!user || !activeWorld || !isDM || !entryId) return;
    const worldKey = activeWorld.code || activeWorld.id;
    const loreCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_${worldKey}`);
    await updateDoc(doc(loreCol, entryId), {
      atlasIcon: iconId || '',
      updatedAt: getNowTimestamp()
    });
  };

  const handleUpdateAtlasBg = async (patch) => {
    if (!user || !activeWorld || !isDM) return;
    const worldRef = doc(db, 'artifacts', appId, 'public', 'data', 'lore_worlds', activeWorld.id);
    const updates = {};
    if (patch.image !== undefined) updates.atlasBgImage = patch.image;
    if (patch.size !== undefined) updates.atlasBgSize = patch.size;
    if (patch.blur !== undefined) updates.atlasBgBlur = patch.blur;
    if (patch.edgeStyle !== undefined) updates.atlasEdgeStyle = patch.edgeStyle;
    if (patch.edgeColor !== undefined) updates.atlasEdgeColor = patch.edgeColor;
    if (patch.floating !== undefined) updates.atlasFloating = Boolean(patch.floating);
    if (Object.keys(updates).length === 0) return;
    await updateDoc(worldRef, updates);
  };

  const handleUpdateWorldMap = async (patch) => {
    if (!user || !activeWorld || !isDM) return;
    const worldRef = doc(db, 'artifacts', appId, 'public', 'data', 'lore_worlds', activeWorld.id);
    const updates = {};
    if (patch.worldMapImage !== undefined) updates.worldMapImage = patch.worldMapImage;
    if (patch.worldMapPins !== undefined) updates.worldMapPins = patch.worldMapPins;
    if (Object.keys(updates).length === 0) return;
    await updateDoc(worldRef, updates);
  };

  const openCreateModal = () => {
    if (!isDM) return;
    setEditingEntry(null);
    setModalLinkTargetId('');
    setModalLinkLabel('');
    setFormState({
      category: categoryFilter === 'all' || categoryFilter === 'main' ? 'npc' : categoryFilter,
      name: '',
      image: '',
      imageScale: 1,
      imageX: 0,
      imageY: 0,
      imageFit: 'cover',
      origin: '',
      faction: '',
      status: 'alive',
      eraDate: '',
      description: '',
      dmSecret: '',
      isMain: categoryFilter === 'main',
      hiddenForPlayers: false,
      atlasShape: 'circle',
      atlasIcon: '',
      links: []
    });
    setIsModalOpen(true);
  };

  const openEditModal = (entry) => {
    if (!isDM) return;
    setEditingEntry(entry);
    setModalLinkTargetId('');
    setModalLinkLabel('');
    setFormState({
      category: entry.category || 'npc',
      name: entry.name || '',
      image: entry.image || '',
      imageScale: Number.isFinite(Number(entry.imageScale)) ? Number(entry.imageScale) : 1,
      imageX: Number.isFinite(Number(entry.imageX)) ? Number(entry.imageX) : 0,
      imageY: Number.isFinite(Number(entry.imageY)) ? Number(entry.imageY) : 0,
      imageFit: entry.imageFit === 'contain' ? 'contain' : 'cover',
      origin: entry.origin || '',
      faction: entry.faction || '',
      status: entry.status || 'alive',
      eraDate: entry.eraDate || '',
      description: entry.description || '',
      dmSecret: entry.dmSecret || '',
      isMain: Boolean(entry.isMain),
      hiddenForPlayers: Boolean(entry.hiddenForPlayers),
      atlasShape: entry.atlasShape || 'circle',
      atlasIcon: entry.atlasIcon || '',
      links: Array.isArray(entry.links) ? entry.links : []
    });
    setIsModalOpen(true);
  };

  const handleLoreImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { url, storedIn } = await uploadMediaImage(file, {
        folder: 'lore',
        ownerId: user?.uid || '',
        maxDim: 640,
        quality: 0.82,
        maxMb: 5
      });
      setFormState((prev) => ({
        ...prev,
        image: url,
        imageScale: 1,
        imageX: 0,
        imageY: 0,
        imageFit: 'cover'
      }));
      showToast(
        storedIn === 'storage'
          ? 'Изображение загружено в облачное хранилище!'
          : 'Изображение сжато и загружено!'
      );
    } catch (err) {
      showToast(err?.message || 'Не удалось обработать изображение.');
    }
    e.target.value = '';
  };

  const handleLorePreviewPointerDown = (e) => {
    if (!formState.image) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    imageDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: Number.isFinite(Number(formState.imageX)) ? Number(formState.imageX) : 0,
      origY: Number.isFinite(Number(formState.imageY)) ? Number(formState.imageY) : 0,
      width: rect.width || 128,
      height: rect.height || 128
    };
    setIsDraggingLoreImage(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleLorePreviewPointerMove = (e) => {
    const drag = imageDragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dxPct = ((e.clientX - drag.startX) / drag.width) * 100;
    const dyPct = ((e.clientY - drag.startY) / drag.height) * 100;
    const nextX = Math.max(-80, Math.min(80, Math.round(drag.origX + dxPct)));
    const nextY = Math.max(-80, Math.min(80, Math.round(drag.origY + dyPct)));
    setFormState((prev) => ({ ...prev, imageX: nextX, imageY: nextY }));
  };

  const handleLorePreviewPointerUp = (e) => {
    const drag = imageDragRef.current;
    if (!drag) return;
    if (e.currentTarget.hasPointerCapture?.(drag.pointerId)) {
      e.currentTarget.releasePointerCapture?.(drag.pointerId);
    }
    imageDragRef.current = null;
    setIsDraggingLoreImage(false);
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    if (!user || !activeWorld || !isDM || !formState.name.trim()) return;
    const worldKey = activeWorld.code || activeWorld.id;
    const loreCol = collection(db, 'artifacts', appId, 'public', 'data', `lore_${worldKey}`);

    if (editingEntry) {
      await updateDoc(doc(loreCol, editingEntry.id), {
        ...formState,
        updatedAt: getNowTimestamp()
      });
      setSelectedEntryId(editingEntry.id);
      showToast('Запись хроники обновлена');
    } else {
      const created = await addDoc(loreCol, {
        ...formState,
        authorId: actorUid,
        authorName: profile.displayName,
        createdAt: getNowTimestamp()
      });
      setSelectedEntryId(created.id);
      showToast('Новая запись добавлена в хронику!');
    }
    setIsModalOpen(false);
  };

  const handleDeleteEntry = async (id) => {
    if (!user || !activeWorld || !isDM) return;
    const target = loreEntries.find((item) => item.id === id);
    if (!canDeleteLoreEntry(target)) {
      showToast('Удалить запись может только тот, кто её создал.');
      return;
    }
    const worldKey = activeWorld.code || activeWorld.id;
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `lore_${worldKey}`, id));
    if (selectedEntryId === id) {
      setSelectedEntryId('');
      setTileDetailOpen(false);
      setFullscreenInspectorOpen(false);
    }
    showToast('Запись удалена из хроники');
  };

  const activeWorldIdValue = activeWorld?.id || '';
  const activeWorldKeyValue = activeWorld?.code || activeWorld?.id || '';
  const activeWorldHostId = activeWorld?.hostId || '';
  const activeWorldMembers = activeWorld?.memberIds;
  const activeWorldMemberCount = Array.isArray(activeWorldMembers) ? activeWorldMembers.length : 0;

  const loadPartyPlayerSheets = useCallback(async () => {
    if (!user || !isDM || !activeWorldKeyValue) return;
    setPartyRosterLoading(true);
    try {
      const partyCol = collection(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        `lore_party_${activeWorldKeyValue}`
      );
      const snap = await getDocs(partyCol);
      const foundChars = [];
      snap.docs.forEach((d) => {
        const data = d.data() || {};
        const ownerUid = data.ownerUid || '';
        if (
          ownerUid &&
          (ownerUid === effectiveUid || ownerUid === user.uid || ownerUid === activeWorldHostId)
        ) {
          return;
        }
        foundChars.push({
          ...data,
          id: d.id,
          rawId: data.rawId || d.id,
          ownerUid,
          ownerName: data.ownerName || 'Игрок'
        });
      });

      foundChars.sort((a, b) =>
        String(a.name || '').localeCompare(String(b.name || ''), undefined, { sensitivity: 'base' })
      );
      setPartyCharactersList(foundChars);
      setInspectedCharId((prev) =>
        foundChars.length > 0 && !foundChars.some((c) => c.id === prev) ? foundChars[0].id : prev
      );
    } catch (err) {
      if (err?.code === 'permission-denied') {
        console.warn('Недостаточно прав для чтения снимков листов игроков:', err);
        showToast(t('lore.partyPermissionError', 'Нет доступа к листам игроков. Проверьте правила Firestore.'));
      } else {
        console.error('Ошибка чтения листа игрока:', err);
      }
    } finally {
      setPartyRosterLoading(false);
    }
  }, [user, isDM, activeWorldKeyValue, activeWorldHostId, effectiveUid, showToast, t]);

  useEffect(() => {
    if (!partyRosterOpen || !isDM || !activeWorldIdValue) return;
    let cancelled = false;
    const rafId = requestAnimationFrame(() => {
      if (!cancelled) {
        loadPartyPlayerSheets();
      }
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [partyRosterOpen, isDM, activeWorldIdValue, activeWorldMemberCount, loadPartyPlayerSheets]);

  useEffect(() => {
    if (!fullscreenInspectorOpen && !lightboxImage && !tileDetailOpen) return;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (lightboxImage) {
        setLightboxImage(null);
        return;
      }
      if (tileDetailOpen && !isModalOpen) {
        setTileDetailOpen(false);
        return;
      }
      if (fullscreenInspectorOpen && !isModalOpen && !partyRosterOpen) {
        setFullscreenInspectorOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenInspectorOpen, lightboxImage, tileDetailOpen, isModalOpen, partyRosterOpen]);

  const inspectedChar =
    partyCharactersList.find((c) => c.id === inspectedCharId) || partyCharactersList[0] || null;

  if (!activeWorld) {
    return (
      <div className="space-y-6">
        <section className="ud-compendium-header pt-2 pb-1 space-y-4">
          <div className="flex flex-col items-center text-center gap-1.5">
            <h2 className="ud-compendium-title text-xl sm:text-3xl font-bold text-amber-300 flex items-center justify-center gap-3 w-full">
              <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 shrink-0" />
              <span>{t('lore.worldsTitle', 'Хроника • Миры')}</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-300/85 max-w-2xl px-2 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
              {isDM
                ? t('lore.worldsSubtitleDM', 'Общий мир кампании, позволяющий всей партии видеть историю встреченных NPC, локаций и событий.')
                : t('lore.worldsSubtitlePlayer', 'Присоединитесь к миру по коду Мастера, чтобы открыть его хронику.')}
            </p>
          </div>

          <div className="ud-compendium-tabs flex flex-wrap items-center justify-center gap-2.5 pt-3">
            {isDM && (
              <button
                type="button"
                data-active={isCreatingWorld ? 'true' : 'false'}
                onClick={() => setIsCreatingWorld(!isCreatingWorld)}
                className="ud-compendium-tab cursor-pointer whitespace-nowrap"
              >
                <span className="ud-compendium-tab-inner px-5 py-1.5 text-xs font-bold flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('lore.createWorld', 'Создать мир')}</span>
                </span>
              </button>
            )}
            <form onSubmit={handleJoinWorldByCode} className="flex items-center gap-2">
              <input
                type="text"
                maxLength={8}
                placeholder={t('lore.worldCodePlaceholder', 'КОД МИРА')}
                value={joinWorldCode}
                onChange={(e) => setJoinWorldCode(e.target.value.toUpperCase())}
                className="w-36 px-3.5 py-1.5 rounded-lg bg-slate-950/90 border border-amber-500/35 font-mono text-xs uppercase tracking-widest text-amber-300 text-center focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                data-active={!isDM ? 'true' : 'false'}
                className="ud-compendium-tab cursor-pointer whitespace-nowrap"
              >
                <span className="ud-compendium-tab-inner px-5 py-1.5 text-xs font-bold flex items-center gap-1.5">
                  <span>{t('lore.joinByCode', 'Войти по коду')}</span>
                </span>
              </button>
            </form>
          </div>
        </section>

        {isDM && isCreatingWorld && (
          <form
            onSubmit={handleCreateWorld}
            className="bg-slate-900 border border-amber-500/40 rounded-2xl p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-amber-400">{t('lore.newWorld', 'Новый мир')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder={t('lore.worldNamePlaceholder', 'Название мира (напр. Забытые Королевства)')}
                value={newWorldName}
                onChange={(e) => setNewWorldName(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
              />
              <input
                type="text"
                placeholder={t('lore.worldDescPlaceholder', 'Краткое описание (необязательно)')}
                value={newWorldDesc}
                onChange={(e) => setNewWorldDesc(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsCreatingWorld(false)}
                className="px-3 py-1.5 rounded-xl text-xs text-slate-400"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 text-amber-300 font-bold text-xs transition-colors"
              >
                Создать мир
              </button>
            </div>
          </form>
        )}

        {availableWorlds.length === 0 ? (
          <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-12 text-center space-y-2">
            <Compass className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-400">
              {isDM ? 'Вы ещё не создали ни одного мира' : 'Вы ещё не присоединились ни к одному миру'}
            </p>
            <p className="text-xs text-slate-500">
              {isDM
                ? 'Нажмите «Создать мир», чтобы начать вести хронику кампании.'
                : 'Попросите 6-значный код мира у Мастера или переключите роль в шапке.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableWorlds.map((w) => (
              <div
                key={w.id}
                onClick={() => handleSelectWorld(w)}
                className="bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 hover:border-amber-500/50 rounded-2xl p-4 cursor-pointer transition-all space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-base text-amber-300 truncate">{w.name}</h3>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] text-amber-400">
                      {w.code || w.id}
                    </span>
                    {isWorldOwner(w) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setWorldToDelete(w);
                        }}
                        className="p-1 rounded-lg bg-rose-950/50 hover:bg-rose-900/70 border border-rose-500/30 text-rose-300 transition-colors"
                        title="Удалить мир"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                {w.description && (
                  <p className="text-xs text-slate-400 line-clamp-2">{w.description}</p>
                )}
                <div className="text-[11px] text-slate-500 pt-1">
                  Мастер: {w.hostName || 'Мастер'}
                </div>
              </div>
            ))}
          </div>
        )}

        {worldToDelete && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="ud-ornate ud-modal-polish ud-modal-polish-danger bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl">
              <h3 className="ud-modal-title ud-modal-title-danger text-sm sm:text-base font-bold uppercase">
                Удаление мира
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed text-center">
                Вы действительно хотите удалить мир{' '}
                <strong className="text-amber-300">«{worldToDelete.name}»</strong> (код:{' '}
                <span className="font-mono text-amber-400">{worldToDelete.code || worldToDelete.id}</span>)?
                Это действие нельзя отменить.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWorldToDelete(null)}
                  className="ud-btn-obsidian px-4 py-2 text-xs font-semibold"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteWorld}
                  className="ud-btn-danger px-4 py-2 text-xs font-bold transition-colors"
                >
                  Удалить мир
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const isAtlasViewMode = viewMode === 'atlas';
  const canEditAtlas = Boolean(isDM);
  const isAtlasEditActive = Boolean(isDM && atlasEditMode);
  const canEditWorldMap = Boolean(isDM);

  const atlasInspectorNode =
    isAtlasViewMode && selectedEntry && fullscreenInspectorOpen ? (() => {
      const catMeta = getLoreCategoryMeta(selectedEntry.category);
      const canModifyEntry = Boolean(isDM && atlasEditMode);
      const availableLinkTargets = loreEntries.filter(
        (item) => item.id !== selectedEntry.id && !connectedIdsSet.has(item.id)
      );

      return (
        <div
          data-atlas-overlay="true"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute top-3 right-3 bottom-3 w-80 sm:w-96 max-w-[calc(100%-1.5rem)] z-30 bg-slate-950/75 backdrop-blur-xl border border-amber-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto"
        >
          <div className="px-4 py-3 border-b border-slate-700/50 flex items-start justify-between gap-2 bg-slate-950/55">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${catMeta.badgeClass}`}
                >
                  {catMeta.label}
                </span>

                {selectedEntry.isMain && (
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-semibold flex items-center gap-0.5">
                    <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" /> Главная
                  </span>
                )}

                {isDM && selectedEntry.hiddenForPlayers && (
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-950/75 border border-amber-500/45 text-amber-300 text-[10px] font-semibold flex items-center gap-0.5">
                    <EyeOff className="w-2.5 h-2.5" /> Скрыто
                  </span>
                )}

                {catMeta.showStatus && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                      selectedEntry.status === 'alive'
                        ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/30'
                        : selectedEntry.status === 'dead'
                        ? 'bg-rose-950/80 text-rose-400 border border-rose-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {selectedEntry.status === 'alive'
                      ? '● Жив'
                      : selectedEntry.status === 'dead'
                      ? '✝ Мертв'
                      : '? Неизвестно'}
                  </span>
                )}

                {selectedEntry.eraDate && (
                  <span className="px-1.5 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] font-mono text-amber-300">
                    {selectedEntry.eraDate}
                  </span>
                )}
              </div>
              <h4 className="text-sm sm:text-base font-extrabold text-slate-100 leading-snug break-words">
                {selectedEntry.name}
              </h4>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {canModifyEntry && (
                <>
                  <button
                    type="button"
                    onClick={() => handleToggleMainEntry(selectedEntry)}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      selectedEntry.isMain
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900/70 hover:bg-slate-800 border-slate-700/60 text-slate-400 hover:text-amber-300'
                    }`}
                    title={
                      selectedEntry.isMain
                        ? t('lore.unmarkMainTip', 'Убрать из главных записей')
                        : t('lore.markMainTip', 'Отметить как главную запись')
                    }
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        selectedEntry.isMain ? 'fill-amber-400 text-amber-400' : ''
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleHiddenEntry(selectedEntry)}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      selectedEntry.hiddenForPlayers
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900/70 hover:bg-slate-800 border-slate-700/60 text-slate-400 hover:text-amber-300'
                    }`}
                    title={
                      selectedEntry.hiddenForPlayers
                        ? t('lore.showEntryTip', 'Показать запись игрокам')
                        : t('lore.hideEntryTip', 'Скрыть запись от игроков')
                    }
                  >
                    {selectedEntry.hiddenForPlayers ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedEntry)}
                    className="p-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-800 border border-slate-700/60 text-amber-300"
                    title={t('lore.editEntryTitle', 'Редактировать запись')}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {canDeleteLoreEntry(selectedEntry) && (
                    <button
                      type="button"
                      onClick={() => handleDeleteEntry(selectedEntry.id)}
                      className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/35 text-rose-300"
                      title={t('lore.deleteEntryTip', 'Удалить запись')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
              <button
                type="button"
                onClick={() => setFullscreenInspectorOpen(false)}
                className="p-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-800 border border-slate-700/60 text-slate-300 hover:text-white"
                title={t('lore.hideCardTip', 'Скрыть карточку')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
            {selectedEntry.image && (
              <button
                type="button"
                onClick={() =>
                  setLightboxImage({
                    src: selectedEntry.image,
                    title: selectedEntry.name
                  })
                }
                className="relative group w-full max-h-48 rounded-xl overflow-hidden border border-slate-700/60 bg-slate-950/60 block cursor-zoom-in"
                title="Открыть картинку на весь экран"
              >
                <div className="w-full h-48 overflow-hidden transition-transform duration-200 group-hover:scale-[1.03]">
                  <img
                    src={selectedEntry.image}
                    alt={selectedEntry.name}
                    style={getLoreImageStyle(selectedEntry)}
                    className={`w-full h-full ${getLoreImageFitClass(selectedEntry)}`}
                  />
                </div>
                <span className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-slate-950/75 border border-amber-500/40 text-amber-300 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-3.5 h-3.5" />
                </span>
              </button>
            )}

            {canModifyEntry && (() => {
              const isArchiveImageSelected =
                selectedEntry.atlasIcon === ATLAS_ARCHIVE_IMAGE_ICON_ID;
              const ActiveIconComp = getAtlasEntryIconComponent(
                selectedEntry.atlasIcon,
                selectedEntry.category
              );
              const activeIconObj = ATLAS_ENTRY_ICONS.find(
                (opt) => opt.id === selectedEntry.atlasIcon
              );
              return (
                <div className="p-2.5 rounded-xl bg-slate-950/55 border border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center overflow-hidden shrink-0 ${catMeta.badgeClass}`}
                      >
                        {isArchiveImageSelected && selectedEntry.image ? (
                          <img
                            src={selectedEntry.image}
                            alt="Картинка архива"
                            style={getLoreImageStyle(selectedEntry)}
                            className={`w-full h-full ${getLoreImageFitClass(selectedEntry)}`}
                          />
                        ) : isArchiveImageSelected ? (
                          <ImageIcon className="w-4 h-4" />
                        ) : (
                          <ActiveIconComp className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                          Иконка на атласе
                        </div>
                        <div className="text-[11px] font-semibold text-slate-200 truncate">
                          {isArchiveImageSelected
                            ? 'Картинка архива'
                            : activeIconObj
                            ? activeIconObj.label
                            : 'Авто (по категории)'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectorIconPickerOpen((prev) => !prev)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-500/45 text-[11px] font-semibold text-amber-300 transition-colors shrink-0"
                    >
                      {inspectorIconPickerOpen ? 'Скрыть' : 'Выбрать'}
                    </button>
                  </div>

                  {inspectorIconPickerOpen && (
                    <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                      <div className="grid grid-cols-6 gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await handleUpdateEntryIcon(
                              selectedEntry.id,
                              ATLAS_ARCHIVE_IMAGE_ICON_ID
                            );
                            setInspectorIconPickerOpen(false);
                          }}
                          title={
                            selectedEntry.image
                              ? 'Картинка архива'
                              : 'Картинка архива (добавьте фото в запись)'
                          }
                          className={`h-8 rounded-lg border flex items-center justify-center overflow-hidden transition-all ${
                            isArchiveImageSelected
                              ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                              : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-amber-500/50 hover:text-amber-300'
                          }`}
                        >
                          {selectedEntry.image ? (
                            <img
                              src={selectedEntry.image}
                              alt="Картинка архива"
                              style={getLoreImageStyle(selectedEntry)}
                              className={`w-full h-full ${getLoreImageFitClass(selectedEntry)}`}
                            />
                          ) : (
                            <ImageIcon className="w-4 h-4" />
                          )}
                        </button>
                        {ATLAS_ENTRY_ICONS.map(({ id: iconId, label, Icon }) => {
                          const active = selectedEntry.atlasIcon === iconId;
                          return (
                            <button
                              key={iconId}
                              type="button"
                              onClick={async () => {
                                await handleUpdateEntryIcon(selectedEntry.id, iconId);
                                setInspectorIconPickerOpen(false);
                              }}
                              title={label}
                              className={`h-8 rounded-lg border flex items-center justify-center transition-all ${
                                active
                                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                  : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-amber-500/50 hover:text-amber-300'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </button>
                          );
                        })}
                      </div>
                      {selectedEntry.atlasIcon && (
                        <button
                          type="button"
                          onClick={async () => {
                            await handleUpdateEntryIcon(selectedEntry.id, '');
                            setInspectorIconPickerOpen(false);
                          }}
                          className="w-full py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-[10px] font-semibold text-slate-400 hover:text-amber-300 transition-colors"
                        >
                          Сбросить на иконку по умолчанию
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {(selectedEntry.origin || selectedEntry.faction) && (
              <div className="flex flex-wrap gap-2.5 text-[11px] text-amber-300/90">
                {selectedEntry.origin && (
                  <span className="flex items-center gap-1">
                    <Compass className="w-3 h-3" /> Откуда: {selectedEntry.origin}
                  </span>
                )}
                {selectedEntry.faction && (
                  <span className="flex items-center gap-1">
                    <Shield className="w-3 h-3" /> Фракция: {selectedEntry.faction}
                  </span>
                )}
              </div>
            )}

            <p className="text-slate-100 leading-relaxed whitespace-pre-line drop-shadow-sm">
              {selectedEntry.description ? (
                <DiceFormulaText
                  text={selectedEntry.description}
                  onRoll={onRoll}
                  rollLabel={selectedEntry.name}
                />
              ) : (
                'Подробное описание пока не добавлено.'
              )}
            </p>

            <div className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/70 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Link2 className="w-3 h-3" /> Связи в хронике ({selectedConnections.length})
              </span>

              {selectedConnections.length > 0 ? (
                <div className="space-y-1.5">
                  {selectedConnections.map(({ target, label }) => {
                    const targetMeta = getLoreCategoryMeta(target.category);
                    const TargetFallbackIcon = getAtlasEntryIconComponent(
                      target.atlasIcon,
                      target.category
                    );
                    return (
                      <div
                        key={target.id}
                        className="p-1.5 rounded-xl bg-slate-900/55 border border-slate-800/80 hover:border-amber-500/45 transition-colors group"
                      >
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              handleJumpToEntry(target.id);
                              setFullscreenInspectorOpen(true);
                            }}
                            className="flex-1 min-w-0 flex items-center gap-2 text-left"
                          >
                            <div className="w-7 h-7 rounded-full bg-slate-950 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                              {target.image ? (
                                <img
                                  src={target.image}
                                  alt={target.name}
                                  style={getLoreImageStyle(target)}
                                  className={`w-full h-full ${getLoreImageFitClass(target)}`}
                                />
                              ) : (
                                <TargetFallbackIcon className={`w-3.5 h-3.5 ${targetMeta.textClass}`} />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-semibold text-slate-100 group-hover:text-amber-300 truncate">
                                {target.name}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                <span className={targetMeta.textClass}>
                                  {t(`loreCat.${targetMeta.id}.shortLabel`, targetMeta.shortLabel)}
                                </span>
                                {label && <span className="text-amber-300/90"> · {label}</span>}
                              </div>
                            </div>
                          </button>

                          {canModifyEntry && (
                            <button
                              type="button"
                              onClick={() => handleRemoveLinkBetween(selectedEntry.id, target.id)}
                              className="p-1 text-slate-500 hover:text-rose-400 shrink-0"
                              title={t('lore.removeLink', 'Убрать связь')}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500">
                  {t('lore.noLinkedEntries', 'Пока нет привязанных NPC, локаций или событий.')}
                </p>
              )}

              {canModifyEntry && availableLinkTargets.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                  <FantasySelect
                    value={quickLinkTargetId}
                    onChange={setQuickLinkTargetId}
                    placeholder={t('lore.linkEntryPlaceholder', 'Привязать запись...')}
                    title={t('lore.selectEntryToLink', 'Выбрать запись для связи')}
                    options={[
                      { value: '', label: t('lore.linkEntryPlaceholder', 'Привязать запись...') },
                      ...availableLinkTargets.map((cand) => {
                        const cm = getLoreCategoryMeta(cand.category);
                        return {
                          value: cand.id,
                          label: `${cand.name} (${t(`loreCat.${cm.id}.shortLabel`, cm.shortLabel)})`
                        };
                      })
                    ]}
                    className="w-full"
                    triggerClassName="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={28}
                      placeholder="Роль (Хозяин, Квест...)"
                      value={quickLinkLabel}
                      onChange={(e) => setQuickLinkLabel(e.target.value)}
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="button"
                      disabled={!quickLinkTargetId}
                      onClick={async () => {
                        await handleCreateQuickLink(
                          selectedEntry.id,
                          quickLinkTargetId,
                          quickLinkLabel
                        );
                        setQuickLinkTargetId('');
                        setQuickLinkLabel('');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 disabled:bg-slate-800 disabled:border-slate-700 disabled:text-slate-500 text-amber-300 font-bold text-xs flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Связать
                    </button>
                  </div>
                </div>
              )}
            </div>

            {selectedEntry.dmSecret && canModifyEntry && (
              <div className="p-2.5 rounded-xl bg-purple-950/45 border border-purple-500/35 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1">
                  <EyeOff className="w-3 h-3" /> Тайна Мастера
                </span>
                <p className="text-[11px] text-purple-100/90 whitespace-pre-line">
                  {selectedEntry.dmSecret}
                </p>
              </div>
            )}

            <div className="pt-2 border-t border-slate-800/70 text-[11px] text-slate-400">
              Летописец: {selectedEntry.authorName || 'Мастер'}
            </div>
          </div>
        </div>
      );
    })() : null;

  return (
    <div className="space-y-6">
      <section className="ud-compendium-header pt-2 pb-1 space-y-4">
        <div className="flex flex-col items-center text-center gap-1.5">
          <h2 className="ud-compendium-title text-xl sm:text-3xl font-bold text-amber-300 flex items-center justify-center gap-3 w-full">
            <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 shrink-0" />
            <span>{activeWorld.name}</span>
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-300/85 max-w-2xl px-2 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
            {t('lore.worldSubtitleActive', 'Хронология мира: история встреченных NPC, локаций и важных событий вашего приключения.')}
          </p>
        </div>

        <div className="ud-compendium-tabs flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 pt-3">
          {/* Primary section tabs */}
          <nav
            className="flex flex-wrap items-center justify-center gap-2"
            aria-label={t('lore.chronicleSections', 'Разделы хроники')}
          >
            <button
              type="button"
              data-active={viewMode === 'list' ? 'true' : 'false'}
              onClick={() => {
                setAtlasFullscreen?.(false);
                setFullscreenInspectorOpen(false);
                setViewMode('list');
              }}
              className="ud-compendium-tab cursor-pointer whitespace-nowrap"
            >
              <span className="ud-compendium-tab-inner px-4 sm:px-5 py-1.5 text-xs font-bold flex items-center gap-1.5">
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                <span>{t('lore.tabAllEntries', 'Все записи')}</span>
              </span>
            </button>
            <button
              type="button"
              data-active={viewMode === 'map' ? 'true' : 'false'}
              onClick={() => {
                setAtlasFullscreen?.(false);
                setFullscreenInspectorOpen(false);
                setTileDetailOpen(false);
                setViewMode('map');
              }}
              className="ud-compendium-tab cursor-pointer whitespace-nowrap"
            >
              <span className="ud-compendium-tab-inner px-4 sm:px-5 py-1.5 text-xs font-bold flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>{t('lore.tabMap', 'Карта')}</span>
              </span>
            </button>
            <button
              type="button"
              data-active={viewMode === 'atlas' ? 'true' : 'false'}
              onClick={() => {
                setTileDetailOpen(false);
                setFullscreenInspectorOpen(false);
                setAtlasFullscreen?.(false);
                setViewMode('atlas');
              }}
              className="ud-compendium-tab cursor-pointer whitespace-nowrap"
            >
              <span className="ud-compendium-tab-inner px-4 sm:px-5 py-1.5 text-xs font-bold flex items-center gap-1.5">
                <Network className="w-3.5 h-3.5 shrink-0" />
                <span>{t('lore.tabAtlas', 'Атлас')}</span>
              </span>
            </button>
            <button
              type="button"
              data-active={viewMode === 'codex' ? 'true' : 'false'}
              onClick={() => {
                setTileDetailOpen(false);
                setFullscreenInspectorOpen(false);
                setAtlasFullscreen?.(false);
                setViewMode('codex');
              }}
              className="ud-compendium-tab cursor-pointer whitespace-nowrap"
            >
              <span className="ud-compendium-tab-inner px-4 sm:px-5 py-1.5 text-xs font-bold flex items-center gap-1.5">
                <Scroll className="w-3.5 h-3.5 shrink-0" />
                <span>{t('lore.tabCodex', 'Летопись')}</span>
              </span>
            </button>
          </nav>

          <span
            aria-hidden="true"
            className="hidden sm:inline-block h-4 w-px bg-gradient-to-b from-transparent via-amber-400/45 to-transparent mx-1"
          />

          {/* World action tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {isDM && (
              <button
                type="button"
                data-variant="purple"
                onClick={() => setPartyRosterOpen(true)}
                className="ud-compendium-tab cursor-pointer whitespace-nowrap"
                title={t('lore.playerSheetsTooltip', 'Просмотр листов персонажей игроков (только чтение)')}
              >
                <span className="ud-compendium-tab-inner px-4 py-1.5 text-xs font-bold flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('lore.playerSheets', 'Листы игроков')}</span>
                </span>
              </button>
            )}
            {isDM && (
              <button
                type="button"
                data-variant="gold"
                onClick={openCreateModal}
                className="ud-compendium-tab cursor-pointer whitespace-nowrap"
              >
                <span className="ud-compendium-tab-inner px-4 py-1.5 text-xs font-bold flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('lore.addEntry', 'Добавить запись')}</span>
                </span>
              </button>
            )}
            <button
              type="button"
              data-variant={inviteCopied ? 'emerald' : 'default'}
              onClick={() => handleCopyWorldInvite(activeWorld.code || activeWorld.id)}
              className="ud-compendium-tab cursor-pointer whitespace-nowrap"
              title={t('lore.inviteTooltip', 'Скопировать код мира для приглашения игроков')}
            >
              <span className="ud-compendium-tab-inner px-4 py-1.5 text-xs font-bold flex items-center gap-1.5">
                {inviteCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('lore.copied', 'Скопировано!')}</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('lore.invite', 'Пригласить')}</span>
                  </>
                )}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFullscreenInspectorOpen(false);
                setAtlasFullscreen?.(false);
                setActiveWorldId('');
              }}
              className="ud-compendium-tab cursor-pointer whitespace-nowrap"
            >
              <span className="ud-compendium-tab-inner px-4 py-1.5 text-xs font-bold flex items-center gap-1.5">
                <span>{t('lore.changeWorld', 'Сменить мир')}</span>
              </span>
            </button>
          </div>
        </div>
      </section>

      {viewMode === 'map' ? (
        <LoreWorldMap
          key={activeWorld.id}
          worldMapImage={activeWorld.worldMapImage || ''}
          worldMapPins={activeWorld.worldMapPins || []}
          loreEntries={visibleLoreEntries}
          canEdit={canEditWorldMap}
          isDM={isDM}
          actorUid={actorUid}
          onUpdateWorldMap={handleUpdateWorldMap}
          onOpenEntryInTiles={(entryId) => {
            handleJumpToEntry(entryId);
            setAtlasFullscreen?.(false);
            setViewMode('list');
            setTileDetailOpen(true);
          }}
          showToast={showToast}
        />
      ) : viewMode === 'list' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: t('lore.all', 'Все') },
                ...LORE_CATEGORIES.map((c) => ({
                  id: c.id,
                  label: t(`loreCat.${c.id}.pluralLabel`, c.pluralLabel)
                })),
                { id: 'main', label: t('lore.mainEntries', 'Главные записи') }
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold border transition-all ${
                    categoryFilter === cat.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 sm:flex-none sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={t('lore.searchPlaceholder', 'Поиск по хронике...')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900/85 border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-12 text-center space-y-2">
              <Scroll className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-400">{t('lore.emptyTitle', 'В летописи пока нет подходящих записей')}</p>
              <p className="text-xs text-slate-500">
                {t('lore.emptyHint', 'Нажмите «Добавить запись», чтобы сохранить первого NPC, город или важное событие кампании.')}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filteredEntries.map((item) => {
              const catMeta = getLoreCategoryMeta(item.category);
              const isSelected = selectedEntry?.id === item.id && tileDetailOpen;
              const typeLabel = t(`loreCat.${catMeta.id}.shortLabel`, catMeta.shortLabel);
              const CardFallbackIcon = getAtlasEntryIconComponent(item.atlasIcon, item.category);

              const isHidden = Boolean(item.hiddenForPlayers);

              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSelectedEntryId(item.id);
                    setQuickLinkTargetId('');
                    setQuickLinkLabel('');
                    setTileDetailOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedEntryId(item.id);
                      setQuickLinkTargetId('');
                      setQuickLinkLabel('');
                      setTileDetailOpen(true);
                    }
                  }}
                  className={`group relative aspect-square w-full rounded-2xl overflow-hidden border text-left transition-all shadow-lg flex flex-col justify-end cursor-pointer ${
                    isSelected
                      ? 'border-amber-400 ring-2 ring-amber-400/40'
                      : isHidden && isDM
                      ? 'border-dashed border-amber-500/60 bg-slate-900 opacity-65 hover:opacity-90'
                      : 'border-amber-200/30 hover:border-amber-400/75 bg-slate-900'
                  }`}
                >
                  {item.image ? (
                    <div className="absolute inset-0 transition-transform duration-300 group-hover:scale-105">
                      <img
                        src={item.image}
                        alt={item.name}
                        style={getLoreImageStyle(item)}
                        className={`w-full h-full ${getLoreImageFitClass(item)} ${
                          isHidden && isDM ? 'grayscale-[35%]' : ''
                        }`}
                      />
                    </div>
                  ) : (
                    <div
                      className={`absolute inset-0 flex items-center justify-center ${catMeta.cardGradClass}`}
                    >
                      <CardFallbackIcon
                        className={`w-14 h-14 transition-transform duration-300 group-hover:scale-110 ${catMeta.cardIconClass}`}
                      />
                    </div>
                  )}

                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/45 to-slate-950/10"
                  />

                  {isDM && isHidden && (
                    <span className="absolute top-2.5 left-2.5 z-20 px-2 py-0.5 rounded-lg bg-slate-950/85 border border-amber-400/55 text-amber-300 text-[10px] font-bold flex items-center gap-1 shadow">
                      <EyeOff className="w-3 h-3" /> Скрыто
                    </span>
                  )}

                  {isDM && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleHiddenEntry(item);
                      }}
                      title={
                        isHidden ? 'Показать запись игрокам' : 'Скрыть запись от игроков'
                      }
                      aria-label={
                        isHidden ? 'Показать запись игрокам' : 'Скрыть запись от игроков'
                      }
                      className={`absolute top-2.5 right-2.5 z-20 p-1.5 rounded-lg border backdrop-blur-md transition-all shadow ${
                        isHidden
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200 hover:bg-amber-500/35 opacity-100'
                          : 'bg-slate-950/75 border-slate-700/80 text-slate-200 hover:border-amber-400/70 hover:text-amber-300 opacity-0 group-hover:opacity-100 focus:opacity-100'
                      }`}
                    >
                      {isHidden ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}

                  <div className="relative z-10 w-full p-3 space-y-0.5">
                    <div className="flex items-start justify-between gap-1.5">
                      <h3 className="font-bold text-sm sm:text-base text-slate-100 group-hover:text-amber-300 leading-snug line-clamp-2 drop-shadow">
                        {item.name}
                      </h3>
                      {item.isMain && (
                        <Star
                          className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0 mt-0.5 drop-shadow"
                          title="Главная запись"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-medium drop-shadow">
                      <span className={catMeta.activeTextClass}>
                        {typeLabel}
                      </span>
                      {catMeta.showStatus && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            item.status === 'alive'
                              ? 'bg-emerald-400'
                              : item.status === 'dead'
                              ? 'bg-rose-500'
                              : 'bg-slate-400'
                          }`}
                          title={
                            item.status === 'alive'
                              ? 'Жив'
                              : item.status === 'dead'
                              ? 'Мёртв'
                              : 'Неизвестно'
                          }
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {tileDetailOpen &&
            selectedEntry &&
            typeof document !== 'undefined' &&
            createPortal(
              (() => {
                const isNpc = selectedEntry.category === 'npc';
                const catMeta = getLoreCategoryMeta(selectedEntry.category);
                const canModifyEntry = Boolean(isDM);
                const availableLinkTargets = loreEntries.filter(
                  (item) => item.id !== selectedEntry.id && !connectedIdsSet.has(item.id)
                );

                return (
                  <div
                    onClick={() => setTileDetailOpen(false)}
                    className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="ud-ornate relative bg-slate-900/95 backdrop-blur-xl border border-amber-500/35 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl my-auto"
                    >
                      <button
                        type="button"
                        onClick={() => setTileDetailOpen(false)}
                        className="absolute top-3 right-3 z-20 p-2 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-white transition-colors"
                        title="Закрыть запись"
                      >
                        <X className="w-4 h-4" />
                      </button>

                      {selectedEntry.image && (
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              src: selectedEntry.image,
                              title: selectedEntry.name
                            })
                          }
                          className="relative group w-full max-h-80 bg-slate-950/60 border-b border-slate-800/70 overflow-hidden flex items-center justify-center cursor-zoom-in"
                          title="Открыть картинку на весь экран"
                        >
                          <div className="w-full h-64 sm:h-72 overflow-hidden transition-transform duration-200 group-hover:scale-[1.02]">
                            <img
                              src={selectedEntry.image}
                              alt={selectedEntry.name}
                              style={getLoreImageStyle(selectedEntry)}
                              className={`w-full h-full ${getLoreImageFitClass(selectedEntry)}`}
                            />
                          </div>
                          <span className="absolute bottom-3 right-3 px-2 py-1 rounded-lg bg-slate-950/75 border border-amber-500/40 text-amber-300 text-[11px] font-semibold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Maximize2 className="w-3.5 h-3.5" /> Открыть
                          </span>
                        </button>
                      )}

                      <div className="p-5 sm:p-6 space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4 pr-8">
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider ${catMeta.badgeClass}`}
                              >
                                {catMeta.label}
                              </span>

                              {selectedEntry.isMain && (
                                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-semibold flex items-center gap-1">
                                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> Главная
                                </span>
                              )}

                              {isDM && selectedEntry.hiddenForPlayers && (
                                <span className="px-2 py-0.5 rounded-md bg-amber-950/75 border border-amber-500/45 text-amber-300 text-xs font-semibold flex items-center gap-1">
                                  <EyeOff className="w-3 h-3" /> Скрыто от игроков
                                </span>
                              )}

                              {isNpc && (
                                <span
                                  className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                                    selectedEntry.status === 'alive'
                                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
                                      : selectedEntry.status === 'dead'
                                      ? 'bg-rose-950 text-rose-400 border border-rose-500/30'
                                      : 'bg-slate-800 text-slate-400'
                                  }`}
                                >
                                  {selectedEntry.status === 'alive'
                                    ? `● ${t('lore.statusAlive', 'Жив')}`
                                    : selectedEntry.status === 'dead'
                                    ? `✝ ${t('lore.statusDead', 'Мертв')}`
                                    : `? ${t('lore.statusUnknown', 'Неизвестно')}`}
                                </span>
                              )}

                              {selectedEntry.eraDate && (
                                <span className="px-2.5 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-xs font-mono text-amber-300">
                                  {selectedEntry.eraDate}
                                </span>
                              )}
                            </div>

                            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-100">
                              {selectedEntry.name}
                            </h3>

                            {(selectedEntry.origin || selectedEntry.faction) && (
                              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-amber-400/90">
                                {selectedEntry.origin && (
                                  <span className="flex items-center gap-1">
                                    <Compass className="w-3.5 h-3.5" /> {t('lore.originPrefix', 'Откуда:')} {selectedEntry.origin}
                                  </span>
                                )}
                                {selectedEntry.faction && (
                                  <span className="flex items-center gap-1">
                                    <Shield className="w-3.5 h-3.5" /> {t('lore.factionPrefix', 'Фракция:')} {selectedEntry.faction}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {canModifyEntry && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleToggleMainEntry(selectedEntry)}
                                className={`p-2 rounded-xl border text-xs transition-colors ${
                                  selectedEntry.isMain
                                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                    : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-400 hover:text-amber-300'
                                }`}
                                title={
                                  selectedEntry.isMain
                                    ? t('lore.unmarkMainTip', 'Убрать из главных записей')
                                    : t('lore.markMainTip', 'Отметить как главную запись')
                                }
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    selectedEntry.isMain ? 'fill-amber-400 text-amber-400' : ''
                                  }`}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleHiddenEntry(selectedEntry)}
                                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                                  selectedEntry.hiddenForPlayers
                                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                    : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300 hover:text-amber-300'
                                }`}
                                title={
                                  selectedEntry.hiddenForPlayers
                                    ? t('lore.showEntryTip', 'Показать запись игрокам')
                                    : t('lore.hideEntryTip', 'Скрыть запись от игроков')
                                }
                              >
                                {selectedEntry.hiddenForPlayers ? (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5" /> {t('lore.showEntryTip', 'Показать запись игрокам')}
                                  </>
                                ) : (
                                  <>
                                    <Eye className="w-3.5 h-3.5" /> {t('lore.hideEntryTip', 'Скрыть запись от игроков')}
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(selectedEntry)}
                                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold flex items-center gap-1.5"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> {t('common.edit', 'Изменить')}
                              </button>
                              {canDeleteLoreEntry(selectedEntry) && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteEntry(selectedEntry.id)}
                                  className="p-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-500/30"
                                  title={t('lore.deleteEntryTip', 'Удалить запись')}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                            {t('lore.historySection', 'История, характер и хроника')}
                          </h4>
                          <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                            {selectedEntry.description ? (
                              <DiceFormulaText
                                text={selectedEntry.description}
                                onRoll={onRoll}
                                rollLabel={selectedEntry.name}
                              />
                            ) : (
                              t('lore.noDescYet', 'Подробное описание пока не добавлено.')
                            )}
                          </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-950/55 border border-slate-800/70 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                              <Link2 className="w-3.5 h-3.5" /> {t('lore.linksSection', 'Связи в хронике')} ({selectedConnections.length})
                            </h4>
                            {loreEntries.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTileDetailOpen(false);
                                  setViewMode('atlas');
                                }}
                                className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 flex items-center gap-1"
                              >
                                <Network className="w-3 h-3" /> {t('lore.openOnAtlas', 'Открыть на атласе')}
                              </button>
                            )}
                          </div>

                          {selectedConnections.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {selectedConnections.map(({ target, label }) => {
                                const targetMeta = getLoreCategoryMeta(target.category);
                                const TargetFallbackIcon = getAtlasEntryIconComponent(
                                  target.atlasIcon,
                                  target.category
                                );
                                return (
                                  <div
                                    key={target.id}
                                    className="p-2 rounded-xl bg-slate-900/65 border border-slate-800/70 hover:border-amber-500/50 transition-all group"
                                  >
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleJumpToEntry(target.id)}
                                        className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                                      >
                                        <div className="w-9 h-9 rounded-full bg-slate-950 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                                          {target.image ? (
                                            <img
                                              src={target.image}
                                              alt={target.name}
                                              style={getLoreImageStyle(target)}
                                              className={`w-full h-full ${getLoreImageFitClass(target)}`}
                                            />
                                          ) : (
                                            <TargetFallbackIcon className={`w-4 h-4 ${targetMeta.textClass}`} />
                                          )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <div className="text-xs font-bold text-slate-100 group-hover:text-amber-300 truncate flex items-center gap-1">
                                            <span className="truncate">{target.name}</span>
                                            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                                          </div>
                                          <div className="text-[10px] text-slate-400 truncate">
                                            <span className={targetMeta.textClass}>
                                              {t(`loreCat.${targetMeta.id}.shortLabel`, targetMeta.shortLabel)}
                                            </span>
                                            {label && <span className="text-amber-300/90"> · {label}</span>}
                                          </div>
                                        </div>
                                      </button>

                                      {canModifyEntry && (
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveLinkBetween(selectedEntry.id, target.id)}
                                          className="p-1 text-slate-500 hover:text-rose-400 shrink-0"
                                          title={t('lore.removeLink', 'Убрать связь')}
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">
                              {t('lore.noLinkedEntries', 'Пока нет привязанных NPC, локаций или событий.')}
                            </p>
                          )}

                          {canModifyEntry && availableLinkTargets.length > 0 && (
                            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                              <FantasySelect
                                value={quickLinkTargetId}
                                onChange={setQuickLinkTargetId}
                                placeholder={t('lore.linkEntryPlaceholder', 'Привязать запись...')}
                                title={t('lore.selectEntryToLink', 'Выбрать запись для связи')}
                                options={[
                                  { value: '', label: t('lore.linkEntryPlaceholder', 'Привязать запись...') },
                                  ...availableLinkTargets.map((cand) => {
                                    const cm = getLoreCategoryMeta(cand.category);
                                    return {
                                      value: cand.id,
                                      label: `${cand.name} (${t(`loreCat.${cm.id}.shortLabel`, cm.shortLabel)})`
                                    };
                                  })
                                ]}
                                className="flex-1 min-w-[160px]"
                                triggerClassName="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                              />
                              <input
                                type="text"
                                maxLength={28}
                                placeholder="Роль (напр. Хозяин, Квест)"
                                value={quickLinkLabel}
                                onChange={(e) => setQuickLinkLabel(e.target.value)}
                                className="w-40 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                              />
                              <button
                                type="button"
                                disabled={!quickLinkTargetId}
                                onClick={async () => {
                                  await handleCreateQuickLink(
                                    selectedEntry.id,
                                    quickLinkTargetId,
                                    quickLinkLabel
                                  );
                                  setQuickLinkTargetId('');
                                  setQuickLinkLabel('');
                                }}
                                className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400 disabled:bg-slate-800 disabled:border-slate-700 disabled:text-slate-500 text-amber-300 font-bold text-xs flex items-center gap-1 transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" /> Связать
                              </button>
                            </div>
                          )}
                        </div>

                        {selectedEntry.dmSecret && canModifyEntry && (
                          <div className="p-4 rounded-2xl bg-purple-950/40 border border-purple-500/35 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-300">
                              <EyeOff className="w-4 h-4" /> Тайна Мастера (скрыто от игроков)
                            </div>
                            <p className="text-xs sm:text-sm text-purple-100/90 leading-relaxed whitespace-pre-line">
                              {selectedEntry.dmSecret}
                            </p>
                          </div>
                        )}

                        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
                          <span>Летописец: {selectedEntry.authorName || 'Мастер'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })(),
              document.body
            )}
            </>
          )}
        </>
      ) : viewMode === 'codex' ? (
        <LoreHomebrewCodex
          user={user}
          actorUid={actorUid}
          profile={profile}
          activeWorld={activeWorld}
          isDM={isDM}
          onRoll={onRoll}
          showToast={showToast}
        />
      ) : (
        <LoreAtlasCanvas
          entries={filteredEntries}
          allEntries={visibleLoreEntries}
          selectedEntryId={selectedEntry?.id || ''}
          onSelectEntry={(id) => {
            setSelectedEntryId(id);
            setQuickLinkTargetId('');
            setQuickLinkLabel('');
            setInspectorIconPickerOpen(false);
            setFullscreenInspectorOpen(true);
          }}
          onClearSelection={() => {
            setSelectedEntryId('');
            setFullscreenInspectorOpen(false);
            setInspectorIconPickerOpen(false);
          }}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categoryFilter={categoryFilter}
          onCategoryFilterChange={setCategoryFilter}
          canEdit={canEditAtlas}
          isDM={isDM}
          isEditMode={isAtlasEditActive}
          onToggleEditMode={() => {
            setAtlasEditMode((prev) => !prev);
            setInspectorIconPickerOpen(false);
          }}
          onCreateQuickLink={(srcId, tgtId) => handleCreateQuickLink(srcId, tgtId)}
          onUpdateEntryShape={handleUpdateEntryShape}
          onUpdateEntryIcon={handleUpdateEntryIcon}
          atlasBgImage={activeWorld.atlasBgImage || ''}
          atlasBgSize={activeWorld.atlasBgSize ?? 100}
          atlasBgBlur={activeWorld.atlasBgBlur ?? 0}
          onUpdateAtlasBg={handleUpdateAtlasBg}
          atlasEdgeStyle={activeWorld.atlasEdgeStyle || 'solid'}
          atlasEdgeColor={activeWorld.atlasEdgeColor || 'amber'}
          atlasFloating={activeWorld.atlasFloating !== false}
          onUpdateAtlasStyle={handleUpdateAtlasBg}
          onUpdateLinkStyle={handleUpdateLinkStyle}
          showToast={showToast}
          fullscreenInspector={atlasInspectorNode}
        />
      )}

      {isModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          onMouseDown={() => setIsModalOpen(false)}
          className="fixed inset-0 z-[9998] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
        >
          <form
            onSubmit={handleSaveEntry}
            onMouseDown={(e) => e.stopPropagation()}
            className="ud-ornate ud-modal-polish bg-slate-900 border border-amber-500/40 rounded-2xl max-w-lg w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="shrink-0 relative flex items-center justify-center px-4 sm:px-6 pt-4 pb-3 border-b border-amber-500/20">
              <h3 className="ud-modal-title w-full text-sm sm:text-base font-bold uppercase text-amber-300 px-8">
                {editingEntry
                  ? t('lore.editEntryTitle', 'Редактировать запись')
                  : t('lore.newEntryTitle', 'Новая запись в Хронику')}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="ud-modal-close absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 p-1.5"
                aria-label={t('common.close', 'Закрыть')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="ud-homm-scroll flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">

            {/* Photo upload & interactive framing */}
            <div className="space-y-3.5">
              <div className="flex items-start gap-4">
                <div
                  ref={imagePreviewRef}
                  onPointerDown={handleLorePreviewPointerDown}
                  onPointerMove={handleLorePreviewPointerMove}
                  onPointerUp={handleLorePreviewPointerUp}
                  onPointerCancel={handleLorePreviewPointerUp}
                  title={
                    formState.image
                      ? 'Перетащите фото для сдвига, колесо мыши — масштаб'
                      : undefined
                  }
                  className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-black/50 border border-amber-500/40 overflow-hidden flex items-center justify-center shrink-0 touch-none select-none ${
                    formState.image
                      ? isDraggingLoreImage
                        ? 'cursor-grabbing border-amber-400/80 ring-1 ring-amber-400/40'
                        : 'cursor-grab hover:border-amber-400/70'
                      : ''
                  }`}
                >
                  {formState.image ? (
                    <img
                      src={formState.image}
                      alt=""
                      draggable={false}
                      style={getLoreImageStyle(formState)}
                      className={`w-full h-full ${getLoreImageFitClass(formState)} pointer-events-none select-none`}
                    />
                  ) : (
                    <ImageIcon className="w-7 h-7 text-slate-500" />
                  )}
                </div>

                <div className="flex-1 space-y-2.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3 py-1.5 rounded-lg bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/35 text-xs font-semibold text-amber-200 flex items-center gap-1.5 cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" /> {t('lore.uploadPhoto', 'Загрузить фото')}
                      <input type="file" accept="image/*" onChange={handleLoreImageUpload} className="hidden" />
                    </label>
                    {formState.image && (
                      <button
                        type="button"
                        onClick={() =>
                          setFormState((prev) => ({
                            ...prev,
                            image: '',
                            imageScale: 1,
                            imageX: 0,
                            imageY: 0,
                            imageFit: 'cover'
                          }))
                        }
                        className="text-xs text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
                      >
                        {t('common.delete', 'Удалить')}
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder={t('lore.urlPlaceholder', 'Или вставьте URL изображения...')}
                    value={formState.image?.startsWith('data:') ? '' : formState.image}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, image: e.target.value }))
                    }
                    className="w-full px-1 py-1 bg-transparent border-0 border-b border-amber-500/25 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
                  />
                  {formState.image && (
                    <p className="text-[10px] text-slate-400/85 leading-snug">
                      {t('lore.dragPreviewTip', 'Тяните превью для сдвига · колесо мыши меняет масштаб')}
                    </p>
                  )}
                </div>
              </div>

              {formState.image && (
                <div className="rounded-xl bg-slate-950/65 border border-amber-500/20 p-3 space-y-2.5 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 bg-slate-900/90 border border-slate-800 rounded-lg p-0.5">
                      <button
                        type="button"
                        onClick={() => setFormState((prev) => ({ ...prev, imageFit: 'contain' }))}
                        className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                          formState.imageFit === 'contain'
                            ? 'bg-amber-500/22 text-amber-200 border border-amber-400/50'
                            : 'text-slate-400 hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        {t('lore.fitContain', 'Вписать')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormState((prev) => ({ ...prev, imageFit: 'cover' }))}
                        className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                          (formState.imageFit || 'cover') === 'cover'
                            ? 'bg-amber-500/22 text-amber-200 border border-amber-400/50'
                            : 'text-slate-400 hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        {t('lore.fitCover', 'Заполнить')}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setFormState((prev) => ({
                          ...prev,
                          imageScale: 1,
                          imageX: 0,
                          imageY: 0,
                          imageFit: 'cover'
                        }))
                      }
                      className="px-2 py-1 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-slate-800/70 flex items-center gap-1 transition-colors cursor-pointer"
                      title={t('common.reset', 'Сброс')}
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{t('common.reset', 'Сброс')}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="w-24 text-slate-400 shrink-0">{t('lore.zoomLabel', 'Приближение')}</span>
                    <input
                      type="range"
                      min={0.5}
                      max={4}
                      step={0.05}
                      value={Number.isFinite(Number(formState.imageScale)) ? Number(formState.imageScale) : 1}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          imageScale: parseFloat(e.target.value)
                        }))
                      }
                      className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                    />
                    <span className="w-11 text-right font-mono text-amber-300">
                      {(Number.isFinite(Number(formState.imageScale)) ? Number(formState.imageScale) : 1).toFixed(2)}×
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="w-24 text-slate-400 shrink-0">{t('lore.offsetX', 'Сдвиг X')}</span>
                    <input
                      type="range"
                      min={-80}
                      max={80}
                      step={1}
                      value={Number.isFinite(Number(formState.imageX)) ? Number(formState.imageX) : 0}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          imageX: parseInt(e.target.value, 10)
                        }))
                      }
                      className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                    />
                    <span className="w-11 text-right font-mono text-slate-300">
                      {Number.isFinite(Number(formState.imageX)) ? Number(formState.imageX) : 0}%
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="w-24 text-slate-400 shrink-0">{t('lore.offsetY', 'Сдвиг Y')}</span>
                    <input
                      type="range"
                      min={-80}
                      max={80}
                      step={1}
                      value={Number.isFinite(Number(formState.imageY)) ? Number(formState.imageY) : 0}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          imageY: parseInt(e.target.value, 10)
                        }))
                      }
                      className="flex-1 h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                    />
                    <span className="w-11 text-right font-mono text-slate-300">
                      {Number.isFinite(Number(formState.imageY)) ? Number(formState.imageY) : 0}%
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />

            {/* Core fields */}
            {(() => {
              const activeCatMeta = getLoreCategoryMeta(formState.category);
              const showRightField = activeCatMeta.showStatus || activeCatMeta.showEraDate;
              return (
                <div className="space-y-4">
                  <div className={`grid gap-4 ${showRightField ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                    <div>
                      <label className="text-[11px] uppercase tracking-wider font-semibold text-amber-300/80 block mb-1.5">
                        {t('lore.entryType', 'Тип записи')}
                      </label>
                      <FantasySelect
                        value={formState.category}
                        onChange={(val) => {
                          const nextMeta = getLoreCategoryMeta(val);
                          setFormState((prev) => ({
                            ...prev,
                            category: val,
                            ...(nextMeta.showEraDate ? {} : { eraDate: '' })
                          }));
                        }}
                        title={t('lore.entryType', 'Тип записи')}
                        options={LORE_CATEGORIES.map((c) => ({
                          value: c.id,
                          label: t(`loreCat.${c.id}.label`, c.label)
                        }))}
                        className="w-full"
                        triggerClassName="w-full px-2.5 py-2 rounded-lg bg-black/35 border border-amber-500/25 text-xs font-semibold text-amber-100 focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    {activeCatMeta.showStatus && (
                      <div>
                        <label className="text-[11px] uppercase tracking-wider font-semibold text-amber-300/80 block mb-1.5">
                          {t('lore.statusLabel', 'Текущий статус')}
                        </label>
                        <FantasySelect
                          value={formState.status}
                          onChange={(val) => setFormState({ ...formState, status: val })}
                          title={t('lore.statusLabel', 'Текущий статус')}
                          options={[
                            { value: 'alive', label: t('lore.statusAlive', 'Жив') },
                            { value: 'dead', label: t('lore.statusDead', 'Мёртв') },
                            { value: 'unknown', label: t('lore.statusUnknown', 'Неизвестно') }
                          ]}
                          className="w-full"
                          triggerClassName="w-full px-2.5 py-2 rounded-lg bg-black/35 border border-amber-500/25 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    )}

                    {activeCatMeta.showEraDate && (
                      <div>
                        <label className="text-[11px] uppercase tracking-wider font-semibold text-amber-300/80 block mb-1.5">
                          {t(`loreCat.${activeCatMeta.id}.eraDateLabel`, activeCatMeta.eraDateLabel || 'Дата / Эпоха / Сессия')}
                        </label>
                        <input
                          type="text"
                          placeholder={t(`loreCat.${activeCatMeta.id}.eraDatePlaceholder`, activeCatMeta.eraDatePlaceholder || 'Напр. 1492 ЛД, Сессия #4')}
                          value={formState.eraDate}
                          onChange={(e) => setFormState({ ...formState, eraDate: e.target.value })}
                          className="w-full px-1 py-2 bg-transparent border-0 border-b border-amber-500/25 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-[11px] uppercase tracking-wider font-semibold text-amber-300/80 block mb-1">
                      {t(`loreCat.${activeCatMeta.id}.nameLabel`, activeCatMeta.nameLabel)}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={t(`loreCat.${activeCatMeta.id}.namePlaceholder`, activeCatMeta.namePlaceholder)}
                      value={formState.name}
                      onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                      className="w-full px-1 py-2 bg-transparent border-0 border-b border-amber-500/30 text-sm font-bold text-amber-50 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 block mb-1">
                        {t(`loreCat.${activeCatMeta.id}.originLabel`, activeCatMeta.originLabel)}
                      </label>
                      <input
                        type="text"
                        placeholder={t(`loreCat.${activeCatMeta.id}.originPlaceholder`, activeCatMeta.originPlaceholder)}
                        value={formState.origin}
                        onChange={(e) => setFormState({ ...formState, origin: e.target.value })}
                        className="w-full px-1 py-1.5 bg-transparent border-0 border-b border-amber-500/20 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 block mb-1">
                        {t(`loreCat.${activeCatMeta.id}.factionLabel`, activeCatMeta.factionLabel)}
                      </label>
                      <input
                        type="text"
                        placeholder={t(`loreCat.${activeCatMeta.id}.factionPlaceholder`, activeCatMeta.factionPlaceholder)}
                        value={formState.faction}
                        onChange={(e) => setFormState({ ...formState, faction: e.target.value })}
                        className="w-full px-1 py-1.5 bg-transparent border-0 border-b border-amber-500/20 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 block mb-1.5">
                      {t('lore.descLabel', 'История, описание и заметки')}
                    </label>
                    <textarea
                      rows={4}
                      placeholder={t(`loreCat.${activeCatMeta.id}.descPlaceholder`, activeCatMeta.descPlaceholder)}
                      value={formState.description}
                      onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                      className="w-full p-2.5 rounded-lg bg-black/25 border border-amber-500/20 text-xs text-slate-200 placeholder:text-slate-500 leading-relaxed focus:outline-none focus:border-amber-400 transition-colors"
                    />
                  </div>
                </div>
              );
            })()}

            <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />

            {/* Visibility & importance flags (unboxed) */}
            <div className="space-y-3">
              <label className="flex items-center gap-2.5 py-0.5 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={Boolean(formState.isMain)}
                  onChange={(e) => setFormState({ ...formState, isMain: e.target.checked })}
                  className="ud-check-input w-4 h-4 accent-amber-500 rounded shrink-0"
                />
                <span className="text-xs text-amber-200/95 font-semibold flex items-center gap-1.5 group-hover:text-amber-100 transition-colors">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                  {t('lore.mainCheckbox', 'Главная запись (отображается крупнее на атласе)')}
                </span>
              </label>

              <label className="flex items-center gap-2.5 py-0.5 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={Boolean(formState.hiddenForPlayers)}
                  onChange={(e) =>
                    setFormState({ ...formState, hiddenForPlayers: e.target.checked })
                  }
                  className="ud-check-input w-4 h-4 accent-amber-500 rounded shrink-0"
                />
                <span className="text-xs text-slate-200 font-semibold flex items-center gap-1.5 group-hover:text-amber-100 transition-colors">
                  <EyeOff className="w-3.5 h-3.5 text-amber-400/85 shrink-0" />
                  {t('lore.hiddenCheckbox', 'Скрыть запись от игроков (видна только Мастеру)')}
                </span>
              </label>
            </div>

            <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />

            {/* Atlas shape (unboxed) */}
            <div className="space-y-2.5">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-amber-300/90 block">
                {t('lore.atlasShapeLabel', 'Форма записи на атласе')}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ATLAS_NODE_SHAPES.map((shape) => {
                  const active = (formState.atlasShape || 'circle') === shape.id;
                  return (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => setFormState({ ...formState, atlasShape: shape.id })}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-amber-500/18 border-amber-400/70 text-amber-200'
                          : 'bg-transparent border-amber-500/15 text-slate-300 hover:border-amber-400/40'
                      }`}
                    >
                      <AtlasShapePreviewIcon
                        shapeId={shape.id}
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? 'text-amber-300' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{shape.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />

            {/* Atlas icon (unboxed) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-amber-300/90">
                  {t('lore.atlasIconLabel', 'Иконка на атласе')}
                </span>
                <button
                  type="button"
                  onClick={() => setFormState({ ...formState, atlasIcon: '' })}
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold transition-colors cursor-pointer ${
                    !formState.atlasIcon
                      ? 'bg-amber-500/18 border-amber-400/70 text-amber-200'
                      : 'bg-transparent border-amber-500/15 text-slate-400 hover:text-amber-300'
                  }`}
                >
                  {t('lore.atlasIconAuto', 'Авто (по категории)')}
                </button>
              </div>
              <div className="grid grid-cols-7 sm:grid-cols-9 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setFormState({ ...formState, atlasIcon: ATLAS_ARCHIVE_IMAGE_ICON_ID })
                  }
                  title={
                    formState.image
                      ? 'Картинка архива'
                      : 'Картинка архива (добавьте фото в запись)'
                  }
                  className={`h-8 rounded-lg border flex items-center justify-center overflow-hidden transition-all cursor-pointer ${
                    formState.atlasIcon === ATLAS_ARCHIVE_IMAGE_ICON_ID
                      ? 'bg-amber-500/18 border-amber-400/70 text-amber-300'
                      : 'bg-transparent border-amber-500/15 text-slate-300 hover:border-amber-400/45 hover:text-amber-300'
                  }`}
                >
                  {formState.image ? (
                    <img
                      src={formState.image}
                      alt="Картинка архива"
                      style={getLoreImageStyle(formState)}
                      className={`w-full h-full ${getLoreImageFitClass(formState)}`}
                    />
                  ) : (
                    <ImageIcon className="w-4 h-4" />
                  )}
                </button>
                {ATLAS_ENTRY_ICONS.map(({ id: iconId, label, Icon }) => {
                  const active = formState.atlasIcon === iconId;
                  return (
                    <button
                      key={iconId}
                      type="button"
                      onClick={() => setFormState({ ...formState, atlasIcon: iconId })}
                      title={label}
                      className={`h-8 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                        active
                          ? 'bg-amber-500/18 border-amber-400/70 text-amber-300'
                          : 'bg-transparent border-amber-500/15 text-slate-300 hover:border-amber-400/45 hover:text-amber-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            {loreEntries.length > 0 && (
              <>
                <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />
                <div className="space-y-2.5">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-amber-300/90 flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5" /> Привязать к записям хроники
                  </span>

                  {Array.isArray(formState.links) && formState.links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {formState.links.map((lnk) => {
                        const target = entryMap.get(lnk.targetId);
                        if (!target) return null;
                        return (
                          <span
                            key={lnk.targetId}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-slate-200"
                          >
                            <span className="font-semibold">{target.name}</span>
                            {lnk.label && <span className="text-amber-300">({lnk.label})</span>}
                            <button
                              type="button"
                              onClick={() =>
                                setFormState((prev) => ({
                                  ...prev,
                                  links: prev.links.filter((l) => l.targetId !== lnk.targetId)
                                }))
                              }
                              className="text-slate-400 hover:text-rose-400 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <FantasySelect
                      value={modalLinkTargetId}
                      onChange={setModalLinkTargetId}
                      placeholder="Выберите запись хроники..."
                      title="Привязать к записи хроники"
                      options={[
                        { value: '', label: 'Выберите запись хроники...' },
                        ...loreEntries
                          .filter(
                            (item) =>
                              item.id !== editingEntry?.id &&
                              !(formState.links || []).some((l) => l.targetId === item.id)
                          )
                          .map((cand) => {
                            const cm = getLoreCategoryMeta(cand.category);
                            return {
                              value: cand.id,
                              label: `${cand.name} (${t(`loreCat.${cm.id}.shortLabel`, cm.shortLabel)})`
                            };
                          })
                      ]}
                      className="flex-1 min-w-[160px]"
                      triggerClassName="w-full px-2.5 py-1.5 rounded-lg bg-black/30 border border-amber-500/25 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                    />
                    <input
                      type="text"
                      maxLength={28}
                      placeholder="Связь (Хозяин, Квест...)"
                      value={modalLinkLabel}
                      onChange={(e) => setModalLinkLabel(e.target.value)}
                      className="w-36 px-2 py-1.5 bg-transparent border-0 border-b border-amber-500/25 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      disabled={!modalLinkTargetId}
                      onClick={() => {
                        if (!modalLinkTargetId) return;
                        setFormState((prev) => ({
                          ...prev,
                          links: [
                            ...(prev.links || []),
                            { targetId: modalLinkTargetId, label: modalLinkLabel.trim() }
                          ]
                        }));
                        setModalLinkTargetId('');
                        setModalLinkLabel('');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/12 hover:bg-amber-500/22 border border-amber-500/30 disabled:opacity-35 text-amber-200 text-xs font-semibold cursor-pointer transition-colors"
                    >
                      + Добавить
                    </button>
                  </div>
                </div>
              </>
            )}

            {isDM && (
              <>
                <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />
                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-wider font-semibold text-amber-200/80 flex items-center gap-1.5">
                    <EyeOff className="w-3.5 h-3.5 text-amber-400/80" /> Тайна Мастера (игроки не увидят)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Скрытые мотивы, истинная личность, ловушки..."
                    value={formState.dmSecret}
                    onChange={(e) => setFormState({ ...formState, dmSecret: e.target.value })}
                    className="w-full p-2.5 rounded-lg bg-black/25 border border-amber-500/20 text-xs text-slate-200 placeholder:text-slate-500 leading-relaxed focus:outline-none focus:border-amber-400 transition-colors"
                  />
                </div>
              </>
            )}

            </div>

            <div className="shrink-0 flex justify-end gap-2 px-4 sm:px-6 py-3 border-t border-slate-800/80 bg-slate-950/60">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="ud-btn-obsidian px-4 py-2 rounded-xl text-xs font-semibold"
              >
                {t('common.cancel', 'Отмена')}
              </button>
              <button
                type="submit"
                className="ud-btn-gold px-5 py-2 rounded-xl font-bold text-xs"
              >
                {t('lore.saveEntry', 'Сохранить запись')}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {isDM && partyRosterOpen && typeof document !== 'undefined' && createPortal(
        <div
          onMouseDown={() => setPartyRosterOpen(false)}
          className="fixed inset-0 z-[9998] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        >
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="ud-ornate ud-modal-polish bg-slate-900 border border-amber-500/40 rounded-3xl max-w-5xl w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl my-auto"
          >
            <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-slate-950/75 border-b border-amber-500/20 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-amber-300 flex items-center gap-2">
                    {t('lore.partyTitle', 'Листы персонажей игроков')}
                    <span className="px-2 py-0.5 rounded-md bg-purple-950 border border-purple-500/40 text-purple-300 text-[10px] font-mono uppercase">
                      {t('lore.readOnlyBadge', 'Только чтение')}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    {t('lore.partySubtitle', 'Просмотр характеристик, навыков, снаряжения и заклинаний участников без риска изменить лист')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loadPartyPlayerSheets}
                  disabled={partyRosterLoading}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-300 transition-colors"
                >
                  {partyRosterLoading
                    ? t('lore.refreshing', 'Обновление...')
                    : t('lore.refresh', 'Обновить')}
                </button>
                <button
                  type="button"
                  onClick={() => setPartyRosterOpen(false)}
                  className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white"
                  aria-label={t('common.close', 'Закрыть')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {partyRosterLoading && partyCharactersList.length === 0 ? (
              <div className="p-14 text-center text-xs text-slate-400">
                {t('lore.partyLoading', 'Загрузка листов персонажей игроков...')}
              </div>
            ) : partyCharactersList.length === 0 ? (
              <div className="p-14 text-center space-y-2">
                <Users className="w-10 h-10 text-slate-700 mx-auto" />
                <p className="text-sm font-semibold text-slate-400">
                  {t('lore.partyEmptyTitle', 'В этом мире пока нет листов других игроков')}
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {t('lore.partyEmptyHint', 'Нажмите «Пригласить» и отправьте код игрокам, чтобы они присоединились к хронике — после этого их листы персонажей сразу появятся здесь.')}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    data-copied={inviteCopied ? 'true' : 'false'}
                    onClick={() => handleCopyWorldInvite(activeWorld.code || activeWorld.id)}
                    className="ud-invite-btn inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer"
                  >
                    {inviteCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>{t('lore.copied', 'Скопировано!')}</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5 shrink-0" />
                        <span>{t('lore.invite', 'Пригласить')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
                <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-800 p-3.5 space-y-2 overflow-y-auto bg-slate-950/50">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                    Персонажи ({partyCharactersList.length})
                  </div>
                  {partyCharactersList.map((c) => {
                    const selected = inspectedChar?.id === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setInspectedCharId(c.id)}
                        className={`w-full text-left p-3 rounded-xl border flex items-center gap-3 transition-all ${
                          selected
                            ? 'bg-amber-500/15 border-amber-500 text-amber-100'
                            : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 text-slate-300'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                          {c.avatar ? (
                            <img src={c.avatar} alt={c.name} className="w-full h-full object-cover" />
                          ) : (
                            <Shield className="w-5 h-5 text-amber-400/70" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm truncate">
                            {c.name || 'Безымянный'}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {c.race || 'Раса'} • {c.className || 'Класс'} (ур. {c.level || 1})
                          </div>
                          <div className="text-[10px] text-purple-300/80 truncate mt-0.5">
                            Игрок: {c.ownerName}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {inspectedChar && (
                  <div className="lg:col-span-8 p-5 space-y-5 overflow-y-auto">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-14 h-14 rounded-2xl bg-slate-950 border-2 border-amber-500/40 overflow-hidden flex items-center justify-center shrink-0">
                          {inspectedChar.avatar ? (
                            <img
                              src={inspectedChar.avatar}
                              alt={inspectedChar.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Shield className="w-7 h-7 text-amber-400/50" />
                          )}
                        </div>
                        <div>
                          <h4 className="text-xl font-extrabold text-amber-300">
                            {inspectedChar.name || 'Безымянный'}
                          </h4>
                          <p className="text-xs text-slate-400">
                            {inspectedChar.race} • {inspectedChar.className} • Уровень{' '}
                            {inspectedChar.level || 1} • Игрок: {inspectedChar.ownerName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                        {[
                          { id: 'main', label: 'Статы и Бой' },
                          { id: 'spells', label: `Заклинания (${(inspectedChar.spells || []).length})` },
                          { id: 'story', label: 'История' }
                        ].map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setInspectedSubTab(t.id)}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                              inspectedSubTab === t.id
                                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                : 'border-transparent text-slate-400 hover:text-white'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {inspectedSubTab === 'main' && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-center">
                            <span className="text-[10px] uppercase text-slate-400 block">КД</span>
                            <span className="text-lg font-extrabold font-mono text-sky-300">
                              {inspectedChar.ac ?? 10}
                            </span>
                          </div>
                          <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-center">
                            <span className="text-[10px] uppercase text-slate-400 block">Хиты</span>
                            <span className="text-lg font-extrabold font-mono text-rose-300">
                              {inspectedChar.hpCurrent ?? 0}/{inspectedChar.hpMax ?? 0}
                              {(inspectedChar.hpTemp || 0) > 0 && (
                                <span className="text-xs text-sky-400 ml-1">+{inspectedChar.hpTemp}</span>
                              )}
                            </span>
                          </div>
                          <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-center">
                            <span className="text-[10px] uppercase text-slate-400 block">Скорость</span>
                            <span className="text-lg font-extrabold font-mono text-emerald-300">
                              {inspectedChar.speed ?? 30} фт.
                            </span>
                          </div>
                          <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-center">
                            <span className="text-[10px] uppercase text-slate-400 block">Мастерство</span>
                            <span className="text-lg font-extrabold font-mono text-amber-400">
                              {formatMod(getProficiencyBonus(inspectedChar.level))}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                          {ABILITIES.map((ab) => {
                            const score = inspectedChar.stats?.[ab.key] ?? 10;
                            const mod = getModifier(score);
                            return (
                              <div
                                key={ab.key}
                                className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-center"
                              >
                                <span className="text-[10px] font-bold text-slate-400 block">
                                  {ab.short}
                                </span>
                                <span className="text-lg font-extrabold font-mono text-amber-400 block">
                                  {formatMod(mod)}
                                </span>
                                <span className="text-[11px] font-mono text-slate-500">{score}</span>
                              </div>
                            );
                          })}
                        </div>

                        {(inspectedChar.classResources || []).length > 0 && (
                          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 block">
                              {t('lore.classResources', 'Ресурсы класса')}
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {inspectedChar.classResources.map((res) => (
                                <div
                                  key={res.id}
                                  className="flex items-center justify-between text-xs bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-2"
                                >
                                  <span className="font-semibold text-slate-200 truncate">
                                    {localizeClassResourceName(res.name, t)}
                                  </span>
                                  <span className="font-mono font-bold text-amber-300 shrink-0 ml-2">
                                    {res.current ?? 0}/{res.max ?? 1}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {(inspectedChar.attacks || []).length > 0 && (
                          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 block">
                              Атаки
                            </span>
                            <div className="space-y-1.5">
                              {inspectedChar.attacks.map((atk) => (
                                <div
                                  key={atk.id}
                                  className="flex items-center justify-between text-xs bg-slate-900/5 backdrop-blur-xl border border-amber-200/35/80 rounded-lg px-3 py-2"
                                >
                                  <div>
                                    <span className="font-bold text-slate-200">{atk.name}</span>{' '}
                                    <span className="text-[11px] text-slate-500">({atk.type})</span>
                                  </div>
                                  <div className="font-mono text-xs">
                                    <span className="text-amber-300 font-bold mr-2">{atk.bonus}</span>
                                    <span className="text-rose-300 font-bold">{atk.damage}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 block">
                              Снаряжение и Монеты
                            </span>
                            <div className="text-[11px] font-mono text-amber-300">
                              ПМ: {inspectedChar.currency?.pp || 0} • ЗМ: {inspectedChar.currency?.gp || 0} •
                              СМ: {inspectedChar.currency?.sp || 0} • ММ: {inspectedChar.currency?.cp || 0}
                            </div>
                            <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                              <RichCharacterReadOnlyView
                                html={inspectedChar.equipment}
                                placeholder="Пусто"
                                onRoll={onRoll}
                                rollLabel={`${inspectedChar.name}: Снаряжение`}
                              />
                            </div>
                          </div>

                          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 block">
                              Способности и Черты
                            </span>
                            <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                              <RichCharacterReadOnlyView
                                html={inspectedChar.features}
                                placeholder="Не указаны"
                                onRoll={onRoll}
                                rollLabel={`${inspectedChar.name}: Умения`}
                              />
                            </div>
                            {inspectedChar.feats && (
                              <div className="text-xs text-purple-200/90 leading-relaxed pt-2 border-t border-slate-800 whitespace-pre-wrap break-words">
                                <RichCharacterReadOnlyView
                                  html={inspectedChar.feats}
                                  onRoll={onRoll}
                                  rollLabel={`${inspectedChar.name}: Черты`}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {inspectedSubTab === 'spells' && (
                      <div className="space-y-3">
                        {(inspectedChar.spells || []).length === 0 ? (
                          <p className="text-xs text-slate-500 py-8 text-center">
                            У персонажа нет записанных заклинаний.
                          </p>
                        ) : (
                          (inspectedChar.spells || []).map((sp) => (
                            <div
                              key={sp.id}
                              className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-1.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-sm text-purple-300">{sp.name}</span>
                                <span className="text-[11px] font-mono text-slate-400">
                                  {Number(sp.level) === 0 ? 'Заговор' : `${sp.level} круг`} • {sp.school}
                                </span>
                              </div>
                              <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                                <DiceFormulaText
                                  text={sp.description}
                                  onRoll={onRoll}
                                  rollLabel={`${inspectedChar.name}: ${sp.name}`}
                                />
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {inspectedSubTab === 'story' && (
                      <div className="space-y-3 text-xs text-slate-300">
                        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-1">
                          <span className="font-bold text-emerald-400 block">Цели и Задачи</span>
                          <div className="whitespace-pre-wrap break-words">
                            <RichCharacterReadOnlyView
                              html={inspectedChar.goals || ''}
                              placeholder="Не указаны"
                              onRoll={onRoll}
                              rollLabel={`${inspectedChar.name}: Цели и Задачи`}
                            />
                          </div>
                        </div>
                        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-1">
                          <span className="font-bold text-amber-400 block">История персонажа</span>
                          <div className="whitespace-pre-wrap break-words leading-relaxed">
                            <RichCharacterReadOnlyView
                              html={inspectedChar.backstory || ''}
                              placeholder="История пока не написана."
                              onRoll={onRoll}
                              rollLabel={`${inspectedChar.name}: История персонажа`}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {lightboxImage &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-[94vw] max-h-[92vh] flex flex-col items-center justify-center gap-3"
            >
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="absolute -top-3 -right-3 z-10 w-9 h-9 rounded-full bg-slate-900/95 hover:bg-slate-800 border border-amber-500/45 text-slate-200 hover:text-white flex items-center justify-center shadow-xl"
                title="Закрыть просмотр"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={lightboxImage.src}
                alt={lightboxImage.title || 'Изображение записи'}
                className="max-w-[92vw] max-h-[84vh] w-auto h-auto object-contain rounded-2xl border border-amber-500/40 shadow-2xl bg-slate-950/60"
              />
              {lightboxImage.title && (
                <div className="px-4 py-1.5 rounded-xl bg-slate-900/85 backdrop-blur-md border border-slate-700/80 text-xs sm:text-sm font-bold text-amber-300 shadow-lg">
                  {lightboxImage.title}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
