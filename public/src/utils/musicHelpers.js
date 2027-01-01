// URL parsing, categories, formatting, and local storage helpers for the Ultima Draconis Music Player.

export const MUSIC_STORAGE_KEY = 'ultima_draconis_music_v1';

export const MUSIC_CATEGORIES = [
  { id: 'all', labelKey: 'music.catAll', fallback: 'Все' },
  { id: 'tavern', labelKey: 'music.catTavern', fallback: 'Таверна' },
  { id: 'travel', labelKey: 'music.catTravel', fallback: 'Путешествие' },
  { id: 'mystery', labelKey: 'music.catMystery', fallback: 'Тайна' },
  { id: 'combat', labelKey: 'music.catCombat', fallback: 'Бой' },
  { id: 'boss', labelKey: 'music.catBoss', fallback: 'Босс' }
];

export const TRACK_CATEGORY_OPTIONS = MUSIC_CATEGORIES.filter((c) => c.id !== 'all');

export const CATEGORY_BADGE_CLASSES = {
  tavern: 'border-amber-500/40 bg-amber-500/12 text-amber-200',
  travel: 'border-emerald-500/40 bg-emerald-500/12 text-emerald-200',
  mystery: 'border-purple-500/40 bg-purple-500/12 text-purple-200',
  combat: 'border-rose-500/40 bg-rose-500/12 text-rose-200',
  boss: 'border-red-500/50 bg-red-600/20 text-red-200'
};

const DIRECT_AUDIO_EXT_RE = /\.(mp3|ogg|oga|wav|m4a|aac|flac|webm)(\?|#|$)/i;

export function parseMusicUrl(rawUrl) {
  const input = String(rawUrl || '').trim();
  if (!input) return { valid: false, reason: 'empty' };

  let normalized = input;
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }

  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    return { valid: false, reason: 'invalid' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, reason: 'invalid' };
  }

  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

  // YouTube (youtube.com, m.youtube.com, music.youtube.com, youtu.be)
  if (
    host === 'youtu.be' ||
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    let videoId = '';
    const playlistId = parsed.searchParams.get('list') || '';

    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
    } else if (parsed.pathname === '/watch') {
      videoId = parsed.searchParams.get('v') || '';
    } else {
      const embedMatch = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{6,20})/);
      if (embedMatch) {
        videoId = embedMatch[1];
      }
    }

    // Validate ID characters loosely
    const cleanVideoId = /^[a-zA-Z0-9_-]{6,20}$/.test(videoId) ? videoId : '';
    const cleanPlaylistId = /^[a-zA-Z0-9_-]{8,80}$/.test(playlistId) ? playlistId : '';

    if (cleanVideoId) {
      return {
        valid: true,
        sourceType: 'youtube',
        url: normalized,
        ytVideoId: cleanVideoId,
        ytPlaylistId: cleanPlaylistId,
        suggestedTitle: cleanPlaylistId ? 'YouTube Playlist' : `YouTube (${cleanVideoId})`
      };
    }

    if (cleanPlaylistId) {
      return {
        valid: true,
        sourceType: 'youtube-playlist',
        url: normalized,
        ytVideoId: '',
        ytPlaylistId: cleanPlaylistId,
        suggestedTitle: 'YouTube Playlist'
      };
    }

    return { valid: false, reason: 'youtube_id' };
  }

  // Direct audio file link (.mp3, .ogg, .wav, etc.)
  if (DIRECT_AUDIO_EXT_RE.test(parsed.pathname + parsed.search)) {
    const filePart = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() || '');
    const cleanTitle = filePart.replace(DIRECT_AUDIO_EXT_RE, '').replace(/[_-]+/g, ' ').trim();
    return {
      valid: true,
      sourceType: 'audio',
      url: normalized,
      ytVideoId: '',
      ytPlaylistId: '',
      suggestedTitle: cleanTitle || host
    };
  }

  // Allow generic https stream links as audio fallback (user explicitly pasted it)
  return {
    valid: true,
    sourceType: 'audio',
    url: normalized,
    ytVideoId: '',
    ytPlaylistId: '',
    suggestedTitle: host
  };
}

export function formatTrackTime(seconds) {
  const num = Number(seconds);
  if (!Number.isFinite(num) || num <= 0) return '0:00';
  const total = Math.floor(num);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const s = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${s}`;
  }
  return `${mins}:${s}`;
}

export function loadMusicStateFromStorage() {
  if (typeof window === 'undefined') {
    return {
      tracks: [],
      volume: 60,
      muted: false,
      loopMode: 'all',
      shuffle: false,
      syncEnabled: true
    };
  }
  try {
    const raw = window.localStorage?.getItem(MUSIC_STORAGE_KEY);
    if (!raw) {
      return {
        tracks: [],
        volume: 60,
        muted: false,
        loopMode: 'all',
        shuffle: false,
        syncEnabled: true
      };
    }
    const parsed = JSON.parse(raw);
    const tracks = Array.isArray(parsed?.tracks)
      ? parsed.tracks.filter((t) => t && t.id && t.url && t.sourceType)
      : [];
    const volume = Number.isFinite(Number(parsed?.volume))
      ? Math.max(0, Math.min(100, Number(parsed.volume)))
      : 60;
    const loopMode =
      parsed?.loopMode === 'off' || parsed?.loopMode === 'one' || parsed?.loopMode === 'all'
        ? parsed.loopMode
        : 'all';
    return {
      tracks,
      volume,
      muted: Boolean(parsed?.muted),
      loopMode,
      shuffle: Boolean(parsed?.shuffle),
      syncEnabled: parsed?.syncEnabled !== false
    };
  } catch {
    return {
      tracks: [],
      volume: 60,
      muted: false,
      loopMode: 'all',
      shuffle: false,
      syncEnabled: true
    };
  }
}

export function saveMusicStateToStorage(state) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(MUSIC_STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

let ytApiPromise = null;

export function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    const timeout = setTimeout(() => {
      ytApiPromise = null;
      reject(new Error('YouTube API timeout'));
    }, 15000);

    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout);
      if (typeof prevCallback === 'function') {
        try {
          prevCallback();
        } catch {}
      }
      resolve(window.YT);
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        clearTimeout(timeout);
        ytApiPromise = null;
        reject(new Error('Failed to load YouTube IFrame API'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export function sanitizeTrackForRoomSync(track) {
  if (!track) return null;
  return {
    id: String(track.id || ''),
    title: String(track.title || '').slice(0, 120),
    url: String(track.url || '').slice(0, 500),
    sourceType: String(track.sourceType || 'youtube'),
    ytVideoId: String(track.ytVideoId || ''),
    ytPlaylistId: String(track.ytPlaylistId || ''),
    category: String(track.category || 'travel')
  };
}
