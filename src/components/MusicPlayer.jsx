import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ExternalLink,
  GripVertical,
  Headphones,
  Music,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Volume1,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { appId, db } from '../firebase.js';
import { useI18n } from '../i18n/useI18n.js';
import { FantasySelect } from './FantasyControls.jsx';
import { MusicAmbientBackdrop } from './MusicEqualizer.jsx';
import {
  CATEGORY_BADGE_CLASSES,
  MUSIC_CATEGORIES,
  TRACK_CATEGORY_OPTIONS,
  formatTrackTime,
  loadMusicStateFromStorage,
  loadYouTubeIframeApi,
  parseMusicUrl,
  sanitizeTrackForRoomSync,
  saveMusicStateToStorage
} from '../utils/musicHelpers.js';

export default function MusicPlayer({
  isOpen,
  onClose,
  onPlayingChange,
  onEqStateChange,
  anchorRef = null,
  roomCode = '',
  roomData = null,
  effectiveUid = '',
  showToast
}) {
  const { t } = useI18n();

  const initial = useMemo(() => loadMusicStateFromStorage(), []);
  const [tracks, setTracks] = useState(initial.tracks);
  const [currentTrackId, setCurrentTrackId] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(initial.volume);
  const [muted, setMuted] = useState(initial.muted);
  const [ducked, setDucked] = useState(false);
  const [loopMode, setLoopMode] = useState(initial.loopMode);
  const [shuffle, setShuffle] = useState(initial.shuffle);
  const [syncEnabled, setSyncEnabled] = useState(initial.syncEnabled);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [playerError, setPlayerError] = useState('');
  const [needsInteraction, setNeedsInteraction] = useState(false);

  // Add track form
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [newCategory, setNewCategory] = useState('tavern');

  // Drag reorder state
  const [dragIndex, setDragIndex] = useState(-1);
  const [dragOverIndex, setDragOverIndex] = useState(-1);

  // Popover anchor positioning
  const panelShellRef = useRef(null);
  const [popoverPos, setPopoverPos] = useState({ top: 68, right: 16, arrowRight: 24 });

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;
    const updatePos = () => {
      const btn = anchorRef?.current;
      if (!btn) {
        setPopoverPos({ top: 68, right: 16, arrowRight: 24 });
        return;
      }
      const rect = btn.getBoundingClientRect();
      const top = Math.max(12, Math.min(window.innerHeight - 160, Math.round(rect.bottom + 10)));
      const panelWidth = Math.min(392, window.innerWidth - 24);
      const idealRight = Math.round(window.innerWidth - rect.right - 20);
      const right = Math.max(12, Math.min(window.innerWidth - panelWidth - 12, idealRight));
      const btnCenterFromRight = window.innerWidth - (rect.left + rect.width / 2);
      const arrowRight = Math.max(16, Math.min(panelWidth - 24, Math.round(btnCenterFromRight - right - 6)));
      setPopoverPos({ top, right, arrowRight });
    };
    const rafId = window.requestAnimationFrame(updatePos);
    window.addEventListener('resize', updatePos, { passive: true });
    window.addEventListener('scroll', updatePos, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos);
    };
  }, [isOpen, anchorRef]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;
    const onPointerDown = (e) => {
      if (panelShellRef.current?.contains(e.target)) return;
      if (anchorRef?.current?.contains(e.target)) return;
      if (e.target instanceof Element && e.target.closest('.ud-fc-select-menu')) return;
      onClose?.();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (document.querySelector('.ud-fc-select-menu')) return;
        onClose?.();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, anchorRef]);

  const audioRef = useRef(null);
  const ytContainerRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const ytReadyRef = useRef(false);
  const ytCreatingRef = useRef(false);
  const pendingYtLoadRef = useRef(null);
  const activeSourceRef = useRef('');
  const activeTrackRef = useRef(null);
  const effectiveVolRef = useRef(volume);
  const isPlayingRef = useRef(isPlaying);
  const loopModeRef = useRef(loopMode);
  const shuffleRef = useRef(shuffle);
  const tracksRef = useRef(tracks);
  const categoryFilterRef = useRef(categoryFilter);
  const lastRemoteSeqRef = useRef(0);
  const lastRemoteTrackUrlRef = useRef('');
  const lastRemoteRoomRef = useRef('');
  const localSeqRef = useRef(0);
  const isRoomDMRef = useRef(false);
  const isPlayerInRoomRef = useRef(false);
  const isRemoteBroadcastActiveRef = useRef(false);
  const syncEnabledRef = useRef(syncEnabled);
  const roomCodeRef = useRef(roomCode);
  const pendingAutoNextRef = useRef(null);

  const isInRoom = Boolean(roomCode && roomData);
  const isRoomDM = Boolean(
    isInRoom && effectiveUid && roomData?.hostId && roomData.hostId === effectiveUid
  );
  const isPlayerInRoom = isInRoom && !isRoomDM;
  const remoteMusicState = roomData?.musicState || null;
  const isRemoteBroadcastActive = Boolean(
    remoteMusicState?.syncEnabled && remoteMusicState?.track
  );

  const effectiveVolume = muted ? 0 : ducked ? Math.round(volume * 0.25) : volume;

  useEffect(() => {
    effectiveVolRef.current = effectiveVolume;
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, effectiveVolume / 100));
      audioRef.current.muted = muted;
    }
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.setVolume(effectiveVolume);
        if (muted) ytPlayerRef.current.mute();
        else ytPlayerRef.current.unMute();
      } catch {}
    }
  }, [effectiveVolume, muted]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    onPlayingChange?.(isPlaying);
  }, [isPlaying, onPlayingChange]);

  useEffect(() => {
    loopModeRef.current = loopMode;
  }, [loopMode]);

  useEffect(() => {
    shuffleRef.current = shuffle;
  }, [shuffle]);

  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);

  useEffect(() => {
    categoryFilterRef.current = categoryFilter;
  }, [categoryFilter]);

  useEffect(() => {
    isRoomDMRef.current = isRoomDM;
  }, [isRoomDM]);

  useEffect(() => {
    isPlayerInRoomRef.current = isPlayerInRoom;
  }, [isPlayerInRoom]);

  useEffect(() => {
    isRemoteBroadcastActiveRef.current = isRemoteBroadcastActive;
  }, [isRemoteBroadcastActive]);

  useEffect(() => {
    syncEnabledRef.current = syncEnabled;
  }, [syncEnabled]);

  useEffect(() => {
    roomCodeRef.current = roomCode;
  }, [roomCode]);

  // Persist user playlist & preferences in localStorage
  useEffect(() => {
    saveMusicStateToStorage({
      tracks,
      volume,
      muted,
      loopMode,
      shuffle,
      syncEnabled
    });
  }, [tracks, volume, muted, loopMode, shuffle, syncEnabled]);

  const activeTrack = useMemo(() => {
    if (isPlayerInRoom) {
      return isRemoteBroadcastActive ? remoteMusicState.track : null;
    }
    return tracks.find((tr) => tr.id === currentTrackId) || null;
  }, [isPlayerInRoom, isRemoteBroadcastActive, remoteMusicState, tracks, currentTrackId]);

  useEffect(() => {
    activeTrackRef.current = activeTrack;
  }, [activeTrack]);

  const isAudioActive = isPlaying && !muted && effectiveVolume > 0;
  const eqCategory = activeTrack?.category || 'tavern';

  useEffect(() => {
    onEqStateChange?.({ isPlaying, isAudioActive, category: eqCategory });
  }, [isPlaying, isAudioActive, eqCategory, onEqStateChange]);

  const filteredTracks = useMemo(() => {
    if (categoryFilter === 'all') return tracks;
    return tracks.filter((tr) => tr.category === categoryFilter);
  }, [tracks, categoryFilter]);

  const publishRoomMusicState = useCallback(
    (track, playing, positionSec = 0, nextLoop = loopModeRef.current, nextSync = syncEnabledRef.current) => {
      if (!isRoomDMRef.current || !roomCodeRef.current) return;
      if (!nextSync && track) return;
      localSeqRef.current = Math.max(localSeqRef.current + 1, Date.now());
      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCodeRef.current);
      updateDoc(roomRef, {
        musicState: {
          track: nextSync ? sanitizeTrackForRoomSync(track) : null,
          isPlaying: nextSync ? Boolean(playing) : false,
          positionSec: nextSync ? Math.max(0, Math.floor(Number(positionSec) || 0)) : 0,
          updatedAt: Date.now(),
          seq: localSeqRef.current,
          loopMode: nextLoop,
          syncEnabled: Boolean(nextSync)
        }
      }).catch((err) => {
        console.warn('Не удалось синхронизировать музыку комнаты:', err?.code || err?.message);
      });
    },
    []
  );

  const clearRoomMusicState = useCallback((nextSync = syncEnabledRef.current, nextLoop = loopModeRef.current) => {
    if (!isRoomDMRef.current || !roomCodeRef.current) return;
    localSeqRef.current = Math.max(localSeqRef.current + 1, Date.now());
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'vtt_rooms', roomCodeRef.current);
    updateDoc(roomRef, {
      musicState: {
        track: null,
        isPlaying: false,
        positionSec: 0,
        updatedAt: Date.now(),
        seq: localSeqRef.current,
        loopMode: nextLoop,
        syncEnabled: Boolean(nextSync)
      }
    }).catch((err) => {
      console.warn('Не удалось остановить музыку комнаты:', err?.code || err?.message);
    });
  }, []);

  const stopDirectAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    } catch {}
  }, []);

  const stopYouTube = useCallback(() => {
    pendingYtLoadRef.current = null;
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.stopVideo();
      } catch {}
    }
  }, []);

  const forceStopAllPlayback = useCallback(() => {
    activeSourceRef.current = '';
    stopDirectAudio();
    stopYouTube();
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setNeedsInteraction(false);
    setPlayerError('');
  }, [stopDirectAudio, stopYouTube]);

  const applyPendingYtLoad = useCallback((player, req) => {
    if (!player || !req) return;
    try {
      player.setVolume(effectiveVolRef.current);
      if (effectiveVolRef.current === 0) player.mute();
      else player.unMute();

      if (req.sourceType === 'youtube-playlist' && req.ytPlaylistId) {
        if (req.autoPlay) {
          player.loadPlaylist({ listType: 'playlist', list: req.ytPlaylistId });
        } else {
          player.cuePlaylist({ listType: 'playlist', list: req.ytPlaylistId });
        }
      } else if (req.ytVideoId) {
        const startSeconds = Math.max(0, Math.floor(Number(req.startSeconds) || 0));
        if (req.autoPlay) {
          player.loadVideoById({ videoId: req.ytVideoId, startSeconds });
        } else {
          player.cueVideoById({ videoId: req.ytVideoId, startSeconds });
        }
      }
    } catch (err) {
      console.warn('YT load error:', err);
    }
  }, []);

  const ensureYouTubePlayer = useCallback(async () => {
    if (ytPlayerRef.current && ytReadyRef.current) return ytPlayerRef.current;
    if (ytCreatingRef.current) return null;
    if (!ytContainerRef.current) return null;

    ytCreatingRef.current = true;
    try {
      const YT = await loadYouTubeIframeApi();
      if (!ytContainerRef.current) {
        ytCreatingRef.current = false;
        return null;
      }
      const mountEl = document.createElement('div');
      ytContainerRef.current.innerHTML = '';
      ytContainerRef.current.appendChild(mountEl);

      const player = new YT.Player(mountEl, {
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1,
          rel: 0
        },
        events: {
          onReady: (event) => {
            ytPlayerRef.current = event.target;
            ytReadyRef.current = true;
            ytCreatingRef.current = false;
            try {
              event.target.setVolume(effectiveVolRef.current);
            } catch {}
            if (pendingYtLoadRef.current) {
              const req = pendingYtLoadRef.current;
              pendingYtLoadRef.current = null;
              if (isPlayerInRoomRef.current && !isRemoteBroadcastActiveRef.current) {
                return;
              }
              applyPendingYtLoad(event.target, req);
            }
          },
          onStateChange: (event) => {
            if (activeSourceRef.current !== 'youtube') return;
            const state = event.data;
            // YT.PlayerState: PLAYING=1, PAUSED=2, ENDED=0, BUFFERING=3
            if (state === 1) {
              if (isPlayerInRoomRef.current && !isRemoteBroadcastActiveRef.current) {
                try {
                  event.target.stopVideo();
                } catch {}
                setIsPlaying(false);
                return;
              }
              setNeedsInteraction(false);
              setPlayerError('');
              setIsPlaying(true);
              try {
                const dur = event.target.getDuration?.() || 0;
                if (dur > 0) setDuration(dur);
                const videoTitle = event.target.getVideoData?.()?.title;
                const tr = activeTrackRef.current;
                if (
                  videoTitle &&
                  tr &&
                  (!tr.title || tr.title.startsWith('YouTube')) &&
                  tracksRef.current.some((item) => item.id === tr.id)
                ) {
                  setTracks((prev) =>
                    prev.map((item) =>
                      item.id === tr.id && (!item.title || item.title.startsWith('YouTube'))
                        ? { ...item, title: videoTitle }
                        : item
                    )
                  );
                }
              } catch {}
            } else if (state === 2) {
              setIsPlaying(false);
            } else if (state === 0) {
              pendingAutoNextRef.current?.();
            }
          },
          onError: (event) => {
            if (activeSourceRef.current !== 'youtube') return;
            const code = event?.data;
            if (code === 101 || code === 150) {
              setPlayerError('embed_blocked');
            } else if (code === 100) {
              setPlayerError('not_found');
            } else {
              setPlayerError('playback');
            }
            setIsPlaying(false);
          }
        }
      });
      ytPlayerRef.current = player;
      return player;
    } catch {
      ytCreatingRef.current = false;
      setPlayerError('yt_api');
      return null;
    }
  }, [applyPendingYtLoad]);

  const startTrackPlayback = useCallback(
    (track, { startSeconds = 0, autoPlay = true, syncToRoom = true } = {}) => {
      if (!track) return;
      setPlayerError('');
      setNeedsInteraction(false);
      setCurrentTime(startSeconds);
      setDuration(0);

      if (track.sourceType === 'youtube' || track.sourceType === 'youtube-playlist') {
        activeSourceRef.current = 'youtube';
        stopDirectAudio();
        const req = {
          sourceType: track.sourceType,
          ytVideoId: track.ytVideoId,
          ytPlaylistId: track.ytPlaylistId,
          startSeconds,
          autoPlay
        };
        if (ytPlayerRef.current && ytReadyRef.current) {
          applyPendingYtLoad(ytPlayerRef.current, req);
        } else {
          pendingYtLoadRef.current = req;
          ensureYouTubePlayer();
        }
        setIsPlaying(Boolean(autoPlay));
      } else {
        activeSourceRef.current = 'audio';
        stopYouTube();
        const audio = audioRef.current;
        if (audio) {
          try {
            audio.src = track.url;
            audio.volume = Math.max(0, Math.min(1, effectiveVolRef.current / 100));
            audio.currentTime = startSeconds;
            if (autoPlay) {
              const p = audio.play();
              if (p && typeof p.then === 'function') {
                p.then(() => {
                  if (isPlayerInRoomRef.current && !isRemoteBroadcastActiveRef.current) {
                    stopDirectAudio();
                    setIsPlaying(false);
                    return;
                  }
                  setIsPlaying(true);
                  setNeedsInteraction(false);
                }).catch((err) => {
                  if (err?.name === 'NotAllowedError') {
                    setNeedsInteraction(true);
                  } else {
                    setPlayerError('playback');
                  }
                  setIsPlaying(false);
                });
              }
            } else {
              setIsPlaying(false);
            }
          } catch {
            setPlayerError('playback');
            setIsPlaying(false);
          }
        }
      }

      if (syncToRoom) {
        publishRoomMusicState(track, autoPlay, startSeconds);
      }
    },
    [applyPendingYtLoad, ensureYouTubePlayer, publishRoomMusicState, stopDirectAudio, stopYouTube]
  );

  const playTrackById = useCallback(
    (trackId) => {
      if (isPlayerInRoomRef.current) return;
      const target = tracksRef.current.find((tr) => tr.id === trackId);
      if (!target) return;
      setCurrentTrackId(target.id);
      startTrackPlayback(target, { startSeconds: 0, autoPlay: true, syncToRoom: true });
    },
    [startTrackPlayback]
  );

  const stepTrack = useCallback(
    (direction = 1, { fromAutoEnd = false } = {}) => {
      if (isPlayerInRoomRef.current) return;
      const list =
        categoryFilterRef.current === 'all'
          ? tracksRef.current
          : tracksRef.current.filter((tr) => tr.category === categoryFilterRef.current);
      const pool = list.length > 0 ? list : tracksRef.current;
      if (pool.length === 0) return;

      const curTrack = activeTrackRef.current;
      const curIdx = curTrack ? pool.findIndex((tr) => tr.id === curTrack.id) : -1;

      if (fromAutoEnd && loopModeRef.current === 'one' && curTrack) {
        startTrackPlayback(curTrack, { startSeconds: 0, autoPlay: true, syncToRoom: true });
        return;
      }

      if (fromAutoEnd && loopModeRef.current === 'off' && !shuffleRef.current && curIdx === pool.length - 1) {
        setIsPlaying(false);
        publishRoomMusicState(curTrack, false, 0);
        return;
      }

      let nextIdx = 0;
      if (shuffleRef.current && pool.length > 1) {
        nextIdx = Math.floor(Math.random() * pool.length);
        if (nextIdx === curIdx) {
          nextIdx = (nextIdx + 1) % pool.length;
        }
      } else if (curIdx === -1) {
        nextIdx = direction > 0 ? 0 : pool.length - 1;
      } else {
        nextIdx = (curIdx + direction + pool.length) % pool.length;
      }

      const nextTrack = pool[nextIdx];
      if (!nextTrack) return;
      setCurrentTrackId(nextTrack.id);
      startTrackPlayback(nextTrack, { startSeconds: 0, autoPlay: true, syncToRoom: true });
    },
    [publishRoomMusicState, startTrackPlayback]
  );

  useEffect(() => {
    pendingAutoNextRef.current = () => {
      if (isPlayerInRoomRef.current) {
        setIsPlaying(false);
        return;
      }
      stepTrack(1, { fromAutoEnd: true });
    };
  }, [stepTrack]);

  // Strictly enforce DM's musicState whenever a player is joined to a VTT room
  useEffect(() => {
    if (!isInRoom) {
      lastRemoteRoomRef.current = '';
      lastRemoteSeqRef.current = 0;
      lastRemoteTrackUrlRef.current = '';
      return;
    }
    if (lastRemoteRoomRef.current !== roomCode) {
      lastRemoteRoomRef.current = roomCode;
      lastRemoteSeqRef.current = 0;
      lastRemoteTrackUrlRef.current = '';
    }
    if (isRoomDM) return;

    // Broadcast off, track deleted, or empty room musicState -> silence immediately
    if (!isRemoteBroadcastActive) {
      const hadActivePlayback =
        activeSourceRef.current !== '' ||
        isPlayingRef.current ||
        pendingYtLoadRef.current !== null ||
        lastRemoteSeqRef.current !== 0 ||
        lastRemoteTrackUrlRef.current !== '';
      lastRemoteSeqRef.current = 0;
      lastRemoteTrackUrlRef.current = '';
      if (hadActivePlayback) {
        const rafId = window.requestAnimationFrame(() => {
          forceStopAllPlayback();
        });
        return () => window.cancelAnimationFrame(rafId);
      }
      return undefined;
    }

    const seq = Number(remoteMusicState.seq) || 0;
    const remoteUrl = remoteMusicState.track.url;
    const sameTrackUrl = lastRemoteTrackUrlRef.current === remoteUrl;
    const shouldForcePause = !remoteMusicState.isPlaying && isPlayingRef.current;

    if (seq === lastRemoteSeqRef.current && sameTrackUrl && !shouldForcePause) return undefined;
    lastRemoteSeqRef.current = seq;
    lastRemoteTrackUrlRef.current = remoteUrl;

    const rafId = window.requestAnimationFrame(() => {
      if (isPlayerInRoomRef.current && !isRemoteBroadcastActiveRef.current) {
        forceStopAllPlayback();
        return;
      }
      const elapsedSec =
        remoteMusicState.isPlaying && remoteMusicState.updatedAt
          ? Math.max(0, (Date.now() - Number(remoteMusicState.updatedAt)) / 1000)
          : 0;
      const targetSec = Math.max(0, (Number(remoteMusicState.positionSec) || 0) + elapsedSec);

      const sameTrack =
        activeTrackRef.current && activeTrackRef.current.url === remoteUrl;
      if (sameTrack && activeSourceRef.current === 'youtube' && ytPlayerRef.current && ytReadyRef.current) {
        try {
          if (Math.abs((ytPlayerRef.current.getCurrentTime?.() || 0) - targetSec) > 3) {
            ytPlayerRef.current.seekTo(targetSec, true);
          }
          if (remoteMusicState.isPlaying) {
            ytPlayerRef.current.playVideo();
            setIsPlaying(true);
          } else {
            ytPlayerRef.current.pauseVideo();
            setIsPlaying(false);
          }
        } catch {}
      } else if (sameTrack && activeSourceRef.current === 'audio' && audioRef.current) {
        try {
          if (Math.abs((audioRef.current.currentTime || 0) - targetSec) > 3) {
            audioRef.current.currentTime = targetSec;
          }
          if (remoteMusicState.isPlaying) {
            audioRef.current
              .play()
              .then(() => {
                if (isPlayerInRoomRef.current && !isRemoteBroadcastActiveRef.current) {
                  stopDirectAudio();
                  setIsPlaying(false);
                  return;
                }
                setIsPlaying(true);
                setNeedsInteraction(false);
              })
              .catch(() => {
                setNeedsInteraction(true);
                setIsPlaying(false);
              });
          } else {
            audioRef.current.pause();
            setIsPlaying(false);
          }
        } catch {}
      } else {
        startTrackPlayback(remoteMusicState.track, {
          startSeconds: targetSec,
          autoPlay: Boolean(remoteMusicState.isPlaying),
          syncToRoom: false
        });
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [
    isInRoom,
    roomCode,
    isRoomDM,
    isRemoteBroadcastActive,
    remoteMusicState,
    startTrackPlayback,
    forceStopAllPlayback,
    stopDirectAudio
  ]);

  // Poll YouTube progress while playing
  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = setInterval(() => {
      if (activeSourceRef.current === 'youtube' && ytPlayerRef.current && ytReadyRef.current) {
        try {
          const cur = ytPlayerRef.current.getCurrentTime?.();
          const dur = ytPlayerRef.current.getDuration?.();
          if (Number.isFinite(cur)) setCurrentTime(cur);
          if (Number.isFinite(dur) && dur > 0) setDuration(dur);
        } catch {}
      }
    }, 500);
    return () => clearInterval(timer);
  }, [isPlaying]);

  // Clean up on full unmount (only when user logs out)
  useEffect(
    () => () => {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy?.();
        } catch {}
        ytPlayerRef.current = null;
        ytReadyRef.current = false;
      }
    },
    []
  );

  const handleTogglePlayPause = () => {
    if (isPlayerInRoom) {
      if (!isRemoteBroadcastActive || !remoteMusicState?.track || !remoteMusicState.isPlaying) return;
      const elapsedSec = remoteMusicState.updatedAt
        ? Math.max(0, (Date.now() - Number(remoteMusicState.updatedAt)) / 1000)
        : 0;
      const targetSec = Math.max(0, (Number(remoteMusicState.positionSec) || 0) + elapsedSec);
      setNeedsInteraction(false);
      startTrackPlayback(remoteMusicState.track, {
        startSeconds: targetSec,
        autoPlay: true,
        syncToRoom: false
      });
      return;
    }

    if (!activeTrack) {
      if (filteredTracks.length > 0) {
        playTrackById(filteredTracks[0].id);
      } else if (tracks.length > 0) {
        playTrackById(tracks[0].id);
      }
      return;
    }

    setNeedsInteraction(false);

    if (activeSourceRef.current === 'youtube') {
      if (!ytPlayerRef.current || !ytReadyRef.current) {
        startTrackPlayback(activeTrack, { startSeconds: currentTime, autoPlay: true, syncToRoom: true });
        return;
      }
      try {
        if (isPlaying) {
          ytPlayerRef.current.pauseVideo();
          setIsPlaying(false);
          publishRoomMusicState(activeTrack, false, ytPlayerRef.current.getCurrentTime?.() || currentTime);
        } else {
          ytPlayerRef.current.playVideo();
          setIsPlaying(true);
          publishRoomMusicState(activeTrack, true, ytPlayerRef.current.getCurrentTime?.() || currentTime);
        }
      } catch {}
    } else if (activeSourceRef.current === 'audio' && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
        publishRoomMusicState(activeTrack, false, audioRef.current.currentTime || currentTime);
      } else {
        audioRef.current
          .play()
          .then(() => {
            setIsPlaying(true);
            publishRoomMusicState(activeTrack, true, audioRef.current?.currentTime || currentTime);
          })
          .catch(() => {
            setPlayerError('playback');
          });
      }
    } else {
      startTrackPlayback(activeTrack, { startSeconds: currentTime, autoPlay: true, syncToRoom: true });
    }
  };

  const handleSeek = (rawValue) => {
    if (isPlayerInRoom) return;
    const targetSec = Math.max(0, Number(rawValue) || 0);
    setCurrentTime(targetSec);
    if (activeSourceRef.current === 'youtube' && ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.seekTo(targetSec, true);
      } catch {}
    } else if (activeSourceRef.current === 'audio' && audioRef.current) {
      try {
        audioRef.current.currentTime = targetSec;
      } catch {}
    }
    if (activeTrack) {
      publishRoomMusicState(activeTrack, isPlaying, targetSec);
    }
  };

  const handleAddTrack = (e) => {
    e.preventDefault();
    if (isPlayerInRoom) return;
    const parsed = parseMusicUrl(urlInput);
    if (!parsed.valid) {
      showToast?.(
        parsed.reason === 'youtube_id'
          ? t('music.errBadYtUrl', 'Не удалось найти видео или плейлист в ссылке YouTube.')
          : t('music.errBadUrl', 'Вставьте корректную ссылку YouTube или прямую ссылку на аудио.')
      );
      return;
    }

    const newTrack = {
      id: `trk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: titleInput.trim() || parsed.suggestedTitle,
      url: parsed.url,
      sourceType: parsed.sourceType,
      ytVideoId: parsed.ytVideoId,
      ytPlaylistId: parsed.ytPlaylistId,
      category: newCategory
    };

    setTracks((prev) => [...prev, newTrack]);
    setUrlInput('');
    setTitleInput('');
    showToast?.(t('music.addedToast', 'Трек добавлен в очередь!'));

    if (!activeTrack) {
      setCurrentTrackId(newTrack.id);
      startTrackPlayback(newTrack, { startSeconds: 0, autoPlay: true, syncToRoom: true });
    }
  };

  const handleRemoveTrack = (id) => {
    if (isPlayerInRoom) return;
    const removed = tracksRef.current.find((tr) => tr.id === id) || null;
    setTracks((prev) => prev.filter((tr) => tr.id !== id));
    const matchesCurrent = currentTrackId === id;
    const matchesRemote = Boolean(
      isRoomDM &&
        remoteMusicState?.track &&
        (remoteMusicState.track.id === id ||
          (removed && remoteMusicState.track.url === removed.url))
    );
    if (matchesCurrent) {
      forceStopAllPlayback();
      setCurrentTrackId('');
    }
    if (isRoomDM && roomCode && (matchesCurrent || matchesRemote)) {
      clearRoomMusicState(syncEnabledRef.current, loopModeRef.current);
    }
  };

  const moveTrack = (fromIdx, toIdx) => {
    if (isPlayerInRoom) return;
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    setTracks((prev) => {
      if (fromIdx >= prev.length || toIdx >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const cycleLoopMode = () => {
    if (isPlayerInRoom) return;
    setLoopMode((prev) => {
      const next = prev === 'all' ? 'one' : prev === 'one' ? 'off' : 'all';
      if (activeTrack && isRoomDM && syncEnabled) {
        publishRoomMusicState(activeTrack, isPlaying, currentTime, next, true);
      }
      return next;
    });
  };

  const handleToggleSync = () => {
    if (!isRoomDM) return;
    const next = !syncEnabled;
    setSyncEnabled(next);
    syncEnabledRef.current = next;
    if (isRoomDM && roomCode) {
      if (next && activeTrack) {
        publishRoomMusicState(activeTrack, isPlaying, currentTime, loopMode, true);
      } else {
        clearRoomMusicState(next, loopMode);
      }
    }
  };

  const handlePlayScene = (catId) => {
    if (isPlayerInRoom) return;
    setCategoryFilter(catId);
    const matches = catId === 'all' ? tracks : tracks.filter((tr) => tr.category === catId);
    if (matches.length > 0 && (!activeTrack || (catId !== 'all' && activeTrack.category !== catId))) {
      playTrackById(matches[0].id);
    }
  };

  const VolumeIcon = muted || effectiveVolume === 0 ? VolumeX : effectiveVolume < 50 ? Volume1 : Volume2;
  const LoopIcon = loopMode === 'one' ? Repeat1 : Repeat;

  const errorMessage =
    playerError === 'embed_blocked'
      ? t('music.errEmbedBlocked', 'Владелец видео запретил встраивание. Откройте на YouTube или используйте MP3.')
      : playerError === 'not_found'
      ? t('music.errNotFound', 'Видео не найдено или удалено.')
      : playerError === 'yt_api'
      ? t('music.errYtApi', 'Не удалось загрузить плеер YouTube.')
      : playerError === 'playback'
      ? t('music.errPlayback', 'Не удалось воспроизвести трек. Проверьте ссылку.')
      : '';

  return (
    <>
      {/* Hidden native audio element — always mounted so music keeps playing across tabs */}
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={(e) => {
          if (activeSourceRef.current === 'audio') {
            setCurrentTime(e.currentTarget.currentTime || 0);
          }
        }}
        onLoadedMetadata={(e) => {
          if (activeSourceRef.current === 'audio' && Number.isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onEnded={() => {
          if (activeSourceRef.current === 'audio') {
            pendingAutoNextRef.current?.();
          }
        }}
        onError={() => {
          if (activeSourceRef.current === 'audio' && activeTrackRef.current) {
            setPlayerError('playback');
            setIsPlaying(false);
          }
        }}
      />

      {/* Always-mounted hidden container for YouTube IFrame API (1px invisible so browsers keep audio active) */}
      <div
        className="fixed -left-[9999px] top-0 w-px h-px overflow-hidden opacity-0 pointer-events-none"
        aria-hidden="true"
      >
        <div ref={ytContainerRef} className="w-full h-full" />
      </div>

      {/* Floating Music Player Popover anchored to the top-right header Music button.
          The outer fixed wrapper prevents `.ud-ornate { position: relative }` from placing the panel in normal flow. */}
      {isOpen && (
        <div
          ref={panelShellRef}
          style={{
            position: 'fixed',
            top: `${popoverPos.top}px`,
            right: `${popoverPos.right}px`,
            maxHeight: `calc(100dvh - ${popoverPos.top + 16}px)`
          }}
          className="ud-music-popover-in z-[140] w-[min(392px,calc(100vw-24px))] flex flex-col origin-top-right"
        >
          {/* Pointer arrow emerging from the Music header icon */}
          <span
            aria-hidden="true"
            style={{ right: `${popoverPos.arrowRight}px` }}
            className="pointer-events-none absolute -top-[6px] w-3 h-3 rotate-45 bg-[#1b1512] border-t border-l border-amber-400/55 z-[141]"
          />

          <div
            role="dialog"
            aria-label={t('music.title', 'Музыкальный плеер')}
            className="relative ud-ornate ud-modal-polish w-full max-h-full min-h-0 flex flex-col bg-[#0e0c11]/95 backdrop-blur-2xl border border-amber-500/40 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.88),0_0_28px_rgba(245,158,11,0.12)] overflow-hidden"
          >
          {/* Ambient layered waves & soft spectrum glow behind panel contents */}
          <MusicAmbientBackdrop active={isAudioActive} category={eqCategory} />

          {/* Header */}
          <div className="relative z-[1] shrink-0 flex items-center justify-between gap-2 px-4 py-3 bg-gradient-to-r from-[#201914]/90 via-[#151216]/85 to-[#1a1516]/90 border-b border-amber-500/20">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                <Music className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-sm font-serif font-bold text-amber-200 truncate">
                    {t('music.title', 'Музыкальный плеер')}
                  </h3>
                </div>
                <p className="text-[10px] text-slate-400 truncate">
                  {t('music.subtitle', 'YouTube и прямые аудио-ссылки')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onClose}
                aria-label={t('common.close', 'Закрыть')}
                className="ud-modal-close p-1.5 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-amber-500/10 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Room sync status banner when inside a VTT room */}
          {isInRoom && (
            <div className="relative z-[1] shrink-0 flex items-center justify-between gap-2 px-4 py-2 bg-[#16111c]/82 border-b border-purple-500/20 text-[11px]">
              {isRoomDM ? (
                <>
                  <span className="flex items-center gap-1.5 text-purple-200 font-semibold truncate">
                    <Radio className={`w-3.5 h-3.5 shrink-0 ${syncEnabled ? 'text-purple-300' : 'text-slate-500'}`} />
                    <span className="truncate">{t('music.dmSyncLabel', 'Трансляция для стола')}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleSync}
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0 ${
                      syncEnabled
                        ? 'bg-purple-500/25 border-purple-400/60 text-purple-100'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {syncEnabled ? t('music.syncOn', 'Вкл') : t('music.syncOff', 'Выкл')}
                  </button>
                </>
              ) : (
                <>
                  <span className="flex items-center gap-1.5 text-slate-300 truncate">
                    <Headphones className={`w-3.5 h-3.5 shrink-0 ${isRemoteBroadcastActive ? 'text-purple-300' : 'text-slate-500'}`} />
                    <span className="truncate">
                      {isRemoteBroadcastActive
                        ? t('music.followingDm', 'Слушаете музыку Мастера')
                        : t('music.broadcastOff', 'Трансляция Мастера выключена')}
                    </span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                      isRemoteBroadcastActive
                        ? 'bg-purple-500/20 border-purple-400/50 text-purple-200'
                        : 'bg-slate-900 border-slate-700 text-slate-500'
                    }`}
                  >
                    {isRemoteBroadcastActive ? t('music.syncOn', 'Вкл') : t('music.syncOff', 'Выкл')}
                  </span>
                </>
              )}
            </div>
          )}

          {/* Now Playing + Controls */}
          <div className="relative z-[1] shrink-0 p-3.5 space-y-3 border-b border-amber-500/15 bg-slate-950/38">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-amber-100 truncate">
                  {activeTrack
                    ? activeTrack.title
                    : isPlayerInRoom
                    ? t('music.waitingForDm', 'Ожидание музыки от Мастера')
                    : t('music.nothingPlaying', 'Ничего не играет')}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-400">
                  <span className="uppercase tracking-wider font-semibold">
                    {activeTrack
                      ? activeTrack.sourceType === 'audio'
                        ? 'AUDIO'
                        : 'YOUTUBE'
                      : isPlayerInRoom
                      ? t('music.dmManagedShort', 'Управляет Мастер')
                      : t('music.addFirstHint', 'Добавьте ссылку ниже')}
                  </span>
                  {activeTrack?.category && CATEGORY_BADGE_CLASSES[activeTrack.category] && (
                    <span
                      className={`px-1.5 py-0.2 rounded border text-[9.5px] font-semibold ${CATEGORY_BADGE_CLASSES[activeTrack.category]}`}
                    >
                      {t(
                        `music.cat${activeTrack.category.charAt(0).toUpperCase()}${activeTrack.category.slice(1)}`,
                        activeTrack.category
                      )}
                    </span>
                  )}
                </div>
              </div>
              {activeTrack?.url && (
                <a
                  href={activeTrack.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={t('music.openSource', 'Открыть источник')}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-amber-500/10 transition-colors shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            {needsInteraction && (
              <button
                type="button"
                onClick={handleTogglePlayPause}
                className="w-full py-1.5 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/55 text-[11px] font-bold text-amber-200 cursor-pointer transition-colors"
              >
                {t('music.tapToStart', 'Нажмите, чтобы включить звук в браузере')}
              </button>
            )}

            {errorMessage && (
              <div className="flex items-start gap-2 p-2 rounded-lg bg-rose-950/50 border border-rose-500/40 text-[11px] text-rose-200">
                <AlertCircle className="w-3.5 h-3.5 text-rose-300 shrink-0 mt-0.5" />
                <span className="leading-snug">{errorMessage}</span>
              </div>
            )}

            {/* Seek bar */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono tabular-nums text-slate-400 w-9 text-right shrink-0">
                {formatTrackTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={duration > 0 ? Math.floor(duration) : 100}
                value={duration > 0 ? Math.min(Math.floor(duration), Math.floor(currentTime)) : 0}
                disabled={!activeTrack || duration <= 0 || isPlayerInRoom}
                onChange={(e) => handleSeek(e.target.value)}
                className="flex-1 h-1.5 accent-amber-400 cursor-pointer disabled:opacity-40"
                aria-label={t('music.seek', 'Перемотка')}
              />
              <span className="text-[10px] font-mono tabular-nums text-slate-400 w-9 shrink-0">
                {formatTrackTime(duration)}
              </span>
            </div>

            {/* Playback buttons (players at a table can only unlock audio when needed) */}
            {!isPlayerInRoom && (
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShuffle((s) => !s)}
                  title={t('music.shuffle', 'Перемешать')}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-35 ${
                    shuffle ? 'text-amber-300 bg-amber-500/15' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Shuffle className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepTrack(-1)}
                  disabled={tracks.length === 0}
                  title={t('music.prev', 'Предыдущий трек')}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-amber-200 hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-35"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleTogglePlayPause}
                  title={isPlaying ? t('music.pause', 'Пауза') : t('music.play', 'Играть')}
                  className="ud-btn-gold w-10 h-10 rounded-full flex items-center justify-center shadow-lg cursor-pointer disabled:opacity-40"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => stepTrack(1)}
                  disabled={tracks.length === 0}
                  title={t('music.next', 'Следующий трек')}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-amber-200 hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-35"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={cycleLoopMode}
                  title={
                    loopMode === 'one'
                      ? t('music.loopOne', 'Повтор одного трека')
                      : loopMode === 'all'
                      ? t('music.loopAll', 'Повтор очереди')
                      : t('music.loopOff', 'Без повтора')
                  }
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-35 ${
                    loopMode !== 'off' ? 'text-amber-300 bg-amber-500/15' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <LoopIcon className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Volume + Mute + Duck */}
            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                title={muted ? t('music.unmute', 'Включить звук') : t('music.mute', 'Выключить звук')}
                className={`p-1 rounded-md transition-colors cursor-pointer shrink-0 ${
                  muted ? 'text-rose-300' : 'text-amber-300 hover:text-amber-200'
                }`}
              >
                <VolumeIcon className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setVolume(val);
                  if (val > 0 && muted) setMuted(false);
                }}
                className="flex-1 h-1.5 accent-amber-400 cursor-pointer"
                aria-label={t('music.volume', 'Громкость')}
              />
              <span className="text-[10px] font-mono tabular-nums text-slate-400 w-8 text-right shrink-0">
                {effectiveVolume}%
              </span>
              <button
                type="button"
                onClick={() => setDucked((d) => !d)}
                title={t('music.duckTooltip', 'Приглушить до 25% (удобно во время речи)')}
                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold transition-colors cursor-pointer shrink-0 ${
                  ducked
                    ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-amber-200'
                }`}
              >
                {t('music.duck', 'Тише')}
              </button>
            </div>
          </div>

          {/* DM / Solo owns the playlist; players at a table only adjust personal volume */}
          {isPlayerInRoom ? (
            <div className="relative z-[1] px-4 py-7 text-center space-y-2">
              <Radio
                className={`w-7 h-7 mx-auto ${
                  isRemoteBroadcastActive ? 'text-purple-300/90' : 'text-slate-600'
                }`}
              />
              <p className="text-xs font-semibold text-amber-100">
                {t('music.dmControlsPlaylistTitle', 'Плейлистом управляет Мастер стола')}
              </p>
              <p className="text-[11px] text-slate-400 leading-relaxed max-w-[290px] mx-auto">
                {t(
                  'music.dmControlsPlaylistHint',
                  'Вы можете менять громкость и отключать звук для себя. Ваша личная очередь вернётся после выхода из комнаты.'
                )}
              </p>
            </div>
          ) : (
            <>
          {/* Add track form */}
          <form onSubmit={handleAddTrack} className="relative z-[1] shrink-0 p-3 space-y-2 border-b border-amber-500/20 bg-gradient-to-b from-[#171216]/78 to-[#100d12]/72">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={t('music.urlPlaceholder', 'Ссылка YouTube или прямая .mp3 / .ogg...')}
              className="w-full px-3 py-2 rounded-lg bg-[#0a080c]/95 border border-amber-500/30 text-xs font-serif text-amber-50 placeholder:text-amber-100/35 shadow-inner focus:outline-none focus:border-amber-400/75 focus:shadow-[0_0_0_2px_rgba(245,158,11,0.14)] transition-all"
            />
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={t('music.titlePlaceholder', 'Название (необязательно)')}
                className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-[#0a080c]/95 border border-amber-500/25 text-xs font-serif text-amber-50 placeholder:text-amber-100/35 shadow-inner focus:outline-none focus:border-amber-400/70 focus:shadow-[0_0_0_2px_rgba(245,158,11,0.12)] transition-all"
              />
              <FantasySelect
                value={newCategory}
                onChange={(val) => setNewCategory(String(val))}
                accent="gold"
                align="right"
                title={t('music.categoryLabel', 'Сцена')}
                options={TRACK_CATEGORY_OPTIONS.map((cat) => ({
                  value: cat.id,
                  label: t(cat.labelKey, cat.fallback)
                }))}
                className="w-[126px] shrink-0"
                triggerClassName="rounded-lg border border-amber-500/30 bg-[#141016]/95 text-amber-200 font-serif font-semibold hover:border-amber-400/60"
              />
              <button
                type="submit"
                title={t('music.addBtn', 'Добавить трек')}
                className="ud-btn-gold h-[32px] px-2.5 rounded-lg text-xs font-bold flex items-center justify-center cursor-pointer shrink-0 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>

          {/* Scene filter strip */}
          <div className="relative z-[1] shrink-0 flex items-center gap-1 px-3 py-2 overflow-x-auto border-b border-slate-800/70 bg-slate-950/30">
            {MUSIC_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handlePlayScene(cat.id)}
                  className={`px-2 py-1 rounded-md border text-[10.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    active
                      ? 'bg-amber-500/22 border-amber-400/60 text-amber-100'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-amber-200 hover:border-amber-500/35'
                  }`}
                >
                  {t(cat.labelKey, cat.fallback)}
                </button>
              );
            })}
          </div>

          {/* Queue list */}
          <div className="relative z-[1] flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5 ud-homm-scroll">
            {filteredTracks.length === 0 ? (
              <div className="py-8 px-4 text-center space-y-1.5">
                <Music className="w-7 h-7 text-slate-700 mx-auto" />
                <p className="text-xs font-semibold text-slate-400">
                  {tracks.length === 0
                    ? t('music.emptyTitle', 'Очередь пока пуста')
                    : t('music.emptyScene', 'В этой сцене нет треков')}
                </p>
                <p className="text-[11px] text-slate-500">
                  {t('music.emptyHint', 'Вставьте ссылку с YouTube или прямую ссылку на .mp3 / .ogg выше.')}
                </p>
              </div>
            ) : (
              filteredTracks.map((tr) => {
                const fullIdx = tracks.findIndex((item) => item.id === tr.id);
                const isActive = activeTrack?.id === tr.id;
                const isDragOver = dragOverIndex === fullIdx && dragIndex !== fullIdx;
                return (
                  <div
                    key={tr.id}
                    draggable={categoryFilter === 'all'}
                    onDragStart={() => setDragIndex(fullIdx)}
                    onDragOver={(e) => {
                      if (categoryFilter !== 'all') return;
                      e.preventDefault();
                      setDragOverIndex(fullIdx);
                    }}
                    onDragLeave={() => {
                      if (dragOverIndex === fullIdx) setDragOverIndex(-1);
                    }}
                    onDrop={(e) => {
                      if (categoryFilter !== 'all') return;
                      e.preventDefault();
                      moveTrack(dragIndex, fullIdx);
                      setDragIndex(-1);
                      setDragOverIndex(-1);
                    }}
                    onDragEnd={() => {
                      setDragIndex(-1);
                      setDragOverIndex(-1);
                    }}
                    className={`group flex items-center gap-1.5 p-2 rounded-xl border transition-all ${
                      isDragOver
                        ? 'border-amber-300 bg-amber-500/18'
                        : isActive
                        ? 'border-amber-400/60 bg-amber-500/12 text-amber-100'
                        : 'border-slate-800/80 bg-slate-900/55 hover:border-amber-500/35 text-slate-200'
                    }`}
                  >
                    {categoryFilter === 'all' && (
                      <GripVertical
                        className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400 cursor-grab shrink-0"
                        aria-hidden="true"
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => playTrackById(tr.id)}
                      className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer"
                    >
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-amber-400/25 text-amber-200'
                            : 'bg-slate-950/80 text-slate-400 group-hover:text-amber-300'
                        }`}
                      >
                        {isActive && isPlaying ? (
                          <Pause className="w-3 h-3" />
                        ) : (
                          <Play className="w-3 h-3 ml-0.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate">{tr.title}</div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                          <span className="uppercase">
                            {tr.sourceType === 'audio' ? 'MP3' : 'YT'}
                          </span>
                          {tr.category && CATEGORY_BADGE_CLASSES[tr.category] && (
                            <span
                              className={`px-1 rounded border text-[9px] font-semibold ${CATEGORY_BADGE_CLASSES[tr.category]}`}
                            >
                              {t(
                                `music.cat${tr.category.charAt(0).toUpperCase()}${tr.category.slice(1)}`,
                                tr.category
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveTrack(fullIdx, fullIdx - 1)}
                        disabled={fullIdx <= 0}
                        title={t('music.moveUp', 'Выше')}
                        className="p-1 rounded text-slate-500 hover:text-amber-200 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveTrack(fullIdx, fullIdx + 1)}
                        disabled={fullIdx >= tracks.length - 1}
                        title={t('music.moveDown', 'Ниже')}
                        className="p-1 rounded text-slate-500 hover:text-amber-200 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveTrack(tr.id)}
                        title={t('common.delete', 'Удалить')}
                        className="p-1 rounded text-slate-500 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
            </>
          )}
          </div>
        </div>
      )}
    </>
  );
}
