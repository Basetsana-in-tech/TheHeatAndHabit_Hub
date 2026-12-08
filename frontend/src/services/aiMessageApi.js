import { SA_LANGUAGES, WEATHER_RANGES } from '../data/sawsData';
import { translateToSouthAfricanLanguage } from './translationApi';

/**
 * Generates a caring check-up message in the chosen South African language.
 * 1. Calls secure server-side /api/ai-message (keeps GEMINI_API_KEY hidden on server)
 * 2. Falls back cleanly to a smart SA draft + translation API
 */
export async function generateAiCheckupMessage({
  recipientName = '',
  senderName = '',
  location = 'South Africa',
  weatherData,
  language = 'English',
  tone = 'Short',
  extraNote = '',
}) {
  const range = WEATHER_RANGES[weatherData?.weatherRangeId || 'normal'] || WEATHER_RANGES.normal;
  const recipient = recipientName.trim();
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
        weatherLabel: range.badge || range.label,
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

  if (translated.source.includes('could not translate offline')) {
    let translatedNote = extra;
    if (extra) {
      const noteRes = await translateToSouthAfricanLanguage(extra, language);
      if (!noteRes.source.includes('could not translate offline')) {
        translatedNote = noteRes.text;
      }
    }
    const nativeText = buildNativeOfflineFallback({
      langMeta,
      recipient,
      location,
      rangeId: range.id,
      tone,
      extra: translatedNote,
    });
    return { text: nativeText, source: `Built-in ${language} phrase` };
  }

  return translated;
}

