import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en/translation.json";
import vi from "./locales/vi/translation.json";

const resources = {
  en: {
    translation: en,
  },
  vi: {
    translation: vi,
  },
};

const LANG_STORAGE_KEY = "lang";
const supportedLanguages = ["en", "vi"] as const;
type SupportedLanguage = (typeof supportedLanguages)[number];

const getInitialLanguage = () => {
  const savedLanguage = localStorage.getItem(LANG_STORAGE_KEY);
  return supportedLanguages.includes(savedLanguage as SupportedLanguage) ? (savedLanguage as SupportedLanguage) : "vi";
};

i18n.use(initReactI18next).init({
  resources,
  lng: getInitialLanguage(),
  fallbackLng: "en",
  supportedLngs: supportedLanguages,
  load: "languageOnly",
  cleanCode: true,
  interpolation: {
    escapeValue: false,
  },
});

i18n.on("languageChanged", (language) => {
  const normalizedLanguage = supportedLanguages.includes(language as SupportedLanguage) ? (language as SupportedLanguage) : "vi";
  localStorage.setItem(LANG_STORAGE_KEY, normalizedLanguage);
  document.documentElement.lang = normalizedLanguage;
});

document.documentElement.lang = i18n.language;

export default i18n;
