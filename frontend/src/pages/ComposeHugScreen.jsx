import { useState } from 'react';
import {
  ChevronLeft,
  Sparkles,
  Heart,
  Copy,
  Check,
  ExternalLink,
  Share2,
  Languages,
} from 'lucide-react';
import { SA_LANGUAGES, WEATHER_RANGES } from '../data/sawsData';
import { generateAiCheckupMessage } from '../services/aiMessageApi';
import { translateToSouthAfricanLanguage } from '../services/translationApi';
import { saveHugMessage } from '../services/hugStorage';
import '../styles/ComposeHugScreen.css';

const TONES = ['Warm', 'Short'];

export default function ComposeHugScreen({
  weatherData,
  initialSenderName,
  onBack,
  onSavedHug,
  onPreviewHug,
}) {
  const rangeId = weatherData?.weatherRangeId || 'warm';
  const range = WEATHER_RANGES[rangeId] || WEATHER_RANGES.warm;

  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState(initialSenderName || '');
  const [language, setLanguage] = useState('isiXhosa');
  const [extraNote, setExtraNote] = useState('');
  const [tone, setTone] = useState('Warm');
  const [message, setMessage] = useState('');
  const [generating, setGenerating] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [saving, setSaving] = useState(false);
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

  const handleTranslateMessage = async () => {
    const sourceText = message.trim() || extraNote.trim();
    if (!sourceText) return;
    setTranslating(true);
    setSavedResult(null);
    const res = await translateToSouthAfricanLanguage(sourceText, language);
    setMessage(res.text);
    setAiSource(res.source);
    setTranslating(false);
  };

  const handleSendHugLink = async (e) => {
    e.preventDefault();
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
      senderName,
      recipientName,
      location: weatherData?.cityName || 'Centurion, Gauteng',
      weatherBadge: weatherData?.badge || range.badge,
      weatherSummary: weatherData?.detailLine || range.precautionLine,
      language,
      tone,
      message: finalMsg,
    });
    setSaving(false);
    setSavedResult(saved);
    onSavedHug(saved.record, senderName);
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
    const text = `I sent you a weather hug on TheHeatAndHabit: ${savedResult.shareUrl}`;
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

        <section className={`weather-banner weather-banner--${rangeId}`}>
          <div className="weather-banner__top">
            <span className={`weather-banner__badge weather-banner__badge--${rangeId}`}>
              {weatherData?.badge || range.badge}
            </span>

            {typeof weatherData?.peakTemp === 'number' && (
              <span className="weather-banner__high">
                High {weatherData.peakTemp}° · {weatherData.peakHourLabel || '3pm'}
              </span>
            )}
          </div>

          <h2 className="weather-banner__headline">
            {weatherData?.headline || range.headline}
          </h2>

          <p className="weather-banner__detail">{weatherData?.detailLine}</p>
        </section>

        <form onSubmit={handleSendHugLink} className="compose-form">
          <div>
            <div className="compose-names-grid">
              <div className="compose-name-field">
                <label htmlFor="sender-name" className="compose-name-label">
                  From
                </label>
                <input
                  id="sender-name"
                  type="text"
                  aria-label="Your name"
                  className="compose-name-box-input"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Your name"
                  maxLength={28}
                />
              </div>

              <div className="compose-name-field">
                <label htmlFor="recipient-name" className="compose-name-label">
                  To
                </label>
                <input
                  id="recipient-name"
                  type="text"
                  aria-label="Recipient name"
                  className="compose-name-box-input"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Recipient name"
                  maxLength={28}
                />
              </div>
            </div>

            <p className="compose-ai-hint">
              <Sparkles size={13} color="#1E6B47" />
              Write a message or let AI help.
            </p>
          </div>

          <div className="compose-lang-row">
            <label htmlFor="lang-select" className="compose-lang-label">
              Write it in
            </label>
            <select
              id="lang-select"
              className="compose-lang-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {SA_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            className="compose-extra-input"
            value={extraNote}
            onChange={(e) => setExtraNote(e.target.value)}
            placeholder="Add a note (optional)"
            maxLength={140}
          />

          <div className="compose-controls-row">
            <div className="compose-tones">
              {TONES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTone(t)}
                  className={`chip-pill ${tone === t ? 'active' : ''}`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="compose-ai-actions">
              {(message.trim() || extraNote.trim()) && language !== 'English' && (
                <button
                  type="button"
                  onClick={handleTranslateMessage}
                  disabled={translating || generating}
                  className="chip-pill compose-translate-btn"
                >
                  <Languages size={14} />
                  {translating ? 'Translating...' : 'Translate'}
                </button>
              )}

              <button
                type="button"
                onClick={handleWriteIt}
                disabled={generating || translating}
                className="btn-forest-green"
              >
                {generating ? 'Writing...' : 'Write it'}
              </button>
            </div>
          </div>

          <div>
            <textarea
              rows={5}
              className="compose-textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a message"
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
            {saving ? 'Creating hug link...' : 'Send hug link'}
          </button>
        </form>

        {savedResult && (
          <section className="share-card">
            <div className="share-card__header">
              <strong className="share-card__title">Hug link ready!</strong>
              <span className="share-card__storage">
                {savedResult.storageMode === 'supabase_receipt'
                  ? '48h anonymous receipt'
                  : 'Zero-storage link'}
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
                onClick={() => onPreviewHug(savedResult.record.id, savedResult.hashToken)}
              >
                Open hug <ExternalLink size={13} />
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
