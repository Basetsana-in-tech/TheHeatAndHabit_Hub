import { SA_LANGUAGES } from '../data/sawsData';

/**
 * Translates English text into the chosen South African language.
 * 1. Calls our server-side /api/translate endpoint (keeps Google Translate / Gemini keys hidden on server)
 * 2. Falls back cleanly to MyMemory free CORS API for local dev without serverless backend
 */
export async function translateToSouthAfricanLanguage(text, targetLanguageName) {
  const cleanText = (text || '').trim();
  if (!cleanText) return { text: '', source: '' };

  const langMeta =
    SA_LANGUAGES.find((l) => l.name === targetLanguageName) || SA_LANGUAGES[1];

  if (langMeta.code === 'en') {
    return { text: cleanText, source: 'English' };
  }

  // 1. Secure server-side proxy (/api/translate on Vercel)
  try {
    const apiRes = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: cleanText,
        targetLanguage: langMeta.name,
      }),
    });
    if (apiRes.ok) {
      const data = await apiRes.json();
      if (data?.text) {
        return { text: data.text, source: data.source || `Translated (${langMeta.name})` };
      }
    }
  } catch {
    // Fall through cleanly when running plain Vite dev without /api/
  }

  // 2. Zero-key MyMemory CORS Translation API fallback
  try {
    const safeForTranslation = cleanText.replace(/(\d+)°/g, '$1 degrees');
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(safeForTranslation)}&langpair=en|${encodeURIComponent(langMeta.code)}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const translated = data?.responseData?.translatedText?.trim();
      const isValid =
        data?.responseStatus === 200 &&
        translated &&
        !translated.toUpperCase().includes('INVALID TARGET LANGUAGE') &&
        !translated.toUpperCase().includes('MYMEMORY WARNING') &&
        translated.toLowerCase() !== safeForTranslation.toLowerCase();

      if (isValid) {
        return { text: translated, source: `MyMemory Translation API (${langMeta.name})` };
      }
    }
  } catch {
    // Offline fallback below
  }

  return { text: cleanText, source: `${langMeta.name} (could not translate offline)` };
}
