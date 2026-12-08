import { useEffect, useState } from 'react';
import {
  MapPin,
  Heart,
  CheckCheck,
  Flame,
  CloudRain,
  Wind,
  Sun,
  Snowflake,
} from 'lucide-react';
import SunLogo from '../components/SunLogo';
import { SA_CITIES_COORDS, SA_PROVINCES_ORDER } from '../data/sawsData';
import { fetchSouthAfricaLiveOverview } from '../services/sawsApi';
import '../styles/LocationScreen.css';

function chipIcon(rangeId) {
  if (rangeId === 'flood_emergency') return <CloudRain size={13} color="#B91C1C" />;
  if (rangeId === 'storm_alert' || rangeId === 'rain_watch') {
    return <CloudRain size={13} color="#0284C7" />;
  }
  if (rangeId === 'heat_emergency') return <Flame size={13} color="#B91C1C" />;
  if (rangeId === 'heat_alert' || rangeId === 'heat_watch') {
    return <Flame size={13} color="#EA580C" />;
  }
  if (rangeId === 'wind_fire') return <Wind size={13} color="#D97706" />;
  if (rangeId === 'cold') return <Snowflake size={13} color="#2563EB" />;
  return <Sun size={13} color="#16A34A" />;
}

export default function LocationScreen({
  initialLocation,
  recentCheckups,
  loadingCity,
  errorMessage,
  onClearError,
  onEnterLocation,
  onOpenExistingHug,
}) {
  const matchedInitial =
    SA_CITIES_COORDS.find(
      (c) => c.name.toLowerCase() === (initialLocation || '').toLowerCase()
    ) || SA_CITIES_COORDS[2];

  const [selectedProvince, setSelectedProvince] = useState(matchedInitial.province);
  const [selectedPlaceId, setSelectedPlaceId] = useState(matchedInitial.id);
  const [locationInput, setLocationInput] = useState(
    initialLocation || matchedInitial.name
  );
  const [urgentCities, setUrgentCities] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [loadingOverview, setLoadingOverview] = useState(true);

  useEffect(() => {
    let active = true;
    fetchSouthAfricaLiveOverview()
      .then((overview) => {
        if (!active) return;
        setUrgentCities(overview.topUrgent || []);
        setWatchlist(overview.provinceAlerts || []);
        setLoadingOverview(false);
      })
      .catch(() => {
        if (active) setLoadingOverview(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const placesInProvince = SA_CITIES_COORDS.filter(
    (c) => c.province === selectedProvince
  );

  const handleProvinceChange = (prov) => {
    setSelectedProvince(prov);
    const firstPlace = SA_CITIES_COORDS.find((c) => c.province === prov);
    if (firstPlace) {
      setSelectedPlaceId(firstPlace.id);
      setLocationInput(firstPlace.name);
      if (errorMessage) onClearError();
    }
  };

  const handlePlaceChange = (placeId) => {
    setSelectedPlaceId(placeId);
    const found = SA_CITIES_COORDS.find((c) => c.id === placeId);
    if (found) {
      setLocationInput(found.name);
      if (errorMessage) onClearError();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = locationInput.trim();
    if (!trimmed) return;
    const presetMatch = SA_CITIES_COORDS.find(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );
    onEnterLocation(presetMatch || trimmed);
  };

  return (
    <div className="hug-shell">
      <div className="hug-container">
        <header className="location-brand">
          <SunLogo size={24} color="#1E6B47" />
          <span className="location-brand__name">TheHeatAndHabit</span>
        </header>

        <h1 className="location-hero">
          <span className="location-hero__brand">Weather Pal</span>
          Check up on a loved one
        </h1>

        <form onSubmit={handleSubmit} className="location-form">
          <label htmlFor="loved-one-location" className="location-label">
            Where are they right now?
          </label>

          <div className="location-select-grid">
            <div className="location-select-wrap">
              <label htmlFor="province-select" className="location-select-caption">
                Province
              </label>
              <select
                id="province-select"
                className="location-select"
                value={selectedProvince}
                onChange={(e) => handleProvinceChange(e.target.value)}
              >
                {SA_PROVINCES_ORDER.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>

            <div className="location-select-wrap">
              <label htmlFor="place-select" className="location-select-caption">
                Town / City
              </label>
              <select
                id="place-select"
                className="location-select"
                value={selectedPlaceId}
                onChange={(e) => handlePlaceChange(e.target.value)}
              >
                {placesInProvince.map((place) => (
                  <option key={place.id} value={place.id}>
                    {place.city}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="location-input-box">
            <MapPin size={19} color="#1E6B47" className="location-input-box__icon" />
            <input
              id="loved-one-location"
              type="text"
              className="location-input"
              value={locationInput}
              onChange={(e) => {
                setLocationInput(e.target.value);
                if (errorMessage) onClearError();
              }}
              placeholder="Or type any town or city..."
            />
          </div>

          {errorMessage && <p className="location-error">{errorMessage}</p>}

          <button type="submit" className="btn-forest-dark" disabled={loadingCity}>
            {loadingCity ? 'Checking live weather...' : 'Enter'}
          </button>
        </form>

        {urgentCities.length > 0 && (
          <div className="alerts-row">
            <span className="alerts-row__label">Active weather alerts:</span>
            {urgentCities.map((item) => (
              <button
                key={item.cityName}
                type="button"
                className={`alert-chip theme--${item.weatherRangeId || 'normal'}`}
                onClick={() => {
                  setLocationInput(item.cityName);
                  onEnterLocation(item);
                }}
              >
                {chipIcon(item.weatherRangeId)}
                <span>{item.city}</span>
                <span className="alert-chip__temp">{item.peakTemp}°</span>
              </button>
            ))}
          </div>
        )}

        <section className="watchlist-card">
          <div className="watchlist-card__header">
            <p className="watchlist-card__title">
              {urgentCities.length > 0
                ? 'Provinces to watch today'
                : 'Live South Africa conditions'}
            </p>
            <span className="watchlist-card__live-pill">LIVE</span>
          </div>

          {loadingOverview ? (
            <p className="watchlist-card__loading">Checking live weather across South Africa...</p>
          ) : (
            <div className="watchlist-card__list">
              {watchlist.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  className={`watchlist-row theme--${row.rangeId || 'normal'}`}
                  onClick={() => {
                    setLocationInput(row.cityObj.cityName);
                    onEnterLocation(row.cityObj);
                  }}
                >
                  <span className="watchlist-row__region">
                    <span className="watchlist-row__dot" />
                    {row.region}
                  </span>
                  <span className="watchlist-row__badge">
                    {row.label} · {row.cityObj?.peakTemp ?? '--'}°
                  </span>
                </button>
              ))}
            </div>
          )}

          <p className="watchlist-card__footer">
            MET Norway &amp; Open-Meteo forecasts · can vary 1–2°C locally
          </p>
        </section>

        {recentCheckups.length > 0 && (
          <section className="checkins-card">
            <p className="checkins-card__title">Recent check-ins</p>
            <div className="checkins-card__list">
              {recentCheckups.slice(0, 3).map((item) => {
                const statusClass = item.hugged_back
                  ? 'checkin-item__status--hugged'
                  : item.opened_at
                    ? 'checkin-item__status--opened'
                    : '';
                return (
                  <button
                    key={item.slug || item.id}
                    type="button"
                    className="checkin-item"
                    onClick={() => onOpenExistingHug(item.slug || item.id)}
                  >
                    <span className="checkin-item__name">
                      {item.recipient_name} · {item.location.split(',')[0]}
                    </span>
                    <span className={`checkin-item__status ${statusClass}`}>
                      {item.hugged_back ? (
                        <>
                          <Heart size={12} fill="#1E6B47" color="#1E6B47" /> Replied
                        </>
                      ) : item.opened_at ? (
                        <>
                          <CheckCheck size={13} /> Opened
                        </>
                      ) : (
                        'Sent'
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
