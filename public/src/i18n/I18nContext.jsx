import { useCallback, useEffect, useMemo, useState } from 'react';
import { normalizeLanguage, translate } from './translations.js';
import { I18nContext } from './useI18n.js';

const STORAGE_KEY = 'ultima_draconis_lang';

function readStoredLanguage() {
  try {
    return normalizeLanguage(window.localStorage?.getItem(STORAGE_KEY));
  } catch {
    return 'ru';
  }
}

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(readStoredLanguage);

  const setLanguage = useCallback((nextLang) => {
    const safe = normalizeLanguage(nextLang);
    setLanguageState(safe);
    try {
      window.localStorage?.setItem(STORAGE_KEY, safe);
    } catch {}
    if (typeof document !== 'undefined') {
      document.documentElement.lang = safe;
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const t = useCallback((key, fallback) => translate(language, key, fallback), [language]);

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