const NATIVE_TEMPLATES = {
  xh: {
    storm: (c) => `Kukho imvula enkulu e${c} namhlanje. Hlala endlwini ukhuseleke.`,
    cold: (c) => `Kuyabanda e${c} namhlanje. Nxiba impahla efudumeleyo uze uphumle endlwini.`,
    wind_fire: (c) => `Umoya uvuthuza kakhulu e${c} namhlanje. Lumka ungabi kufutshane nomlilo.`,
    warm: (c) => `Kushushu e${c} namhlanje. Nceda usele amanzi rhoqo uphumle emthunzini.`,
  },
  zu: {
    storm: (c) => `Kunesiphepho e${c} namuhla. Sicela uhlale endlini uphephe.`,
    cold: (c) => `Kuyabanda e${c} namuhla. Gqoka okufudumele uhlale endlini.`,
    wind_fire: (c) => `Kunomoya omkhulu e${c} namuhla. Qaphela umlilo nezinto ezingaphephuka.`,
    warm: (c) => `Kuyashisa e${c} namuhla. Sicela uphuze amanzi njalo uphumule emthunzini.`,
  },
  st: {
    storm: (c) => `Ho na le sefefo le pula e matla ${c} kajeno. Ka kopo dula ka tlung o bolokehe.`,
    cold: (c) => `Ho bata haholo ${c} kajeno. Apara tse futhumetseng o dule o futhumetse.`,
    wind_fire: (c) => `Moya o matla o a foka ${c} kajeno. Hlokomela mollo le dithole.`,
    warm: (c) => `Ho chesa ${c} kajeno. Ka kopo nwa metsi hangata mme o phomole moriting.`,
  },
  tn: {
    storm: (c) => `Go na le pula e tona le sefefo kwa ${c} gompieno. Tsweetswee nna mo teng ga ntlo.`,
    cold: (c) => `Go tsididi kwa ${c} gompieno. Apesa diaparo tse di bothitho o bolokege.`,
    wind_fire: (c) => `Phefo e maatla e a foka kwa ${c} gompieno. Tlhokomela molelo mo ntle.`,
    warm: (c) => `Go mogote kwa ${c} gompieno. Tsweetswee nwa metsi kgapetsakgapetsa o ikhutse mo moriting.`,
  },
  af: {
    storm: (c) => `Daar is swaar reën en storms in ${c} vandag. Bly asseblief veilig binnenshuis.`,
    cold: (c) => `Dit is baie koud in ${c} vandag. Trek warm aan en bly veilig binnenshuis.`,
    wind_fire: (c) => `Sterk wind waai vandag in ${c}. Beveilig los goed en bly weg van oop vure.`,
    warm: (c) => `Dit is warm in ${c} vandag. Drink asseblief gereeld water en rus in die koelte.`,
  },
  nso: {
    storm: (c) => `Go na le pula ye kgolo le ledimo kua ${c} lehono. Hle dula ka ntlong o bolokege.`,
    cold: (c) => `Go tonya kudu kua ${c} lehono. Apara tše di ruthetšego o dule o bolokegile.`,
    wind_fire: (c) => `Phefo ye maatla e a foka kua ${c} lehono. Hlokomela mollo ka ntle.`,
    warm: (c) => `Go a fiša kua ${c} lehono. Hle nwa meetse gantši gomme o khutše moriting.`,
  },
  ts: {
    storm: (c) => `Ku na ni mpfula leyikulu e${c} namuntlha. Ndzi kombela u tshama endlwini u hlayiseka.`,
    cold: (c) => `Ka titimela e${c} namuntlha. Ambala swiambalo leswi kufumelaka u hlayiseka.`,
    wind_fire: (c) => `Moya wa hunga swinene e${c} namuntlha. Tivonele eka ndzilo handle.`,
    warm: (c) => `Ka hisa e${c} namuntlha. Ndzi kombela u nwa mati minkarhi hinkwayo u wisa endzhutini.`,
  },
  ve: {
    storm: (c) => `Hu na mvula khulu ngei ${c} ṋamusi. Ndi khou humbela uri ni dzule nḓuni ni tsireledzee.`,
    cold: (c) => `Hu a rothola ngei ${c} ṋamusi. Ambarani zwi futhumelaho ni dzule ni tshi tsireledzea.`,
    wind_fire: (c) => `Hu na muya muhulu ngei ${c} ṋamusi. Thanielani mulilo nnḓa.`,
    warm: (c) => `Hu a fhisa ngei ${c} ṋamusi. Ndi khou humbela uri ni nwe maḓi tshifhinga tshoṱhe ni awele murunzini.`,
  },
  ss: {
    storm: (c) => `Kunemvula lenkhulu e${c} lamuhla. Sicela uhlale endlini uphephe.`,
    cold: (c) => `Kuyabanda e${c} lamuhla. Gcoka lokufutfumele uhlale uphephile.`,
    wind_fire: (c) => `Kunemoya lomkhulu e${c} lamuhla. Caphela umlilo ngaphandle.`,
    warm: (c) => `Kuyashisa e${c} lamuhla. Sicela unatse emanti njalo uphumule emtfuntini.`,
  },
  nr: {
    storm: (c) => `Kunezulu elikhulu e${c} namhlanjesi. Ngibawa uhlale ngendlini uvikeleke.`,
    cold: (c) => `Kuyakhaza e${c} namhlanjesi. Yembatha okufuthumalako uhlale uvikelekile.`,
    wind_fire: (c) => `Kunomoya omkhulu e${c} namhlanjesi. Yelela umlilo ngaphandle.`,
    warm: (c) => `Kuyatjhisa e${c} namhlanjesi. Ngibawa usele amanzi qobe uphumule emthunzini.`,
  },
};

function buildNativeOfflineFallback({ langMeta, recipient, location, rangeId, tone, extra }) {
  const city = (location || 'there').split(',')[0];
  const greet = recipient ? `${langMeta.greeting} ${recipient},` : `${langMeta.greeting},`;
  const langSet = NATIVE_TEMPLATES[langMeta.code];
  const templateKey =
    rangeId === 'flood_emergency' || rangeId === 'storm_alert'
      ? 'storm'
      : rangeId === 'cold' || rangeId === 'wind_fire'
      ? rangeId
      : rangeId === 'heat_watch' || rangeId === 'heat_alert' || rangeId === 'heat_emergency'
      ? 'warm'
      : null;
  const weatherTip = langSet && templateKey ? langSet[templateKey](city) : '';

  if (extra) {
    const cleanExtra = extra.endsWith('.') || extra.endsWith('!') ? extra : `${extra}.`;
    if (tone === 'Short' || !weatherTip) {
      return `${greet} ${cleanExtra} ${langMeta.closing}`.trim();
    }
    return `${greet} ${cleanExtra} ${weatherTip} ${langMeta.closing}`.trim();
  }

  return `${greet}${weatherTip ? ` ${weatherTip}` : ''} ${langMeta.closing}`.trim();
}

