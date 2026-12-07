import { useEffect, useState } from 'react';
import LocationScreen from './pages/LocationScreen';
import ComposeHugScreen from './pages/ComposeHugScreen';
import HugLinkScreen from './pages/HugLinkScreen';
import { fetchSawsCityWeather } from './services/sawsApi';
import { listRecentCheckups } from './services/hugStorage';

function getInitialHugFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('hug');
    const hash = window.location.hash || '';
    return { id, hash };
  } catch {
    return { id: null, hash: '' };
  }
}

export default function App() {
  const initialHug = getInitialHugFromUrl();
  const [activeHugId, setActiveHugId] = useState(initialHug.id);
  const [activeHugHash, setActiveHugHash] = useState(initialHug.hash);
  const [screen, setScreen] = useState(() =>
    initialHug.id || initialHug.hash.includes('h=') ? 'hug' : 'location'
  );
  const [selectedLocation, setSelectedLocation] = useState(
    () => localStorage.getItem('thh_last_location') || 'Centurion, Gauteng'
  );
  const [senderName, setSenderName] = useState(
    () => localStorage.getItem('thh_sender_name') || ''
  );
  const [weatherData, setWeatherData] = useState(null);
  const [loadingCity, setLoadingCity] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [recentCheckups, setRecentCheckups] = useState([]);

  useEffect(() => {
    listRecentCheckups().then(setRecentCheckups);
  }, [screen]);

  const handleEnterLocation = async (locInput) => {
    setLoadingCity(true);
    setLocationError('');
    try {
      const weather = await fetchSawsCityWeather(locInput);
      if (weather?.error) {
        setLocationError(weather.error);
        setLoadingCity(false);
        return;
      }
      setWeatherData(weather);
      setSelectedLocation(weather.cityName);
      localStorage.setItem('thh_last_location', weather.cityName);
      setScreen('compose');
    } catch {
      setLocationError('Could not check weather right now. Try again.');
    } finally {
      setLoadingCity(false);
    }
  };

  const openHugScreen = (id, hashToken = '') => {
    const nextHash = hashToken ? `#h=${hashToken}` : '';
    setActiveHugId(id);
    setActiveHugHash(nextHash);
    setScreen('hug');
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('hug', id);
      url.hash = nextHash;
      window.history.pushState({}, '', url);
    } catch {
      // ignore history errors
    }
  };

  const goHome = () => {
    setActiveHugId(null);
    setActiveHugHash('');
    setScreen('location');
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('hug');
      url.hash = '';
      window.history.pushState({}, '', url);
    } catch {
      // ignore history errors
    }
  };

  if (screen === 'hug' && (activeHugId || activeHugHash)) {
    return (
      <HugLinkScreen
        hugId={activeHugId}
        hugHash={activeHugHash}
        onGoHome={goHome}
      />
    );
  }

  if (screen === 'compose' && weatherData) {
    return (
      <ComposeHugScreen
        weatherData={weatherData}
        initialSenderName={senderName}
        onBack={() => setScreen('location')}
        onSavedHug={(record, name) => {
          setSenderName(name);
          localStorage.setItem('thh_sender_name', name);
          setRecentCheckups((prev) => [record, ...prev.filter((r) => r.id !== record.id)].slice(0, 5));
        }}
        onPreviewHug={openHugScreen}
      />
    );
  }

  return (
    <LocationScreen
      initialLocation={selectedLocation}
      recentCheckups={recentCheckups}
      loadingCity={loadingCity}
      errorMessage={locationError}
      onClearError={() => setLocationError('')}
      onEnterLocation={handleEnterLocation}
      onOpenExistingHug={(id) => {
        const hit = recentCheckups.find((c) => c.id === id);
        openHugScreen(id, hit?.hashToken || '');
      }}
    />
  );
}
