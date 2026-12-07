import { SA_LANGUAGES, WEATHER_RANGES } from '../data/sawsData';
import { translateToSouthAfricanLanguage } from './translationApi';

/**
 * Generates a caring check-up message in the chosen South African language.
 * 1. Calls secure server-side /api/ai-message (keeps GEMINI_API_KEY hidden on server)
 * 2. Falls back cleanly to a smart SA draft + translation API
 */
export async function generateAiCheckupMessage({
  recipientName = 'Friend',
  senderName = '',
  location = 'South Africa',
  weatherData,
  language = 'English',
  tone = 'Warm',
  extraNote = '',
}) {
  const range = WEATHER_RANGES[weatherData?.weatherRangeId || 'warm'] || WEATHER_RANGES.warm;
  const recipient = recipientName.trim() || 'Friend';
  const extra = extraNote.trim();

  // 1. Secure server-side AI proxy (/api/ai-message)
  try {
    const res = await fetch('/api/ai-message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipientName: recipient,
        senderName,
        location,
        weatherLabel: range.label,
        weatherDetail: weatherData?.detailLine || range.precautionLine,
        precaution: range.precautionLine,
        language,
        tone,
        extraNote: extra,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.text) {
        return { text: data.text, source: data.source || `AI (${language})` };
      }
    }
  } catch {
    // Fall through cleanly when running locally without /api/
  }

  // 2. Smart English draft + automatic translation into picked language
  const englishDraft = buildEnglishDraft({
    recipient,
    location,
    rangeId: range.id,
    temp: weatherData?.peakTemp ?? weatherData?.temp,
    tone,
    extra,
  });

  const langMeta = SA_LANGUAGES.find((l) => l.name === language) || SA_LANGUAGES[1];
  if (langMeta.code === 'en') {
    return { text: englishDraft, source: 'Smart SA Draft (English)' };
  }

  const translated = await translateToSouthAfricanLanguage(englishDraft, language);

  if (translated.source.includes('offline fallback')) {
    const nativeText = buildNativeOfflineFallback({
      langMeta,
      recipient,
      location,
      rangeId: range.id,
      extra,
    });
    return { text: nativeText, source: `Built-in ${language} phrase` };
  }

  return translated;
}

function buildNativeOfflineFallback({ langMeta, recipient, location, rangeId, extra }) {
  const city = (location || 'there').split(',')[0];
  const extraPart = extra ? ` ${extra}` : '';
  if (langMeta.code === 'xh') {
    const tip =
      rangeId === 'storm'
        ? `Kukho imvula enkulu e${city} namhlanje. Hlala endlwini ukhuseleke.`
        : `Kushushu kakhulu e${city} namhlanje. Nceda usele amanzi rhoqo uphumle emthunzini.`;
    return `Molo ${recipient}, ${tip}${extraPart} ${langMeta.closing}`.trim();
  }
  if (langMeta.code === 'zu') {
    const tip =
      rangeId === 'storm'
        ? `Kunesiphepho e${city} namuhla. Hlala endlini uphephe.`
        : `Kuyashisa kakhulu e${city} namuhla. Sicela uphuze amanzi njalo uphumule emthunzini.`;
    return `Sawubona ${recipient}, ${tip}${extraPart} ${langMeta.closing}`.trim();
  }
  if (langMeta.code === 'af') {
    const tip =
      rangeId === 'storm'
        ? `Daar is swaar reën in ${city} vandag. Bly asseblief veilig binnenshuis.`
        : `Dit is baie warm in ${city} vandag. Drink asseblief gereeld water en rus in die koelte.`;
    return `Hallo ${recipient}, ${tip}${extraPart} ${langMeta.closing}`.trim();
  }
  return `${langMeta.greeting} ${recipient}, thinking of you in ${city} today.${extraPart} ${langMeta.closing}`.trim();
}

function buildEnglishDraft({ recipient, location, rangeId, temp, tone, extra }) {
  const city = (location || 'there').split(',')[0];

  const tipsByWeather = {
    heatwave: {
      Warm: `Hello ${recipient}, I saw the weather in ${city} (${temp ? `${temp} degrees ` : ''}today) and I was thinking of you. Please sip water every hour and rest in the coolest room from 12 to 4.`,
      Short: `Hello ${recipient}, hot day in ${city}! Sip water often and stay in the shade from 12 to 4.`,
    },
    storm: {
      Warm: `Hello ${recipient}, I saw the storm warning for ${city} and wanted to check on you. Please stay indoors away from windows and avoid any flooded roads.`,
      Short: `Hello ${recipient}, storm alert in ${city}. Stay inside away from windows and avoid flooded roads.`,
    },
    wind_fire: {
      Warm: `Hello ${recipient}, strong winds are blowing in ${city} today, so I am checking in. Please secure loose items outside and stay clear of open fires or power lines.`,
      Short: `Hello ${recipient}, very windy in ${city}. Secure loose items and avoid open fires today.`,
    },
    cold: {
      Warm: `Hello ${recipient}, I saw how cold it is in ${city} today and thought of you. Please dress in warm layers and keep fresh air flowing if using a heater.`,
      Short: `Hello ${recipient}, cold snap in ${city}! Dress in layers and keep fresh air flowing with heaters.`,
    },
    warm: {
      Warm: `Hello ${recipient}, thinking of you in ${city} today. It is warm and sunny, so please carry water and wear a hat if you go outside.`,
      Short: `Hello ${recipient}, warm and sunny in ${city}. Carry water and stay in the shade today.`,
    },
  };

  const weatherSet = tipsByWeather[rangeId] || tipsByWeather.warm;
  const core = weatherSet[tone] || weatherSet.Warm;
  const extraPart = extra ? ` ${extra.endsWith('.') || extra.endsWith('!') ? extra : `${extra}.`}` : '';
  const signOff = tone === 'Short' ? '' : ' Thinking of you.';

  return `${core}${extraPart}${signOff}`.trim();
}
