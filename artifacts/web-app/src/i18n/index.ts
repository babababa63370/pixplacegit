import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import fr from './locales/fr.json';
import en from './locales/en.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      fr: { translation: fr },
      en: { translation: en },
    },
    fallbackLng: 'fr',
    interpolation: {
      escapeValue: false,
    },
  });

export async function loadDynamicTranslations(): Promise<void> {
  try {
    const statusRes = await fetch('/api/i18n/status');
    if (!statusRes.ok) return;
    const { dynamic } = await statusRes.json() as { dynamic: boolean };
    if (!dynamic) return;

    const [frRes, enRes] = await Promise.all([
      fetch('/api/i18n/fr'),
      fetch('/api/i18n/en'),
    ]);
    if (frRes.ok) {
      const frOverrides = await frRes.json() as Record<string, string>;
      if (Object.keys(frOverrides).length > 0) {
        i18n.addResourceBundle('fr', 'translation', frOverrides, true, true);
      }
    }
    if (enRes.ok) {
      const enOverrides = await enRes.json() as Record<string, string>;
      if (Object.keys(enOverrides).length > 0) {
        i18n.addResourceBundle('en', 'translation', enOverrides, true, true);
      }
    }
    await i18n.changeLanguage(i18n.language);
  } catch {
    // fail silently — static JSON is the fallback
  }
}

export default i18n;
