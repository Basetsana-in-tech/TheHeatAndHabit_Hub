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
  const range = WEATHER_RANGES[weatherData?.weatherRangeId || 'warm'] || WEATHER_RANGES.warm;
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
    rangeId === 'storm' || rangeId === 'cold' || rangeId === 'wind_fire' ? rangeId : 'warm';
  const weatherTip = langSet
    ? langSet[templateKey](city)
    : `Thinking of you in ${city} today.`;

  if (extra) {
    const cleanExtra = extra.endsWith('.') || extra.endsWith('!') ? extra : `${extra}.`;
    if (tone === 'Short') {
      return `${greet} ${cleanExtra} ${langMeta.closing}`.trim();
    }
    return `${greet} ${cleanExtra} ${weatherTip} ${langMeta.closing}`.trim();
  }

  return `${greet} ${weatherTip} ${langMeta.closing}`.trim();
}

function buildEnglishDraft({ recipient, location, rangeId, temp, tone, extra }) {
  const city = (location || 'there').split(',')[0];
  const hello = recipient ? `Hello ${recipient},` : 'Hello,';

  const tipsByWeather = {
    heatwave: {
      Short: `Hot day in ${city}! Sip water often and stay in the shade from 12 to 4.`,
      Long: `I checked the weather in ${city} (${temp ? `${temp} degrees ` : ''}today) and wanted to check on you. Please drink water regularly and rest indoors or in the shade between 12 and 4.`,
    },
    storm: {
      Short: `Storm alert in ${city}. Stay indoors away from windows and flooded roads.`,
      Long: `I saw the storm warning for ${city} and wanted to check on you. Please stay safe inside away from windows and avoid any flooded roads.`,
    },
    wind_fire: {
      Short: `Strong winds in ${city} today. Secure loose items and stay clear of fires.`,
      Long: `Strong winds are blowing in ${city} today, so I am checking in. Please secure loose items outside and stay clear of open fires or power lines.`,
    },
    cold: {
      Short: `Very cold in ${city} today. Dress warmly and keep fresh air flowing with heaters.`,
      Long: `I saw how cold it is in ${city} today and thought of you. Please dress in warm layers and keep fresh air flowing if using a heater.`,
    },
    warm: {
      Short: `Warm and sunny in ${city}. Carry water and stay in the shade today.`,
      Long: `Thinking of you in ${city} today. It is warm and sunny, so please carry water and wear a hat if you go outside.`,
    },
  };

  const weatherSet = tipsByWeather[rangeId] || tipsByWeather.warm;
  const lengthKey = tone === 'Long' ? 'Long' : 'Short';
  const weatherCore = weatherSet[lengthKey];

  if (extra) {
    const cleanExtra = extra.endsWith('.') || extra.endsWith('!') ? extra : `${extra}.`;
    if (lengthKey === 'Short') {
      return `${hello} ${cleanExtra} (${city} weather: ${weatherCore})`.trim();
    }
    return `${hello} ${cleanExtra} ${weatherCore} Thinking of you.`.trim();
  }

  const signOff = lengthKey === 'Short' ? '' : ' Thinking of you.';
  return `${hello} ${weatherCore}${signOff}`.trim();
}
