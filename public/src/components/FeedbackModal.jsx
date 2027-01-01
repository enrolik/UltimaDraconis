import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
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
  X,
  MessageSquare,
  Send,
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  Bug,
  Languages,
  MoreHorizontal,
  Trash2,
  Crown,
  Lock,
  Loader2,
  Reply,
  Inbox
} from 'lucide-react';
import { appId, db } from '../firebase.js';
import { useI18n } from '../i18n/useI18n.js';
import { lockBodyScroll } from '../utils/scrollLock.js';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_LIMITS,
  FEEDBACK_PUBLIC_STATUSES,
  FEEDBACK_STATUSES,
  formatFeedbackDate,
  getFeedbackCooldownRemaining,
  getFeedbackPageLabel,
  isFeedbackAdminUser,
  markFeedbackSubmitted,
  sanitizeAuthorDisplayName
} from '../utils/feedback.js';

const CATEGORY_ICON_MAP = {
  idea: Sparkles,
  bug: Bug,
  translation: Languages,
  other: MoreHorizontal
};

const STATUS_STYLE_MAP = {
  new: {
    badge: 'border-amber-400/40 bg-amber-500/12 text-amber-200',
    icon: Clock
  },
  in_progress: {
    badge: 'border-sky-400/45 bg-sky-500/12 text-sky-200',
    icon: Loader2
  },
  done: {
    badge: 'border-emerald-400/45 bg-emerald-500/12 text-emerald-200',
    icon: CheckCircle2
  },
  cancelled: {
    badge: 'border-rose-400/40 bg-rose-500/10 text-rose-200',
    icon: XCircle
  }
};

export default function FeedbackModal(props) {
  if (!props.isOpen || typeof document === 'undefined') return null;
  const uid = props.user && !props.user.isAnonymous ? props.user.uid : '';
  const isAdmin = isFeedbackAdminUser(props.user);
  return (
    <FeedbackModalInner
      key={`${props.initialTab || 'board'}-${uid}-${isAdmin ? '1' : '0'}`}
      {...props}
    />
  );
}