function buildEnglishDraft({ recipient, location, rangeId, temp, tone, extra }) {
  const city = (location || 'there').split(',')[0];
  const hello = recipient ? `Hello ${recipient},` : 'Hello,';

  const tipsByWeather = {
    normal: {
      Short: `Just checking how your day in ${city} is going${temp ? ` (${temp}°)` : ''}. Keep water nearby if you head out.`,
      Long: `I checked the forecast for ${city}${temp ? ` (${temp}° today)` : ''} and everything looks calm and comfortable. Just checking in on you — keep some water with you if you spend time in the sun today.`,
    },
    heat_watch: {
      Short: `It is hot in ${city} today. Please stay out of direct sun and drink plenty of water.`,
      Long: `It looks hot in ${city} today (${temp ? `around ${temp}°` : '31–32°'}), which can build up indoors too. Please drink water regularly, keep shaded windows open, and check on elders or little ones.`,
    },
    heat_alert: {
      Short: `There is high heat in ${city} (${temp || '33+'}°). Please rest in the shade and drink plenty of water.`,
      Long: `I saw a heat alert for ${city}${temp ? ` (${temp}°)` : ''}. Please skip heavy midday sun between 11am and 3pm, rest in the shade, drink lots of water, and store medicines somewhere cool below 25°C.`,
    },
    heat_emergency: {
      Short: `Extreme heat is hitting ${city} (${temp || '35+'}°). Please stay indoors in a cool shaded room and drink plenty of water.`,
      Long: `Temperatures in ${city} are reaching dangerous levels today${temp ? ` (${temp}°)` : ''}. Please stay indoors in shade or air-conditioned spaces, pause midday chores, drink plenty of water, and call 112 or 10177 if anyone feels dizzy or unwell.`,
    },
    rain_watch: {
      Short: `Showers possible in ${city} today. Take an umbrella and take care on wet roads.`,
      Long: `There are some showers forecast in ${city} today, nothing severe. Please pack an umbrella, slow down on slick roads, and step indoors if any thunder rumbles.`,
    },
    storm_alert: {
      Short: `Heavy thunderstorms forecast in ${city}. Stay inside away from underpasses and power lines.`,
      Long: `There is a heavy storm alert for ${city} today. Please finish travel early, keep clear of low-lying roads and streams, and keep your phone charged in case the power trips.`,
    },
    flood_emergency: {
      Short: `Severe rain and flash flood risk in ${city}! Please stay safely indoors and avoid flooded roads.`,
      Long: `I saw a severe flood warning for ${city} and wanted to make sure you are safe inside. Please avoid crossing any flooded roads or bridges, keep torches handy, and call 112 or 10177 if you need help.`,
    },
    wind_fire: {
      Short: `Strong gusts in ${city} today. Secure loose items outside and stay clear of fires.`,
      Long: `Strong winds are blowing in ${city} today, so I am checking in. Please secure loose items outside and stay clear of open fires or fallen power lines.`,
    },
    cold: {
      Short: `Cold drop in ${city} today. Dress in warm layers and crack a window if using a heater.`,
      Long: `I saw how chilly it is in ${city} today and thought of you. Please layer up warmly and keep fresh air flowing if using any gas, paraffin, or coal heater.`,
    },
  };

  const weatherSet = tipsByWeather[rangeId] || tipsByWeather.normal;
  const lengthKey = tone === 'Long' ? 'Long' : 'Short';
  const weatherCore = weatherSet[lengthKey];

  if (extra) {
    const cleanExtra =
      extra.endsWith('.') || extra.endsWith('!') || extra.endsWith('?') ? extra : `${extra}.`;
    if (lengthKey === 'Short') {
      return `${hello} ${cleanExtra} ${weatherCore}`.trim();
    }
    return `${hello} ${cleanExtra} ${weatherCore} Thinking of you.`.trim();
  }

  const signOff = lengthKey === 'Short' ? '' : ' Thinking of you.';
  return `${hello} ${weatherCore}${signOff}`.trim();
}
