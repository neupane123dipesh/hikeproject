import { useEffect, useState } from 'react';
import { relativeTime } from '@trail-atlas/shared';
import { api } from '../services/api';

function formatTemp(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return `${Math.round(Number(value))}°C`;
}

function dayLabel(date) {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString('en-US', { weekday: 'short' });
}

export default function WeatherCard({ trailSlug }) {
  const [state, setState] = useState({ slug: '', error: '', forecast: null });

  useEffect(() => {
    let active = true;
    api
      .trailWeather(trailSlug)
      .then((result) => {
        if (active) setState({ slug: trailSlug, error: '', forecast: result.forecast });
      })
      .catch((error) => {
        if (active) setState({ slug: trailSlug, error: error.message, forecast: null });
      });
    return () => {
      active = false;
    };
  }, [trailSlug]);

  const loading = state.slug !== trailSlug;
  const forecast = state.forecast;

  return (
    <section className="panel weather-panel">
      <div className="panel-heading">
        <h2>Weather at the trailhead</h2>
        <span className="muted-small">5-day outlook</span>
      </div>
      {loading ? (
        <div className="weather-loading" aria-hidden="true">
          <span />
          <span />
        </div>
      ) : state.error || !forecast ? (
        <p className="muted">
          Weather forecast is unavailable right now. Check a local forecast before heading out.
        </p>
      ) : (
        <>
          <div className="weather-current">
            <div className="weather-now">
              <span className={`weather-dot weather-${forecast.current.kind}`} />
              <strong>{formatTemp(forecast.current.temperatureC)}</strong>
              <span>{forecast.current.description}</span>
            </div>
            <p>
              Feels like {formatTemp(forecast.current.apparentC)} · Wind{' '}
              {forecast.current.windKph ?? '—'} km/h · Rain {forecast.current.precipitationMm ?? 0} mm
            </p>
          </div>
          <div className="weather-days">
            {forecast.daily.map((day) => (
              <div className="weather-day" key={day.date} title={day.description}>
                <span className="weather-day-name">{dayLabel(day.date)}</span>
                <span className={`weather-dot weather-${day.kind}`} />
                <span className="weather-temp">
                  <strong>{day.maxC === null ? '—' : `${Math.round(day.maxC)}°`}</strong>{' '}
                  {day.minC === null ? '' : `${Math.round(day.minC)}°`}
                </span>
                <span className="weather-rain">{day.precipitationChance ?? 0}% rain</span>
              </div>
            ))}
          </div>
          <p className="weather-source">
            Forecast by{' '}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo
            </a>
            {forecast.fetchedAt ? ` · updated ${relativeTime(forecast.fetchedAt)}` : ''}. Mountain
            weather changes fast — carry layers.
          </p>
        </>
      )}
    </section>
  );
}
