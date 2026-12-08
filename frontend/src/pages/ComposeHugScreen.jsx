import { useState } from 'react';
import {
  ChevronLeft,
  Sparkles,
  ArrowRight,
  Loader2,
  Heart,
  Copy,
  Check,
  ExternalLink,
  Share2,
  Thermometer,
  Wind,
  Droplets,
  CloudRain,
  ShieldCheck,
} from 'lucide-react';
import { SA_LANGUAGES, WEATHER_RANGES } from '../data/sawsData';
import { generateAiCheckupMessage } from '../services/aiMessageApi';
import { translateToSouthAfricanLanguage } from '../services/translationApi';
import { saveHugMessage } from '../services/hugStorage';
import '../styles/ComposeHugScreen.css';

const TONES = ['Short', 'Long'];

export default function ComposeHugScreen({
  weatherData,
  initialSenderName,
  onBack,
  onSavedHug,
  onPreviewHug,
}) {
  const rangeId = weatherData?.weatherRangeId || 'normal';
  const range = WEATHER_RANGES[rangeId] || WEATHER_RANGES.normal;
  const alertLevel = weatherData?.alertLevel || range.alertLevel || 'green';
  const adviceSteps = weatherData?.adviceSteps?.length
    ? weatherData.adviceSteps
    : range.adviceSteps || [];

  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState(initialSenderName || '');
  const [language, setLanguage] = useState('isiXhosa');
  const [extraNote, setExtraNote] = useState('');
  const [tone, setTone] = useState('Short');
  const [message, setMessage] = useState('');
  const [generating, setGenerating] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState('');
  const [aiSource, setAiSource] = useState('');
  const [savedResult, setSavedResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleWriteIt = async () => {
    setGenerating(true);
    setSavedResult(null);
    const res = await generateAiCheckupMessage({
      recipientName,
      senderName,
      location: weatherData?.cityName || 'Centurion, Gauteng',
      weatherData,
      language,
      tone,
      extraNote,
    });
    setMessage(res.text);
    setAiSource(res.source);
    setGenerating(false);
  };

  const handleLanguageChange = async (nextLang) => {
    setLanguage(nextLang);
    const currentMsg = message.trim();
    const note = extraNote.trim();
    if (!currentMsg && !note) return;

    setTranslating(true);
    setSavedResult(null);
    if (currentMsg) {
      // Re-generate or translate cleanly into the newly picked language
      const res = aiSource
        ? await generateAiCheckupMessage({
            recipientName,
            senderName,
            location: weatherData?.cityName || 'Centurion, Gauteng',
            weatherData,
            language: nextLang,
            tone,
            extraNote,
          })
        : await translateToSouthAfricanLanguage(currentMsg, nextLang);
      setMessage(res.text);
      setAiSource(res.source);
    }
    setTranslating(false);
  };

  const handleSendHugLink = async (e) => {
    e.preventDefault();
    const cleanSender = senderName.trim();
    const cleanRecipient = recipientName.trim();
    if (!cleanSender || !cleanRecipient) {
      setNameError('Please enter both From and To names.');
      return;
    }
    setNameError('');

    let finalMsg = message.trim();
    if (!finalMsg) {
      setGenerating(true);
      const res = await generateAiCheckupMessage({
        recipientName,
        senderName,
        location: weatherData?.cityName || 'Centurion, Gauteng',
        weatherData,
        language,
        tone,
        extraNote,
      });
      finalMsg = res.text;
      setMessage(finalMsg);
      setGenerating(false);
    }

    setSaving(true);
    const saved = await saveHugMessage({
      senderName: cleanSender,
      recipientName: cleanRecipient,
      location: weatherData?.cityName || 'Centurion, Gauteng',
      weatherBadge: weatherData?.badge || range.badge,
      weatherSummary: weatherData?.detailLine || range.precautionLine,
      language,
      tone,
      message: finalMsg,
    });
    setSaving(false);
    setSavedResult(saved);
    onSavedHug(saved.record, cleanSender);
  };

  const handleCopy = async () => {
    if (!savedResult?.shareUrl) return;
    try {
      await navigator.clipboard.writeText(savedResult.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleWhatsAppShare = () => {
    if (!savedResult?.shareUrl) return;
    const text = `I sent you a Weather Pal message on TheHeatAndHabit: ${savedResult.shareUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="hug-shell">
      <div className="hug-container">
        <header className="compose-header">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to location"
            className="compose-back-btn"
          >
            <ChevronLeft size={19} />
          </button>
          <span className="compose-city-name">
            {weatherData?.cityName || 'Centurion, Gauteng'}
          </span>
        </header>

        <section className={`weather-banner weather-banner--${rangeId} weather-level--${alertLevel}`}>
          <div className="weather-banner__top">
            <span className={`weather-banner__badge weather-badge--${alertLevel}`}>
              {weatherData?.badge || range.badge}
            </span>
            {weatherData?.peakHourLabel && (
              <span className="weather-banner__high">
                Peak {weatherData.peakHourLabel}
              </span>
            )}
          </div>

          <div className="weather-dash__hero">
            <div className="weather-dash__temp-wrap">
              <span className="weather-dash__temp">
                {typeof weatherData?.temp === 'number' ? `${weatherData.temp}°` : '--'}
              </span>
              <div>
                <p className="weather-dash__condition">
                  {weatherData?.conditionText || range.label}
                </p>
                {typeof weatherData?.peakTemp === 'number' && (
                  <p className="weather-dash__hl">
                    H {weatherData.peakTemp}° · L {weatherData?.minTemp ?? weatherData.peakTemp}°
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="weather-dash__metrics">
            <div className="weather-metric">
              <span className="weather-metric__label">
                <Thermometer size={12} /> High / Low
              </span>
              <span className="weather-metric__val">
                {typeof weatherData?.peakTemp === 'number'
                  ? `${weatherData.peakTemp}° / ${weatherData?.minTemp ?? weatherData.peakTemp}°`
                  : '--'}
              </span>
            </div>
            <div className="weather-metric">
              <span className="weather-metric__label">
                <Wind size={12} /> Wind
              </span>
              <span className="weather-metric__val">
                {typeof weatherData?.windKmh === 'number' ? `${weatherData.windKmh} km/h` : '--'}
              </span>
            </div>
            <div className="weather-metric">
              <span className="weather-metric__label">
                <Droplets size={12} /> Humidity
              </span>
              <span className="weather-metric__val">
                {typeof weatherData?.humidity === 'number' ? `${weatherData.humidity}%` : '--'}
              </span>
            </div>
            <div className="weather-metric">
              <span className="weather-metric__label">
                <CloudRain size={12} /> Rain (12h)
              </span>
              <span className="weather-metric__val">
                {typeof weatherData?.rainMm === 'number'
                  ? `${weatherData.rainMm} mm (${weatherData?.rainPct ?? 0}%)`
                  : `${weatherData?.rainPct ?? 0}%`}
              </span>
            </div>
          </div>

          <div className="weather-dash__advice">
            <p className="weather-dash__advice-head">
              <ShieldCheck size={14} /> {weatherData?.headline || range.headline}
            </p>
            {adviceSteps.length > 0 && (
              <ul className="weather-dash__advice-list">
                {adviceSteps.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            )}
          </div>

          <p className="weather-banner__source">
            {weatherData?.sourceLabel || 'Live forecast'} · readings can vary 1–2°C locally
          </p>
        </section>

        <form onSubmit={handleSendHugLink} className="compose-form">
          <div>
            <div className="compose-names-grid">
              <div className="compose-name-field">
                <label htmlFor="sender-name" className="compose-name-label">
                  From <span className="compose-required-mark">*</span>
                </label>
                <input
                  id="sender-name"
                  type="text"
                  required
                  aria-label="Your name"
                  className={`compose-name-box-input ${nameError && !senderName.trim() ? 'compose-name-box-input--error' : ''}`}
                  value={senderName}
                  onChange={(e) => {
                    setSenderName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  placeholder="Your name"
                  maxLength={28}
                />
              </div>

              <div className="compose-name-field">
                <label htmlFor="recipient-name" className="compose-name-label">
                  To <span className="compose-required-mark">*</span>
                </label>
                <input
                  id="recipient-name"
                  type="text"
                  required
                  aria-label="Recipient name"
                  className={`compose-name-box-input ${nameError && !recipientName.trim() ? 'compose-name-box-input--error' : ''}`}
                  value={recipientName}
                  onChange={(e) => {
                    setRecipientName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  placeholder="Recipient name"
                  maxLength={28}
                />
              </div>
            </div>
            {nameError && <p className="compose-name-error">{nameError}</p>}
          </div>

          <div className="compose-name-field">
            <label htmlFor="lang-select" className="compose-name-label">
              Write it in
            </label>
            <select
              id="lang-select"
              className="compose-lang-select"
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
            >
              {SA_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div className="compose-ai-card">
            <div className="compose-ai-card__top">
              <span className="compose-ai-hint">
                <Sparkles size={13} color="#1E6B47" className="compose-ai-hint__icon" />
                AI message helper
              </span>
              <div className="compose-tones">
                {TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`chip-pill compose-tone-chip ${tone === t ? 'active' : ''}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="compose-note-box">
              <input
                type="text"
                aria-label="Write anything for AI to turn into a message"
                className="compose-extra-input"
                value={extraNote}
                onChange={(e) => setExtraNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleWriteIt();
                  }
                }}
                placeholder="Write anything..."
                maxLength={140}
              />
              <button
                type="button"
                onClick={handleWriteIt}
                disabled={generating || translating}
                aria-label="Turn note into message"
                title="Write message"
                className="btn-forest-green compose-note-btn"
              >
                {generating || translating ? (
                  <Loader2 size={16} className="spin" />
                ) : (
                  <ArrowRight size={17} />
                )}
              </button>
            </div>
          </div>

          <div className="compose-message-block">
            <label htmlFor="compose-message-text" className="compose-name-label">
              Your message
            </label>
            <textarea
              id="compose-message-text"
              rows={5}
              className="compose-textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a message, or draft from a note above"
              maxLength={400}
            />
            {aiSource && <p className="compose-ai-source">{aiSource} · edit anytime</p>}
          </div>

          <button
            type="submit"
            disabled={saving || generating || translating}
            className="btn-forest-dark compose-submit-btn"
          >
            <Heart size={18} />
            {saving ? 'Creating link...' : 'Send Weather Pal message link'}
          </button>
        </form>

        {savedResult && (
          <section className="share-card">
            <div className="share-card__header">
              <strong className="share-card__title">Weather Pal link ready!</strong>
              <span className="share-card__storage">
                {savedResult.storageMode === 'supabase'
                  ? '48h Supabase link'
                  : 'Local link (add Supabase to share)'}
              </span>
            </div>

            <div className="share-card__url">{savedResult.shareUrl}</div>

            <div className="share-card__actions">
              <button type="button" className="chip-pill" onClick={handleCopy}>
                {copied ? (
                  <Check size={14} className="share-card__icon" />
                ) : (
                  <Copy size={14} className="share-card__icon" />
                )}{' '}
                {copied ? 'Copied' : 'Copy link'}
              </button>
              <button type="button" className="chip-pill" onClick={handleWhatsAppShare}>
                <Share2 size={14} className="share-card__icon" /> WhatsApp
              </button>
              <button
                type="button"
                className="btn-forest-green share-card__open-btn"
                onClick={() => onPreviewHug(savedResult.slug)}
              >
                Open message <ExternalLink size={13} />
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
