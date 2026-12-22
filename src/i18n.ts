import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import en from "./locales/en.json";
import ee from "./locales/ee.json";
import ru from "./locales/ru.json";

const applyHtmlLang = (lng: string) => {
  const code = lng.split("-")[0];
  document.documentElement.lang = code === "ee" ? "et" : code;
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ee: { translation: ee },
      ru: { translation: ru },
    },
    fallbackLng: "en",
    supportedLngs: ["en", "ee", "ru"],
    load: "languageOnly",
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "navigator", "htmlTag", "path", "subdomain"],
      caches: ["localStorage"],
    },
  });

applyHtmlLang(i18n.language);
i18n.on("languageChanged", applyHtmlLang);

export default i18n;