function FeedbackModalInner({
  initialTab = 'board',
  onClose,
  user,
  profile,
  activeTab: currentPageTab = 'character',
  showToast
}) {
  const { t, language } = useI18n();
  const isAdmin = isFeedbackAdminUser(user);
  const currentUid = user && !user.isAnonymous ? user.uid : '';

  const [tab, setTab] = useState(() =>
    initialTab === 'moderate' && !isAdmin ? 'board' : initialTab || 'board'
  );
  const [boardStatusFilter, setBoardStatusFilter] = useState('all');
  const [boardCategoryFilter, setBoardCategoryFilter] = useState('all');
  const [modStatusFilter, setModStatusFilter] = useState('new');

  // Form state
  const [category, setCategory] = useState('idea');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(() => getFeedbackCooldownRemaining());

  // Live data
  const [publicPosts, setPublicPosts] = useState([]);
  const [ownPosts, setOwnPosts] = useState([]);
  const [adminPosts, setAdminPosts] = useState([]);
  const [privateContacts, setPrivateContacts] = useState({});
  const [loading, setLoading] = useState(() => Boolean(currentUid));
  const [loadError, setLoadError] = useState('');

  // Admin inline reply / delete confirmation state
  const [replyDrafts, setReplyDrafts] = useState({});
  const [editingReplyId, setEditingReplyId] = useState('');
  const [busyPostId, setBusyPostId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    return lockBodyScroll();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Countdown tick for anti-spam cooldown
  useEffect(() => {
    if (cooldownSec <= 0) return undefined;
    const timer = setTimeout(() => {
      setCooldownSec(getFeedbackCooldownRemaining());
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldownSec]);

  // Subscribe to feedback_posts only while modal is open.
  useEffect(() => {
    if (!currentUid) return undefined;
    const postsCol = collection(db, 'artifacts', appId, 'public', 'data', 'feedback_posts');

    if (isAdmin) {
      const qAdmin = query(postsCol, limit(150));
      const unsub = onSnapshot(
        qAdmin,
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          rows.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
          setAdminPosts(rows);
          setLoadError('');
          setLoading(false);
        },
        (err) => {
          console.error('Feedback admin read error:', err);
          setLoadError(
            t(
              'feedback.loadError',
              'Не удалось загрузить отзывы. Убедитесь, что обновлены правила доступа Firestore.'
            )
          );
          setLoading(false);
        }
      );
      return () => unsub();
    }

    let publicReady = false;
    let ownReady = false;
    const markDone = () => {
      if (publicReady && ownReady) setLoading(false);
    };

    const qPublic = query(
      postsCol,
      where('status', 'in', FEEDBACK_PUBLIC_STATUSES),
      limit(120)
    );
    const qOwn = query(postsCol, where('authorUid', '==', currentUid), limit(50));

    const unsubPublic = onSnapshot(
      qPublic,
      (snap) => {
        setPublicPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoadError('');
        publicReady = true;
        markDone();
      },
      (err) => {
        console.error('Feedback public read error:', err);
        setLoadError(
          t(
            'feedback.loadError',
            'Не удалось загрузить отзывы. Убедитесь, что обновлены правила доступа Firestore.'
          )
        );
        publicReady = true;
        markDone();
      }
    );

    const unsubOwn = onSnapshot(
      qOwn,
      (snap) => {
        setOwnPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        ownReady = true;
        markDone();
      },
      (err) => {
        console.error('Feedback own read error:', err);
        ownReady = true;
        markDone();
      }
    );

    return () => {
      unsubPublic();
      unsubOwn();
    };
  }, [currentUid, isAdmin, t]);

  // Admin: fetch private contact docs lazily for posts that report hasContact === true
  useEffect(() => {
    if (!isAdmin || adminPosts.length === 0) return undefined;
    const missing = adminPosts.filter(
      (p) => p.hasContact && privateContacts[p.id] === undefined
    );
    if (missing.length === 0) return undefined;
    let cancelled = false;

    Promise.all(
      missing.slice(0, 40).map(async (p) => {
        try {
          const ref = doc(db, 'artifacts', appId, 'public', 'data', 'feedback_private', p.id);
          const snap = await getDoc(ref);
          return [p.id, snap.exists() ? String(snap.data()?.contact || '') : ''];
        } catch (err) {
          console.error('Feedback private contact read error:', err);
          return [p.id, ''];
        }
      })
    ).then((pairs) => {
      if (cancelled || pairs.length === 0) return;
      setPrivateContacts((prev) => {
        const next = { ...prev };
        for (const [id, val] of pairs) next[id] = val;
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [isAdmin, adminPosts, privateContacts]);

  // Merged posts for the public board view (for regular users: moderated + their own pending)
  const boardPosts = useMemo(() => {
    if (isAdmin) {
      return adminPosts.filter((p) => FEEDBACK_PUBLIC_STATUSES.includes(p.status));
    }
    const map = new Map();
    for (const p of publicPosts) map.set(p.id, p);
    for (const p of ownPosts) map.set(p.id, p);
    const list = Array.from(map.values());
    list.sort((a, b) => {
      const aNew = a.status === 'new' ? 1 : 0;
      const bNew = b.status === 'new' ? 1 : 0;
      if (aNew !== bNew) return bNew - aNew;
      return (Number(b.updatedAt || b.createdAt) || 0) - (Number(a.updatedAt || a.createdAt) || 0);
    });
    return list;
  }, [isAdmin, adminPosts, publicPosts, ownPosts]);

  const filteredBoardPosts = useMemo(() => {
    return boardPosts.filter((p) => {
      if (boardStatusFilter !== 'all' && p.status !== boardStatusFilter) return false;
      if (boardCategoryFilter !== 'all' && p.category !== boardCategoryFilter) return false;
      return true;
    });
  }, [boardPosts, boardStatusFilter, boardCategoryFilter]);

  const modCounts = useMemo(() => {
    const counts = { all: adminPosts.length, new: 0, in_progress: 0, done: 0, cancelled: 0 };
    for (const p of adminPosts) {
      if (counts[p.status] !== undefined) counts[p.status] += 1;
    }
    return counts;
  }, [adminPosts]);

  const filteredAdminPosts = useMemo(() => {
    if (modStatusFilter === 'all') return adminPosts;
    return adminPosts.filter((p) => p.status === modStatusFilter);
  }, [adminPosts, modStatusFilter]);

  const getCategoryMeta = (catId) =>
    FEEDBACK_CATEGORIES.find((c) => c.id === catId) || FEEDBACK_CATEGORIES[3];

  const getStatusMeta = (statusId) =>
    FEEDBACK_STATUSES.find((s) => s.id === statusId) || FEEDBACK_STATUSES[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUid) {
      showToast?.(t('feedback.authRequired', 'Войдите в аккаунт, чтобы отправить отзыв.'));
      return;
    }
    const rem = getFeedbackCooldownRemaining();
    if (rem > 0) {
      setCooldownSec(rem);
      showToast?.(
        t('feedback.cooldownToast', 'Подождите {sec} сек. перед следующей отправкой.').replace(
          '{sec}',
          String(rem)
        )
      );
      return;
    }
    const cleanMsg = message.trim();
    if (cleanMsg.length < FEEDBACK_LIMITS.messageMin) {
      showToast?.(
        t('feedback.msgTooShort', 'Опишите идею или проблему чуть подробнее (от {min} символов).').replace(
          '{min}',
          String(FEEDBACK_LIMITS.messageMin)
        )
      );
      return;
    }
    if (cleanMsg.length > FEEDBACK_LIMITS.messageMax) {
      showToast?.(
        t('feedback.msgTooLong', 'Сообщение слишком длинное (максимум {max} символов).').replace(
          '{max}',
          String(FEEDBACK_LIMITS.messageMax)
        )
      );
      return;
    }
    const cleanContact = contact.trim().slice(0, FEEDBACK_LIMITS.contactMax);
    const now = Date.now();
    const authorName = sanitizeAuthorDisplayName(
      profile?.displayName,
      user?.displayName,
      t('feedback.anonymousPlayer', 'Искатель приключений')
    );

    setSubmitting(true);
    try {
      const postRef = doc(collection(db, 'artifacts', appId, 'public', 'data', 'feedback_posts'));
      await setDoc(postRef, {
        authorUid: currentUid,
        authorName,
        category,
        message: cleanMsg,
        page: String(currentPageTab || 'character').slice(0, FEEDBACK_LIMITS.pageMax),
        language: ['ru', 'uk', 'en'].includes(language) ? language : 'ru',
        status: 'new',
        hasContact: Boolean(cleanContact),
        adminReply: '',
        adminRepliedAt: null,
        createdAt: now,
        updatedAt: now
      });

      if (cleanContact) {
        const privRef = doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'feedback_private',
          postRef.id
        );
        await setDoc(privRef, {
          authorUid: currentUid,
          contact: cleanContact,
          createdAt: now
        });
      }

      markFeedbackSubmitted(now);
      setCooldownSec(Math.ceil(FEEDBACK_LIMITS.cooldownMs / 1000));
      setMessage('');
      setContact('');
      showToast?.(
        t(
          'feedback.sentToast',
          'Спасибо! Сообщение отправлено на проверку администратору.'
        )
      );
      setTab(isAdmin ? 'moderate' : 'board');
      if (isAdmin) setModStatusFilter('new');
    } catch (err) {
      console.error('Feedback create error:', err);
      showToast?.(
        t('feedback.sendError', 'Не удалось отправить сообщение. Попробуйте позже.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetStatus = async (post, nextStatus) => {
    if (!isAdmin || !post?.id) return;
    setBusyPostId(post.id);
    try {
      const ref = doc(db, 'artifacts', appId, 'public', 'data', 'feedback_posts', post.id);
      await updateDoc(ref, {
        status: nextStatus,
        updatedAt: Date.now()
      });
      const stMeta = getStatusMeta(nextStatus);
      showToast?.(
        t('feedback.statusUpdatedToast', 'Статус изменён: {status}').replace(
          '{status}',
          t(stMeta.labelKey, stMeta.fallback)
        )
      );
    } catch (err) {
      console.error('Feedback status update error:', err);
      showToast?.(t('feedback.updateError', 'Не удалось обновить статус.'));
    } finally {
      setBusyPostId('');
    }
  };

  const handleSaveReply = async (post, optionalStatus = null) => {
    if (!isAdmin || !post?.id) return;
    const draft = String(
      replyDrafts[post.id] !== undefined ? replyDrafts[post.id] : post.adminReply || ''
    )
      .trim()
      .slice(0, FEEDBACK_LIMITS.replyMax);
    const now = Date.now();
    const targetStatus = optionalStatus || (post.status === 'new' ? 'in_progress' : post.status);

    setBusyPostId(post.id);
    try {
      const ref = doc(db, 'artifacts', appId, 'public', 'data', 'feedback_posts', post.id);
      await updateDoc(ref, {
        status: targetStatus,
        adminReply: draft,
        adminRepliedAt: draft ? now : null,
        updatedAt: now
      });
      setEditingReplyId('');
      showToast?.(t('feedback.replySavedToast', 'Ответ сохранён и опубликован на доске.'));
    } catch (err) {
      console.error('Feedback reply update error:', err);
      showToast?.(t('feedback.updateError', 'Не удалось сохранить ответ.'));
    } finally {
      setBusyPostId('');
    }
  };

  const handleDeletePost = async (post) => {
    if (!post?.id) return;
    const canDelete = isAdmin || (post.authorUid === currentUid && post.status === 'new');
    if (!canDelete) return;

    setBusyPostId(post.id);
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'feedback_posts', post.id));
      if (post.hasContact) {
        try {
          await deleteDoc(
            doc(db, 'artifacts', appId, 'public', 'data', 'feedback_private', post.id)
          );
        } catch {
          // Ignore if private doc does not exist.
        }
      }
      setConfirmDeleteId('');
      showToast?.(t('feedback.deletedToast', 'Обращение удалено.'));
    } catch (err) {
      console.error('Feedback delete error:', err);
      showToast?.(t('feedback.deleteError', 'Не удалось удалить обращение.'));
    } finally {
      setBusyPostId('');
    }
  };

  const renderPostCard = (post, mode = 'board') => {
    const catMeta = getCategoryMeta(post.category);
    const CatIcon = CATEGORY_ICON_MAP[post.category] || MoreHorizontal;
    const stMeta = getStatusMeta(post.status);
    const stStyle = STATUS_STYLE_MAP[post.status] || STATUS_STYLE_MAP.new;
    const StIcon = stStyle.icon;
    const isOwnPending = post.authorUid === currentUid && post.status === 'new';
    const isBusy = busyPostId === post.id;
    const isEditingReply = editingReplyId === post.id;
    const isConfirmingDel = confirmDeleteId === post.id;
    const showAdminControls = isAdmin && mode === 'moderate';
    const privContact = privateContacts[post.id];

    return (
      <article
        key={post.id}
        className={`rounded-xl border p-4 space-y-3 transition-colors ${
          post.status === 'cancelled'
            ? 'border-rose-500/25 bg-slate-950/55'
            : post.status === 'done'
            ? 'border-emerald-500/25 bg-slate-950/65'
            : post.status === 'new'
            ? 'border-amber-400/35 bg-amber-950/10'
            : 'border-amber-500/20 bg-slate-950/65'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-bold uppercase tracking-wide ${stStyle.badge}`}
            >
              <StIcon className="w-3 h-3 shrink-0" />
              {t(stMeta.labelKey, stMeta.fallback)}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-700/80 bg-slate-900/70 text-[10.5px] text-slate-300">
              <CatIcon className="w-3 h-3 text-amber-300/80 shrink-0" />
              {t(catMeta.labelKey, catMeta.fallback)}
            </span>
            {post.page && (
              <span className="text-[10.5px] text-slate-500">
                {getFeedbackPageLabel(post.page, t)}
              </span>
            )}
            {showAdminControls && post.language && (
              <span className="text-[10px] font-mono uppercase text-slate-500 border border-slate-800 px-1.5 py-0.5 rounded">
                {post.language}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-400 shrink-0">
            <span className="font-semibold text-amber-200/85 truncate max-w-[140px]">
              {post.authorName || t('feedback.anonymousPlayer', 'Искатель приключений')}
            </span>
            <span>·</span>
            <span className="text-[10.5px] text-slate-500">
              {formatFeedbackDate(post.createdAt, language)}
            </span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-100/95 leading-relaxed whitespace-pre-wrap break-words">
          {post.message}
        </p>

        {isOwnPending && !showAdminControls && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-amber-200/80">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3 h-3 shrink-0" />
              {t(
                'feedback.pendingOnlyYou',
                'Пока видно только вам и администратору — появится у всех после проверки.'
              )}
            </span>
            {isConfirmingDel ? (
              <span className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDeletePost(post)}
                  className="px-2 py-0.5 rounded border border-rose-400/60 bg-rose-500/20 text-rose-200 font-bold cursor-pointer"
                >
                  {t('common.delete', 'Удалить')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId('')}
                  className="px-2 py-0.5 rounded border border-slate-700 text-slate-300 cursor-pointer"
                >
                  {t('common.cancel', 'Отмена')}
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteId(post.id)}
                className="text-rose-300/80 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                {t('feedback.withdrawBtn', 'Отозвать')}
              </button>
            )}
          </div>
        )}

        {showAdminControls && post.hasContact && (
          <div className="text-[11px] text-slate-300 bg-slate-900/60 border border-slate-800/90 rounded-lg px-2.5 py-1.5 flex items-center gap-2">
            <Lock className="w-3 h-3 text-amber-400/80 shrink-0" />
            <span className="text-slate-400">{t('feedback.contactLabel', 'Контакт')}:</span>
            <span className="text-amber-200 break-all">
              {privContact !== undefined ? privContact || '—' : '...'}
            </span>
          </div>
        )}

        {post.adminReply && !isEditingReply && (
          <div
            className={`rounded-lg border-l-2 pl-3 pr-3 py-2.5 space-y-1 ${
              post.status === 'cancelled'
                ? 'border-rose-400/65 bg-rose-950/15'
                : 'border-amber-400/70 bg-amber-950/15'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 font-bold text-amber-200">
                <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                {t('feedback.adminReplyTitle', 'Ответ администратора')}
              </span>
              {post.adminRepliedAt && (
                <span className="text-[10px] text-slate-500">
                  {formatFeedbackDate(post.adminRepliedAt, language)}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-200/95 leading-relaxed whitespace-pre-wrap break-words">
              {post.adminReply}
            </p>
          </div>
        )}

        {showAdminControls && (
          <div className="pt-2 border-t border-amber-500/15 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {['in_progress', 'done', 'cancelled'].map((statusId) => {
                  const sMeta = getStatusMeta(statusId);
                  const active = post.status === statusId;
                  return (
                    <button
                      key={statusId}
                      type="button"
                      disabled={isBusy || active}
                      onClick={() => handleSetStatus(post, statusId)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                        active
                          ? STATUS_STYLE_MAP[statusId].badge
                          : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-amber-400/50 hover:text-amber-200'
                      }`}
                    >
                      {t(sMeta.labelKey, sMeta.fallback)}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    if (isEditingReply) {
                      setEditingReplyId('');
                    } else {
                      setReplyDrafts((prev) => ({
                        ...prev,
                        [post.id]:
                          prev[post.id] !== undefined ? prev[post.id] : post.adminReply || ''
                      }));
                      setEditingReplyId(post.id);
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-[11px] font-semibold text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Reply className="w-3 h-3" />
                  {post.adminReply
                    ? t('feedback.editReplyBtn', 'Изменить ответ')
                    : t('feedback.replyBtn', 'Ответить')}
                </button>
              </div>

              {isConfirmingDel ? (
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="text-rose-200/90">
                    {t('feedback.deleteConfirm', 'Удалить?')}
                  </span>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDeletePost(post)}
                    className="px-2.5 py-1 rounded-lg border border-rose-400/70 bg-rose-500/25 text-rose-100 font-bold cursor-pointer"
                  >
                    {t('common.delete', 'Удалить')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId('')}
                    className="px-2 py-1 rounded-lg border border-slate-700 text-slate-300 cursor-pointer"
                  >
                    {t('common.cancel', 'Отмена')}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(post.id)}
                  className="p-1.5 rounded-lg border border-rose-500/25 bg-rose-950/30 hover:bg-rose-900/50 text-rose-300 transition-colors cursor-pointer"
                  title={t('common.delete', 'Удалить')}
                  aria-label={t('common.delete', 'Удалить')}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {isEditingReply && (
              <div className="space-y-2 rounded-lg border border-amber-500/25 bg-slate-900/60 p-3">
                <textarea
                  rows={3}
                  maxLength={FEEDBACK_LIMITS.replyMax}
                  value={replyDrafts[post.id] ?? ''}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                  }
                  placeholder={t(
                    'feedback.replyPlaceholder',
                    'Напишите ответ для игрока (будет виден всем под обращением)...'
                  )}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950/90 border border-amber-500/30 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 resize-y"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] text-slate-500 font-mono">
                    {(replyDrafts[post.id] ?? '').length} / {FEEDBACK_LIMITS.replyMax}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingReplyId('')}
                      className="px-2.5 py-1 rounded-lg border border-slate-700 text-[11px] text-slate-300 cursor-pointer"
                    >
                      {t('common.cancel', 'Отмена')}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSaveReply(post, 'cancelled')}
                      className="px-2.5 py-1 rounded-lg border border-rose-400/50 bg-rose-500/15 hover:bg-rose-500/25 text-[11px] font-semibold text-rose-200 cursor-pointer"
                    >
                      {t('feedback.replyAndCancelBtn', 'Ответить + Отменено')}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSaveReply(post, 'in_progress')}
                      className="px-2.5 py-1 rounded-lg border border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 text-[11px] font-semibold text-sky-200 cursor-pointer"
                    >
                      {t('feedback.replyAndProgressBtn', 'Ответить + В обработке')}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSaveReply(post, 'done')}
                      className="px-2.5 py-1 rounded-lg border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-[11px] font-semibold text-emerald-200 cursor-pointer"
                    >
                      {t('feedback.replyAndDoneBtn', 'Ответить + Готово')}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </article>
    );
  };

  const tabs = [
    {
      id: 'board',
      label: t('feedback.tabBoard', 'Доска отзывов'),
      icon: MessageSquare,
      count: boardPosts.length
    },
    {
      id: 'write',
      label: t('feedback.tabWrite', 'Написать'),
      icon: Send
    }
  ];
  if (isAdmin) {
    tabs.push({
      id: 'moderate',
      label: t('feedback.tabModerate', 'Модерация'),
      icon: ShieldCheck,
      count: modCounts.new,
      highlight: modCounts.new > 0
    });
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[9996] bg-black/82 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 font-serif"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ud-feedback-title"
    >
      <div className="ud-ornate ud-modal-polish bg-slate-950 border border-amber-500/45 rounded-2xl w-[96vw] max-w-4xl max-h-[90dvh] flex flex-col overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.92)]">
        {/* Header */}
        <header className="shrink-0 px-5 sm:px-6 py-4 border-b border-amber-500/25 flex items-start justify-between gap-3 bg-slate-950/70">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg border border-amber-400/45 bg-amber-500/15 flex items-center justify-center text-amber-300 shrink-0">
              {tab === 'moderate' ? (
                <Inbox className="w-4.5 h-4.5" />
              ) : (
                <MessageSquare className="w-4.5 h-4.5" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="ud-feedback-title"
                className="text-base sm:text-lg font-bold text-amber-200 tracking-wide truncate"
              >
                {tab === 'moderate'
                  ? t('feedback.adminTitle', 'Отзывы и модерация')
                  : t('feedback.title', 'Обратная связь')}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                {t(
                  'feedback.subtitle',
                  'Новые сообщения проверяются администратором, после чего публикуются на доске со статусом и ответом.'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-amber-500/25 bg-slate-950/70 hover:bg-slate-800 text-slate-300 hover:text-amber-200 transition-colors cursor-pointer shrink-0"
            aria-label={t('common.close', 'Закрыть')}
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Tab strip */}
        <div className="shrink-0 px-5 sm:px-6 py-2.5 border-b border-amber-500/15 bg-slate-950/55 flex flex-wrap items-center gap-2">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-amber-400/75 bg-amber-500/20 text-amber-100'
                    : 'border-amber-500/20 bg-slate-950/65 text-slate-300 hover:border-amber-400/45 hover:text-amber-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono leading-none ${
                      item.highlight
                        ? 'bg-amber-400 text-slate-950 font-extrabold'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {loadError && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-950/20 px-4 py-3 text-xs text-rose-200">
              {loadError}
            </div>
          )}

          {/* WRITE TAB */}
          {tab === 'write' && (
            <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl mx-auto">
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-amber-300/90">
                  {t('feedback.categoryLabel', 'Категория')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {FEEDBACK_CATEGORIES.map((c) => {
                    const Icon = CATEGORY_ICON_MAP[c.id] || MoreHorizontal;
                    const active = category === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCategory(c.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-amber-400/75 bg-amber-500/20 text-amber-100'
                            : 'border-slate-700/80 bg-slate-900/65 text-slate-300 hover:border-amber-400/45'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        {t(c.labelKey, c.fallback)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="ud-feedback-message"
                    className="text-xs font-bold uppercase tracking-wider text-amber-300/90"
                  >
                    {t('feedback.messageLabel', 'Ваше предложение или сообщение')}
                  </label>
                  <span className="text-[11px] font-mono text-slate-500">
                    {message.length} / {FEEDBACK_LIMITS.messageMax}
                  </span>
                </div>
                <textarea
                  id="ud-feedback-message"
                  rows={5}
                  maxLength={FEEDBACK_LIMITS.messageMax}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t(
                    'feedback.messagePlaceholder',
                    'Расскажите, что хотели бы увидеть, добавить или исправить на сайте...'
                  )}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-amber-500/30 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 resize-y"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ud-feedback-contact"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-300"
                >
                  <Lock className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
                  {t(
                    'feedback.contactInputLabel',
                    'Контакт для личного ответа (необязательно, виден только администратору)'
                  )}
                </label>
                <input
                  id="ud-feedback-contact"
                  type="text"
                  maxLength={FEEDBACK_LIMITS.contactMax}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder={t('feedback.contactPlaceholder', 'Telegram / Discord')}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-900/80 border border-slate-700/80 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="rounded-xl border border-amber-500/18 bg-slate-900/50 px-3.5 py-2.5 text-[11px] text-slate-400 leading-relaxed space-y-1">
                <div>
                  {t(
                    'feedback.privacyNote',
                    'После отправки ваше обращение видно только вам и администратору. Когда администратор проверит его и поставит статус, оно появится на общей доске отзывов.'
                  )}
                </div>
                <div className="text-slate-500">
                  {t('feedback.contextLabel', 'Контекст')}: {getFeedbackPageLabel(currentPageTab, t)} ·{' '}
                  {language.toUpperCase()}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="submit"
                  disabled={submitting || cooldownSec > 0}
                  className="px-5 py-2.5 rounded-xl bg-amber-500/22 hover:bg-amber-500/34 border border-amber-400/75 text-amber-100 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {cooldownSec > 0
                    ? t('feedback.cooldownBtn', 'Подождите {sec}с').replace(
                        '{sec}',
                        String(cooldownSec)
                      )
                    : t('feedback.submitBtn', 'Отправить отзыв')}
                </button>
              </div>
            </form>
          )}

          {/* PUBLIC BOARD TAB */}
          {tab === 'board' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'all', label: t('feedback.filterAll', 'Все') },
                    { id: 'in_progress', label: t('feedback.statusInProgress', 'В обработке') },
                    { id: 'done', label: t('feedback.statusDone', 'Готово') },
                    { id: 'cancelled', label: t('feedback.statusCancelled', 'Отменено') }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setBoardStatusFilter(opt.id)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                        boardStatusFilter === opt.id
                          ? 'border-amber-400/70 bg-amber-500/18 text-amber-100'
                          : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-amber-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setBoardCategoryFilter('all')}
                    className={`px-2 py-1 rounded-md border text-[10.5px] cursor-pointer ${
                      boardCategoryFilter === 'all'
                        ? 'border-amber-400/60 text-amber-200 bg-amber-500/10'
                        : 'border-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {t('feedback.filterAll', 'Все')}
                  </button>
                  {FEEDBACK_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setBoardCategoryFilter(c.id)}
                      className={`px-2 py-1 rounded-md border text-[10.5px] cursor-pointer ${
                        boardCategoryFilter === c.id
                          ? 'border-amber-400/60 text-amber-200 bg-amber-500/10'
                          : 'border-slate-800 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {t(c.labelKey, c.fallback)}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="py-12 flex items-center justify-center text-slate-400 gap-2 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                  <span>{t('common.loading', 'Загрузка...')}</span>
                </div>
              ) : filteredBoardPosts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-amber-500/25 bg-slate-950/40 px-4 py-10 text-center space-y-3">
                  <p className="text-xs sm:text-sm text-slate-400">
                    {t(
                      'feedback.emptyBoard',
                      'Здесь пока нет опубликованных отзывов. Поделитесь своей идеей первым!'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('write')}
                    className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/65 text-xs font-bold text-amber-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {t('feedback.tabWrite', 'Написать')}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredBoardPosts.map((post) => renderPostCard(post, 'board'))}
                </div>
              )}
            </div>
          )}

          {/* ADMIN MODERATION TAB */}
          {tab === 'moderate' && isAdmin && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'new', label: t('feedback.statusNew', 'На модерации'), count: modCounts.new },
                  {
                    id: 'in_progress',
                    label: t('feedback.statusInProgress', 'В обработке'),
                    count: modCounts.in_progress
                  },
                  { id: 'done', label: t('feedback.statusDone', 'Готово'), count: modCounts.done },
                  {
                    id: 'cancelled',
                    label: t('feedback.statusCancelled', 'Отменено'),
                    count: modCounts.cancelled
                  },
                  { id: 'all', label: t('feedback.filterAll', 'Все'), count: modCounts.all }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setModStatusFilter(opt.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                      modStatusFilter === opt.id
                        ? 'border-amber-400/75 bg-amber-500/20 text-amber-100'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-amber-200'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className="font-mono text-[10px] opacity-80">{opt.count}</span>
                  </button>
                ))}
              </div>

              {loading ? (
                <div className="py-12 flex items-center justify-center text-slate-400 gap-2 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                  <span>{t('common.loading', 'Загрузка...')}</span>
                </div>
              ) : filteredAdminPosts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-amber-500/20 bg-slate-950/40 px-4 py-10 text-center text-xs sm:text-sm text-slate-400">
                  {t('feedback.emptyModeration', 'В этой категории пока нет обращений.')}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredAdminPosts.map((post) => renderPostCard(post, 'moderate'))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
