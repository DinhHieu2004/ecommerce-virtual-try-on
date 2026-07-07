import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enLocales from './locales/en/translation.json';
import viLocales from './locales/vi/translation.json';

const resources = {
  en: {
    translation: enLocales,
  },
  vi: {
    translation: viLocales,
  },
};

i18n.use(initReactI18next).init({
  resources,
  lng: localStorage.getItem('lang') || 'vi',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

i18n.on('languageChanged', (language) => {
  localStorage.setItem('lang', language);
});

export default i18n;

