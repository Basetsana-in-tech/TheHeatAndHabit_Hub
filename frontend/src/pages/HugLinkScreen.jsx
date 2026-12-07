import { useEffect, useState } from 'react';
import { Heart, ArrowLeft } from 'lucide-react';
import SunLogo from '../components/SunLogo';
import { SA_LANGUAGES } from '../data/sawsData';
import { fetchHugMessage, markHugOpened, sendHugBack } from '../services/hugStorage';
import '../styles/HugLinkScreen.css';

function HugHeartGraphic() {
  return (
    <svg width="110" height="84" viewBox="0 0 110 84" fill="none" aria-hidden="true">
      <path
        d="M55 58 C55 58 31 43 31 27 C31 19 37 14 44 14 C49 14 53 17 55 21 C57 17 61 14 66 14 C73 14 79 19 79 27 C79 43 55 58 55 58 Z"
        fill="#3F9A5C"
      />
      <path
        d="M27 32 C17 41 18 65 36 72 C46 76 64 76 74 72 C92 65 93 41 83 32"
        stroke="#1E6B47"
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function HugLinkScreen({ hugId, hugHash, onGoHome }) {
  const [hug, setHug] = useState(null);
  const [loading, setLoading] = useState(true);
  const [huggingBack, setHuggingBack] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const record = await fetchHugMessage(hugId, hugHash);
      if (active && record) {
        setHug(record);
        if (!record.opened_at && hugId) {
          await markHugOpened(hugId);
        }
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [hugId, hugHash]);

  const handleHugBack = async () => {
    if (!hug || hug.hugged_back) return;
    setHuggingBack(true);
    const updated = await sendHugBack(hug.id);
    if (updated) {
      setHug((prev) => ({ ...prev, ...updated }));
    }
    setHuggingBack(false);
  };

  if (loading) {
    return (
      <div className="hug-shell hug-shell--centered">
        <p className="hug-loading-text">Opening your hug...</p>
      </div>
    );
  }

  if (!hug) {
    return (
      <div className="hug-shell hug-shell--centered">
        <div className="hug-container hug-empty-container">
          <h1 className="hug-empty-title">Hug link not found</h1>
          <p className="hug-empty-subtitle">
            Check the link or send a new weather check-in.
          </p>
          <button type="button" className="btn-forest-dark" onClick={onGoHome}>
            Check on a loved one
          </button>
        </div>
      </div>
    );
  }

  const langMeta =
    SA_LANGUAGES.find((l) => l.name === hug.language) || SA_LANGUAGES[0];

  return (
    <div className="hug-shell">
      <div className="hug-container hug-page-container">
        <header className="hug-brand">
          <SunLogo size={20} color="#1E6B47" />
          <span className="hug-brand__name">TheHeatAndHabit</span>
        </header>

        <main className="hug-main">
          <div className="hug-graphic">
            <HugHeartGraphic />
          </div>

          <h1 className="hug-greeting">
            {langMeta.greeting} {hug.recipient_name}
          </h1>

          <div className="hug-message-card">{hug.message}</div>

          <p className="hug-sender">From {hug.sender_name}</p>
        </main>

        <footer className="hug-footer">
          <button
            type="button"
            onClick={handleHugBack}
            disabled={huggingBack || hug.hugged_back}
            className={`btn-forest-green hug-back-btn ${hug.hugged_back ? 'hug-back-btn--sent' : ''}`}
          >
            <Heart
              size={18}
              fill={hug.hugged_back ? '#6EE79D' : '#FFFFFF'}
              color={hug.hugged_back ? '#6EE79D' : '#FFFFFF'}
            />
            {hug.hugged_back
              ? 'Hug sent back!'
              : huggingBack
                ? 'Sending hug...'
                : 'Send a hug back'}
          </button>

          <p className="hug-status-note">
            {hug.hugged_back
              ? `${hug.sender_name} received your hug.`
              : `${hug.sender_name} will see you opened this.`}
          </p>

          <button type="button" onClick={onGoHome} className="hug-home-link">
            <ArrowLeft size={14} /> Check up on someone else
          </button>
        </footer>
      </div>
    </div>
  );
}
