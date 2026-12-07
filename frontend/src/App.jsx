import { useEffect, useState } from 'react';
import LocationScreen from './pages/LocationScreen';
import ComposeHugScreen from './pages/ComposeHugScreen';
import HugLinkScreen from './pages/HugLinkScreen';
import { fetchSawsCityWeather } from './services/sawsApi';
import { listRecentCheckups, parseFriendlySlug } from './services/hugStorage';

function getInitialSlugFromUrl() {
  try {
    const parsed = parseFriendlySlug(window.location.pathname);
    return parsed ? parsed.slug : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [activeSlug, setActiveSlug] = useState(getInitialSlugFromUrl);
  const [screen, setScreen] = useState(() =>
    getInitialSlugFromUrl() ? 'hug' : 'location'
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

  useEffect(() => {
    const onPop = () => {
      const slug = getInitialSlugFromUrl();
      setActiveSlug(slug);
      setScreen(slug ? 'hug' : 'location');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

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

  const openHugScreen = (slug) => {
    setActiveSlug(slug);
    setScreen('hug');
    try {
      window.history.pushState({}, '', `/${encodeURIComponent(slug)}`);
    } catch {
      // ignore history errors
    }
  };

  const goHome = () => {
    setActiveSlug(null);
    setScreen('location');
    try {
      window.history.pushState({}, '', '/');
    } catch {
      // ignore history errors
    }
  };

  if (screen === 'hug' && activeSlug) {
    return <HugLinkScreen hugSlug={activeSlug} onGoHome={goHome} />;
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
          setRecentCheckups((prev) =>
            [record, ...prev.filter((r) => r.slug !== record.slug)].slice(0, 5)
          );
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
      onOpenExistingHug={openHugScreen}
    />
  );
}
