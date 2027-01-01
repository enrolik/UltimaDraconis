// Shared constants, validation bounds, and helpers for the moderated Feedback & Roadmap board.

export const ADMIN_FEEDBACK_EMAIL = 'nazarzhuravel5@gmail.com';

export const FEEDBACK_LIMITS = {
  authorNameMax: 80,
  messageMin: 5,
  messageMax: 1500,
  contactMax: 160,
  replyMax: 1500,
  pageMax: 60,
  cooldownMs: 20000
};

export const FEEDBACK_CATEGORIES = [
  { id: 'idea', labelKey: 'feedback.catIdea', fallback: 'Идея' },
  { id: 'bug', labelKey: 'feedback.catBug', fallback: 'Ошибка' },
  { id: 'translation', labelKey: 'feedback.catTranslation', fallback: 'Перевод' },
  { id: 'other', labelKey: 'feedback.catOther', fallback: 'Другое' }
];

export const FEEDBACK_STATUSES = [
  { id: 'new', labelKey: 'feedback.statusNew', fallback: 'На модерации' },
  { id: 'in_progress', labelKey: 'feedback.statusInProgress', fallback: 'В обработке' },
  { id: 'done', labelKey: 'feedback.statusDone', fallback: 'Готово' },
  { id: 'cancelled', labelKey: 'feedback.statusCancelled', fallback: 'Отменено' }
];

export const FEEDBACK_PUBLIC_STATUSES = ['in_progress', 'done', 'cancelled'];

export const FEEDBACK_COOLDOWN_KEY = 'ud_feedback_last_submit_at';

export function isFeedbackAdminUser(user) {
  if (!user || user.isAnonymous) return false;
  const email = String(user.email || '').trim().toLowerCase();
  return email === ADMIN_FEEDBACK_EMAIL;
}

export function getFeedbackCooldownRemaining(nowMs = Date.now()) {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = Number(window.localStorage?.getItem(FEEDBACK_COOLDOWN_KEY) || 0);
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    const elapsed = nowMs - raw;
    return elapsed >= FEEDBACK_LIMITS.cooldownMs
      ? 0
      : Math.ceil((FEEDBACK_LIMITS.cooldownMs - elapsed) / 1000);
  } catch {
    return 0;
  }
}

export function markFeedbackSubmitted(nowMs = Date.now()) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(FEEDBACK_COOLDOWN_KEY, String(nowMs));
  } catch {
    // Ignore storage errors in restricted iframes.
  }
}

export function formatFeedbackDate(ms, language = 'ru') {
  const value = Number(ms);
  if (!Number.isFinite(value) || value <= 0) return '';
  const locale = language === 'uk' ? 'uk-UA' : language === 'en' ? 'en-US' : 'ru-RU';
  try {
    return new Date(value).toLocaleString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '';
  }
}

export function getFeedbackPageLabel(pageId, t) {
  switch (pageId) {
    case 'character':
      return t('nav.character', 'Лист персонажа');
    case 'compendium':
      return t('nav.compendium', 'Компендиум');
    case 'bestiary':
      return t('nav.bestiary', 'Бестиарий');
    case 'lore':
      return t('nav.lore', 'Хроника');
    case 'battle':
      return t('nav.battle', 'Боевой стол');
    default:
      return pageId || t('feedback.pageGeneral', 'Общее');
  }
}

export function sanitizeAuthorDisplayName(profileName, userDisplayName, fallback = 'Игрок') {
  const raw = String(profileName || userDisplayName || '').trim();
  // Never expose an email address as the public author name.
  if (!raw || raw.includes('@')) return fallback;
  return raw.slice(0, FEEDBACK_LIMITS.authorNameMax);
}
