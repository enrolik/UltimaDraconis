import { createContext, useContext } from 'react';

export const I18nContext = createContext({
  language: 'ru',
  setLanguage: () => {},
  t: (key, fallback) => fallback || key
});

export function useI18n() {
  return useContext(I18nContext);
}
