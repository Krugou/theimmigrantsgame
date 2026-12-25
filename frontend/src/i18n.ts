'use client';

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enTranslations from './locales/en/translation.json';
import fiTranslations from './locales/fi/translation.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    debug: false,
    resources: {
      en: {
        translation: enTranslations,
      },
      fi: {
        translation: fiTranslations,
      },
    },
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false, // React already inherently protects against XSS
    },
  });

// screen readers pick their voice from the page language
if (typeof document !== 'undefined') {
  const setPageLanguage = (language: string) => {
    document.documentElement.lang = language.split('-')[0];
  };
  setPageLanguage(i18n.language || 'en');
  i18n.on('languageChanged', setPageLanguage);
}

export default i18n;
