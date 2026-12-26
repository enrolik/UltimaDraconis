import { KeyRound, Lock, Mail, User, X } from 'lucide-react';

export function AuthLoadingScreen() {
  return (
    <div className="min-h-screen font-serif bg-gradient-to-t from-slate-950 to-slate-900 text-slate-200 flex flex-col items-center justify-center p-4">
      <div className="w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center animate-pulse mb-3">
        <img
          src="/squad.png"
          alt="ULTIMA DRACONIS"
          className="w-full h-full object-contain drop-shadow-[0_0_24px_rgba(245,158,11,0.35)]"
        />
      </div>
      <p className="text-xs uppercase tracking-widest text-amber-400 font-bold text-center">
        Открываем врата ULTIMA DRACONIS...
      </p>
    </div>
  );
}

export default function AuthGate({
  googleFallbackOpen,
  setGoogleFallbackOpen,
  googleFallbackForm,
  setGoogleFallbackForm,
  authTab,
  setAuthTab,
  authForm,
  setAuthForm,
  authError,
  setAuthError,
  authLoading,
  onGoogleSignIn,
  onGoogleFallbackSubmit,
  onManualAuthSubmit
}) {
  return (
    <div className="ud-app-root h-[100dvh] font-serif bg-gradient-to-t from-slate-950 to-slate-900 text-slate-100 relative overflow-hidden flex items-center justify-center px-4 py-3 sm:py-5">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(245,158,11,0.14),_transparent_55%),radial-gradient(circle_at_bottom_right,_rgba(168,85,247,0.12),_transparent_50%)] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md max-h-full flex flex-col justify-center gap-3.5 sm:gap-4 px-2 sm:px-4">
        <div className="text-center flex flex-col items-center gap-1.5 sm:gap-2">
          <img
            src="/squad.png"
            alt="ULTIMA DRACONIS"
            className="h-28 sm:h-36 md:h-40 w-auto max-w-full object-contain drop-shadow-[0_10px_32px_rgba(0,0,0,0.75)]"
          />
          <h1 className="text-2xl sm:text-3xl font-serif font-extrabold tracking-wide text-amber-400 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
            ULTIMA DRACONIS
          </h1>
          <p className="text-[11px] sm:text-xs font-serif text-slate-400 leading-snug max-w-sm">
            Виртуальный стол D&D 5e: листы персонажей, бестиарий, хроника мира и тактические бои
          </p>
        </div>

        <div className="space-y-3">
          {!googleFallbackOpen ? (
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={authLoading}
              className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 font-bold text-sm flex items-center justify-center gap-3 shadow-lg transition-all"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-2.9 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.2 7.24 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.03 14.04c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.18H1.02C.37 7.47 0 8.93 0 10.48s.37 3.01 1.02 4.3l4.01-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.02 6.82l4.01 3.14c.98-2.94 3.73-5.21 6.97-5.21Z"
                />
              </svg>
              <span>Войти через Google аккаунт</span>
            </button>
          ) : (
            <form
              onSubmit={onGoogleFallbackSubmit}
              className="p-4 rounded-2xl bg-slate-950/35 border border-sky-500/40 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                  Аккаунт Google (режим предпросмотра)
                </span>
                <button
                  type="button"
                  onClick={() => setGoogleFallbackOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="email"
                required
                placeholder="Ваш Google Email (example@gmail.com)"
                value={googleFallbackForm.email}
                onChange={(e) =>
                  setGoogleFallbackForm({ ...googleFallbackForm, email: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
              />
              <input
                type="text"
                placeholder="Отображаемое имя (необязательно)"
                value={googleFallbackForm.displayName}
                onChange={(e) =>
                  setGoogleFallbackForm({ ...googleFallbackForm, displayName: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-900/5 backdrop-blur-xl border border-amber-200/35 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs shadow transition-all"
              >
                Продолжить с Google
              </button>
            </form>
          )}
        </div>

        <div className="relative flex items-center justify-center gap-3">
          <div className="border-t border-amber-500/20 flex-1" />
          <span className="font-serif text-[11px] uppercase tracking-wider text-slate-500 shrink-0">
            или
          </span>
          <div className="border-t border-amber-500/20 flex-1" />
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 bg-slate-950/60 p-1 rounded-xl border border-slate-800/80">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setAuthError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold border transition-all ${
                authTab === 'login'
                  ? 'bg-amber-500/20 border-amber-400 font-serif text-amber-300 shadow-sm'
                  : 'border-transparent text-slate-400 font-serif hover:text-slate-200'
              }`}
            >
              Вход
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setAuthError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold border transition-all ${
                authTab === 'register'
                  ? 'bg-amber-500/20 border-amber-400 font-serif text-amber-300 shadow-sm'
                  : 'border-transparent text-slate-400 font-serif hover:text-slate-200'
              }`}
            >
              Регистрация
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs leading-relaxed">
              {authError}
            </div>
          )}

          <form onSubmit={onManualAuthSubmit} className="space-y-2.5">
            {authTab === 'register' && (
              <div>
                <label className="text-[11px] text-slate-400 block mb-0.5">Ваше имя в игре</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Напр. Торин или Мастер Эльминстер"
                    value={authForm.displayName}
                    onChange={(e) => setAuthForm({ ...authForm, displayName: e.target.value })}
                    className="w-full font-serif pl-9 pr-3 py-2 rounded-xl bg-slate-950/75 border border-slate-800/90 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-[11px] text-slate-400 font-serif block mb-0.5">
                Электронная почта (Email)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="adventurer@example.com"
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950/75 border border-slate-800/90 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-0.5">Пароль</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Минимум 6 символов"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  className="font-serif w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950/75 border border-slate-800/90 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-60 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {authLoading
                  ? 'Подождите...'
                  : authTab === 'register'
                  ? 'Создать аккаунт и войти'
                  : 'Войти в мир'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
