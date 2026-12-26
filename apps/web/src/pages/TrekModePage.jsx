import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  DIFFICULTY_LABELS,
  EMERGENCY_CONTACTS,
  activityXp,
  buildTrailChecklist,
  checklistProgress,
  formatDistance,
  formatElapsed,
  formatElevation,
  guidePlaceChecklistLabel,
  haversineKm,
  projectOntoRoute,
} from '@trail-atlas/shared';
import Icon from '../components/Icons';
import TrailMap from '../components/TrailMap';
import GuideCards from '../components/GuideCards';
import { PageLoader } from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { usePageTitle } from '../hooks/usePageTitle';
import { api } from '../services/api';

const CHECKPOINT_RADIUS_KM = 0.18;
const MIN_RECORD_DISTANCE_KM = 0.005;

function autoCompleteChecklist(session, trail, latitude, longitude) {
  const waypoints = trail?.waypoints || [];
  const newlyDone = [];
  let changed = false;
  const checklist = (session.checklist || []).map((item) => {
    if (item.done || item.kind !== 'waypoint' || item.waypointIndex === null || item.waypointIndex === undefined) {
      return item;
    }
    const waypoint = waypoints[item.waypointIndex];
    if (!waypoint) return item;
    const distance = haversineKm(latitude, longitude, waypoint.latitude, waypoint.longitude);
    if (distance !== null && distance <= CHECKPOINT_RADIUS_KM) {
      changed = true;
      newlyDone.push(item.label);
      return { ...item, done: true, doneAt: new Date().toISOString() };
    }
    return item;
  });
  return changed ? { checklist, labels: newlyDone } : null;
}

function normaliseChecklistItem(item) {
  return {
    id: item.id,
    kind: item.kind || 'custom',
    label: item.label,
    done: Boolean(item.done),
    doneAt: item.done ? item.doneAt || new Date().toISOString() : null,
    ...(item.waypointIndex !== null && item.waypointIndex !== undefined
      ? { waypointIndex: item.waypointIndex }
      : {}),
  };
}

export default function TrekModePage() {
  const { routeId } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [trail, setTrail] = useState(null);
  const [guide, setGuide] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [position, setPosition] = useState(null);
  const [recordedPoints, setRecordedPoints] = useState([]);
  const [stats, setStats] = useState({ distanceKm: 0, elevationGainM: 0, progressPercent: 0 });
  const [geoState, setGeoState] = useState(() => ('geolocation' in navigator ? 'idle' : 'unsupported'));
  const [geoError, setGeoError] = useState('');
  const [gpsNonce, setGpsNonce] = useState(0);
  const [pauseBusy, setPauseBusy] = useState(false);
  const [newItem, setNewItem] = useState('');
  const [sosOpen, setSosOpen] = useState(false);
  const [sosStatus, setSosStatus] = useState('idle');
  const [sosError, setSosError] = useState('');
  const [finishOpen, setFinishOpen] = useState(false);
  const [finishNotes, setFinishNotes] = useState('');
  const [finishing, setFinishing] = useState(false);
  const [completed, setCompleted] = useState(null);

  const trailRef = useRef(null);
  const sessionRef = useRef(null);
  const statsRef = useRef(stats);
  const positionRef = useRef(null);
  const lastAcceptedRef = useRef(null);
  const pendingTrackRef = useRef([]);
  const pendingChecklistRef = useRef(null);
  const syncInFlightRef = useRef(false);
  const lastSyncRef = useRef(0);
  const dirtyRef = useRef(false);

  usePageTitle(
    completed
      ? 'Trek complete · TrailAtlas'
      : trail
        ? `Trek Mode · ${trail.name}`
        : 'Trek Mode · TrailAtlas',
  );

  useEffect(() => {
    let active = true;

    Promise.all([
      api.trail(routeId),
      api.trailGuide(routeId).catch(() => null),
      api.activeTrek(routeId).catch(() => ({ item: null })),
    ])
      .then(async ([trailResult, guideResult, activeResult]) => {
        if (!active) return;
        const loadedTrail = trailResult.item;
        trailRef.current = loadedTrail;
        setTrail(loadedTrail);
        setGuide(guideResult?.item || null);

        let current = activeResult?.item || null;
        if (!current) {
          const started = await api.startTrek({
            trailId: loadedTrail._id,
            checklist: buildTrailChecklist(loadedTrail),
          });
          current = started.item;
        }
        if (!active) return;

        sessionRef.current = current;
        setSession(current);
        const initialStats = {
          distanceKm: current.distanceKm || 0,
          elevationGainM: current.elevationGainM || 0,
          progressPercent: current.progressPercent || 0,
        };
        statsRef.current = initialStats;
        setStats(initialStats);
        setRecordedPoints(current.track || []);

        const lastKnown = current.track?.[current.track.length - 1] || current.lastPosition;
        if (lastKnown?.latitude && lastKnown?.longitude) {
          const known = {
            latitude: Number(lastKnown.latitude),
            longitude: Number(lastKnown.longitude),
            elevation: lastKnown.elevation ?? null,
            accuracy: lastKnown.accuracy ?? null,
            timestamp: lastKnown.timestamp || lastKnown.recordedAt || new Date().toISOString(),
          };
          lastAcceptedRef.current = known;
          positionRef.current = known;
          setPosition(known);
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [routeId]);

  useEffect(() => {
    if (!session || session.status === 'completed') return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [session]);

  const applySession = useCallback((next) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  const flushTrek = useCallback(async () => {
    const current = sessionRef.current;
    if (!current || current.status === 'completed' || current.status === 'abandoned') return;

    if (syncInFlightRef.current) {
      dirtyRef.current = true;
      return;
    }

    syncInFlightRef.current = true;
    const points = pendingTrackRef.current.splice(0);
    const checklistSnapshot = pendingChecklistRef.current;
    const positionSnapshot = positionRef.current;
    const statsSnapshot = statsRef.current;

    const payload = {
      distanceKm: statsSnapshot.distanceKm,
      elevationGainM: statsSnapshot.elevationGainM,
      progressPercent: statsSnapshot.progressPercent,
    };
    if (points.length) payload.trackPoints = points;
    if (checklistSnapshot) payload.checklist = checklistSnapshot;
    if (positionSnapshot) {
      payload.lastPosition = {
        latitude: positionSnapshot.latitude,
        longitude: positionSnapshot.longitude,
        elevation: positionSnapshot.elevation ?? null,
        accuracy: positionSnapshot.accuracy ?? null,
        recordedAt: positionSnapshot.timestamp || new Date().toISOString(),
      };
    }

    try {
      await api.updateTrek(current._id, payload);
      if (pendingChecklistRef.current === checklistSnapshot) pendingChecklistRef.current = null;
      lastSyncRef.current = Date.now();
      dirtyRef.current = false;
    } catch {
      if (points.length) pendingTrackRef.current = [...points, ...pendingTrackRef.current];
      dirtyRef.current = true;
    } finally {
      syncInFlightRef.current = false;
    }
  }, []);

  const acceptPosition = useCallback(
    (coords) => {
      const activeTrail = trailRef.current;
      const current = sessionRef.current;
      if (!activeTrail || !current || current.status !== 'active') return;

      const latitude = Number(coords.latitude);
      const longitude = Number(coords.longitude);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

      const elevation = Number.isFinite(coords.altitude) ? Math.round(coords.altitude * 10) / 10 : null;
      const accuracy = Number.isFinite(coords.accuracy) ? Math.round(coords.accuracy) : null;
      const point = {
        latitude,
        longitude,
        elevation,
        accuracy,
        timestamp: new Date().toISOString(),
      };

      positionRef.current = point;
      setPosition(point);

      const last = lastAcceptedRef.current;
      const movedKm = last ? haversineKm(last.latitude, last.longitude, latitude, longitude) || 0 : 0;
      const shouldRecord = !last || movedKm >= MIN_RECORD_DISTANCE_KM;
      if (!shouldRecord) return;

      lastAcceptedRef.current = point;
      pendingTrackRef.current.push(point);
      setRecordedPoints((previous) => [...previous.slice(-499), point]);

      const nextStats = { ...statsRef.current };
      nextStats.distanceKm = Math.round(((nextStats.distanceKm || 0) + movedKm) * 100) / 100;
      if (last?.elevation !== null && last?.elevation !== undefined && elevation !== null && elevation > last.elevation) {
        nextStats.elevationGainM = Math.round((nextStats.elevationGainM || 0) + (elevation - last.elevation));
      }
      const projection = projectOntoRoute(activeTrail.coordinates || [], latitude, longitude);
      if (projection) {
        nextStats.progressPercent = Math.round(projection.progressPercent * 10) / 10;
      }
      statsRef.current = nextStats;
      setStats(nextStats);

      const auto = autoCompleteChecklist(current, activeTrail, latitude, longitude);
      if (auto) {
        const updated = { ...current, checklist: auto.checklist };
        applySession(updated);
        pendingChecklistRef.current = auto.checklist;
        toast.success(
          `Bucket list ticked: ${auto.labels[0]}${auto.labels.length > 1 ? ` +${auto.labels.length - 1} more` : ''}`,
        );
      }

      dirtyRef.current = true;
      const shouldFlushNow =
        Boolean(auto) ||
        pendingTrackRef.current.length >= 15 ||
        Date.now() - lastSyncRef.current > 12000;
      if (shouldFlushNow) flushTrek();
    },
    [applySession, flushTrek, toast],
  );

  const sessionId = session?._id;
  const sessionStatus = session?.status;

  useEffect(() => {
    if (!sessionId || sessionStatus !== 'active' || completed) return undefined;
    if (!('geolocation' in navigator)) return undefined;

    let cancelled = false;
    let watchId;
    try {
      watchId = navigator.geolocation.watchPosition(
        (geo) => {
          if (cancelled) return;
          setGeoState('active');
          setGeoError('');
          acceptPosition(geo.coords);
        },
        (geoErr) => {
          if (cancelled) return;
          if (geoErr.code === 1) {
            setGeoState('denied');
            setGeoError('Location permission is blocked. Allow location access in your browser, then tap retry.');
          } else {
            setGeoState('unavailable');
            setGeoError(geoErr.message || 'GPS signal is unavailable. Move to open sky and tap retry.');
          }
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 3000 },
      );
    } catch {
      const retryTimer = window.setTimeout(() => {
        if (cancelled) return;
        setGeoState('unavailable');
        setGeoError('GPS could not start on this device. You can still tick stops manually.');
      }, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(retryTimer);
      };
    }

    return () => {
      cancelled = true;
      if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
    };
  }, [sessionId, sessionStatus, completed, gpsNonce, acceptPosition]);

  useEffect(() => {
    if (!sessionId || sessionStatus !== 'active' || completed) return undefined;
    const timer = window.setInterval(() => {
      if (dirtyRef.current || pendingTrackRef.current.length) flushTrek();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [sessionId, sessionStatus, completed, flushTrek]);

  useEffect(() => {
    if (!sosOpen && !finishOpen) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        if (finishOpen && !finishing) setFinishOpen(false);
        if (sosOpen) setSosOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sosOpen, finishOpen, finishing]);

  const elapsedSeconds = useMemo(() => {
    if (!session) return 0;
    if (completed) return completed.session?.durationSeconds || session.durationSeconds || 0;
    const started = new Date(session.startedAt).getTime();
    let pausedMs = Number(session.pausedMs) || 0;
    const reference = session.status === 'paused' && session.pausedAt
      ? new Date(session.pausedAt).getTime()
      : now;
    if (session.status === 'paused' && session.pausedAt) {
      pausedMs += reference - new Date(session.pausedAt).getTime();
    }
    return Math.max(0, Math.floor((reference - started - pausedMs) / 1000));
  }, [session, now, completed]);

  const isPaused = session?.status === 'paused';
  const checklist = useMemo(() => session?.checklist || [], [session]);
  const listProgress = checklistProgress(checklist);
  const checklistLabels = useMemo(() => checklist.map((item) => item.label), [checklist]);

  const nextStop = useMemo(() => {
    const pendingWaypoint = checklist.find((item) => !item.done && item.kind === 'waypoint');
    if (pendingWaypoint) {
      const waypoint = trail?.waypoints?.[pendingWaypoint.waypointIndex];
      const distance = waypoint && position
        ? haversineKm(position.latitude, position.longitude, waypoint.latitude, waypoint.longitude)
        : null;
      return { item: pendingWaypoint, waypoint, distance };
    }
    const pendingItem = checklist.find((item) => !item.done);
    return pendingItem ? { item: pendingItem, waypoint: null, distance: null } : null;
  }, [checklist, trail, position]);

  const sosMessage = useMemo(() => {
    const coords = position
      ? `${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)}`
      : 'location unavailable (no GPS fix yet)';
    const links = position
      ? ` Map: https://www.google.com/maps/search/?api=1&query=${position.latitude},${position.longitude}`
      : '';
    const accuracy = position?.accuracy ? ` (±${position.accuracy} m)` : '';
    return `SOS: ${user?.name || 'A hiker'} needs help on ${trail?.name || 'a trail'}${trail?.region ? ` (${trail.region})` : ''}. Location: ${coords}${accuracy}. Time: ${new Date().toLocaleString('en-US')}.${links}`;
  }, [position, user, trail]);

  function persistChecklist(nextChecklist) {
    const current = sessionRef.current;
    if (!current) return;
    const updated = { ...current, checklist: nextChecklist };
    applySession(updated);
    pendingChecklistRef.current = nextChecklist;
    dirtyRef.current = true;
    flushTrek();
  }

  function toggleChecklistItem(id) {
    const nextChecklist = checklist.map((item) =>
      item.id === id
        ? normaliseChecklistItem({ ...item, done: !item.done, doneAt: item.done ? null : new Date().toISOString() })
        : item,
    );
    persistChecklist(nextChecklist);
  }

  function addChecklistItem(label, kind = 'custom') {
    const cleanLabel = String(label || '').trim();
    if (!cleanLabel) return;
    if (cleanLabel.length > 160) {
      toast.error('Keep bucket-list items under 160 characters');
      return;
    }
    if (checklist.some((item) => item.label.toLowerCase() === cleanLabel.toLowerCase())) {
      toast.info('That is already on your bucket list');
      return;
    }
    const nextChecklist = [
      ...checklist,
      normaliseChecklistItem({
        id: `${kind}-${Date.now()}`,
        kind,
        label: cleanLabel,
        done: false,
      }),
    ];
    persistChecklist(nextChecklist);
    toast.success('Added to your bucket list');
  }

  function handleAddCustomItem(event) {
    event.preventDefault();
    const label = newItem.trim();
    if (!label) return;
    addChecklistItem(label, 'custom');
    setNewItem('');
  }

  function handleAddGuidePlace(place) {
    addChecklistItem(guidePlaceChecklistLabel(place), place.type);
  }

  function removeChecklistItem(id) {
    persistChecklist(checklist.filter((item) => item.id !== id));
  }

  async function togglePause() {
    if (!session || pauseBusy) return;
    setPauseBusy(true);
    try {
      await flushTrek();
      const nextStatus = session.status === 'paused' ? 'active' : 'paused';
      const result = await api.updateTrek(session._id, { status: nextStatus });
      applySession(result.item);
      statsRef.current = {
        distanceKm: result.item.distanceKm || 0,
        elevationGainM: result.item.elevationGainM || 0,
        progressPercent: result.item.progressPercent || 0,
      };
      setStats(statsRef.current);
      if (nextStatus === 'paused') toast.info('Trek paused — timer and GPS tracking are on hold');
      else toast.success('Trek resumed — tracking is live again');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPauseBusy(false);
    }
  }

  function retryGps() {
    setGeoError('');
    setGeoState('idle');
    setGpsNonce((value) => value + 1);
  }

  function openFinish() {
    flushTrek();
    setFinishNotes(session?.notes || '');
    setFinishOpen(true);
  }

  async function confirmFinish() {
    if (!session || finishing) return;
    setFinishing(true);
    try {
      await flushTrek();
      const result = await api.completeTrek(session._id, {
        notes: finishNotes.trim(),
        distanceKm: statsRef.current.distanceKm,
        elevationGainM: statsRef.current.elevationGainM,
        progressPercent: statsRef.current.progressPercent,
      });
      const xp = activityXp(result.activity || {});
      applySession(result.item);
      const finalStats = {
        distanceKm: result.item.distanceKm || 0,
        elevationGainM: result.item.elevationGainM || 0,
        progressPercent: result.item.progressPercent || 0,
      };
      statsRef.current = finalStats;
      setStats(finalStats);
      setCompleted({ session: result.item, activity: result.activity, xp });
      setFinishOpen(false);
      toast.success(`Trek saved — +${xp} XP added to your passport!`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setFinishing(false);
    }
  }

  function openSos() {
    flushTrek();
    setSosStatus('idle');
    setSosError('');
    setSosOpen(true);
  }

  async function raiseSos() {
    if (!session || sosStatus === 'sending') return;
    setSosStatus('sending');
    setSosError('');
    const point = positionRef.current;
    try {
      const result = await api.sendTrekSos(session._id, {
        message: `SOS alert from ${user?.name || 'hiker'} on ${trail?.name || 'trail'}`,
        latitude: point?.latitude ?? null,
        longitude: point?.longitude ?? null,
        accuracy: point?.accuracy ?? null,
      });
      applySession(result.item);
      setSosStatus('sent');
      toast.success('SOS alert logged on TrailAtlas — now call or message your contact');
    } catch (err) {
      setSosError(err.message);
      setSosStatus('idle');
      toast.error(err.message);
    }
  }

  async function shareSosMessage() {
    const message = sosMessage;
    if (navigator.share) {
      try {
        await navigator.share({ title: `SOS — ${trail?.name || 'TrailAtlas'}`, text: message });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(message);
      toast.success('SOS message copied — paste it to your contact');
    } catch {
      window.prompt('Copy your SOS message', message);
    }
  }

  if (loading) return <PageLoader label="Preparing Trek Mode…" />;

  if (error || !trail) {
    return (
      <section className="container section">
        <div className="empty-state">
          <span className="empty-icon">
            <Icon name="alert" size={28} />
          </span>
          <h3>Trek Mode is unavailable for this trail</h3>
          <p>{error || 'The route may have been removed or is not published.'}</p>
          <Link className="btn btn-primary" to="/routes">
            Back to routes
          </Link>
        </div>
      </section>
    );
  }

  if (completed) {
    const completedChecklist = completed.session?.checklist || [];
    const completedProgress = checklistProgress(completedChecklist);
    const completedDistance = completed.session?.distanceKm ?? stats.distanceKm;
    const completedElevation = completed.session?.elevationGainM ?? stats.elevationGainM;
    return (
      <div className="container trek-page">
        <section className="trek-complete-card">
          <span className="trek-complete-icon">
            <Icon name="check" size={34} />
          </span>
          <p className="trek-complete-kicker">Trek saved to your passport</p>
          <h1>Trek complete!</h1>
          <p className="trek-complete-sub">
            You finished <strong>{trail.name}</strong>. Your stats and XP are saved to your passport.
          </p>
          <div className="trek-complete-stats">
            <div>
              <Icon name="clock" size={18} />
              <strong>{formatElapsed(completed.session?.durationSeconds || 0)}</strong>
              <span>Moving time</span>
            </div>
            <div>
              <Icon name="route" size={18} />
              <strong>{formatDistance(completedDistance)}</strong>
              <span>Distance</span>
            </div>
            <div>
              <Icon name="elevation" size={18} />
              <strong>{formatElevation(completedElevation)}</strong>
              <span>Elevation gain</span>
            </div>
            <div>
              <Icon name="check" size={18} />
              <strong>
                {completedProgress.done}/{completedProgress.total}
              </strong>
              <span>Bucket list</span>
            </div>
            <div className="trek-complete-xp">
              <Icon name="sparkles" size={18} />
              <strong>+{completed.xp} XP</strong>
              <span>Passport reward</span>
            </div>
          </div>
          <div className="trek-complete-actions">
            <Link className="btn btn-primary" to="/dashboard">
              View in dashboard <Icon name="arrow-right" size={16} />
            </Link>
            <Link className="btn btn-outline" to={`/routes/${trail.slug || trail._id}`}>
              Back to trail
            </Link>
            <Link className="btn btn-ghost" to="/routes">
              Explore more trails
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const emergencyContacts = guide?.emergency || EMERGENCY_CONTACTS;
  const userContactPhone = user?.emergencyContactPhone || '';
  const userContactName = user?.emergencyContactName || '';
  const nextStopDistance = nextStop?.distance !== null && nextStop?.distance !== undefined
    ? nextStop.distance < 1
      ? `${Math.round(nextStop.distance * 1000)} m away`
      : `${nextStop.distance.toFixed(1)} km away`
    : null;
  const gpsLabel = isPaused
    ? 'Tracking paused'
    : geoState === 'active'
      ? 'GPS live'
      : geoState === 'denied'
        ? 'GPS blocked'
        : geoState === 'unavailable' || geoState === 'unsupported'
          ? 'GPS off'
          : 'Finding GPS…';

  return (
    <div className="container trek-page">
      <div className="trek-nav-row">
        <Link className="back-link" to={`/routes/${trail.slug || trail._id}`}>
          <Icon name="arrow-left" size={16} /> Back to trail details
        </Link>
        <span className="trek-session-status">
          <span className={`trek-live-dot ${isPaused || session?.status !== 'active' ? 'is-paused' : ''}`} />
          {isPaused ? 'Paused · tracking on hold' : `Live trek · ${gpsLabel}`}
        </span>
      </div>

      <header className="trek-topbar">
        <div className="trek-topbar-copy">
          <span className="trek-kicker">Trek Mode</span>
          <h1>{trail.name}</h1>
          <p>
            {[trail.region, trail.country].filter(Boolean).join(', ')} ·{' '}
            {DIFFICULTY_LABELS[trail.difficulty] || trail.difficulty} · {trail.distanceKm} km
          </p>
        </div>
        <div className="trek-topbar-actions">
          <div className="trek-timer" aria-live="off">
            <small>Elapsed</small>
            <strong>{formatElapsed(elapsedSeconds)}</strong>
          </div>
          <button
            type="button"
            className="btn btn-outline trek-icon-btn"
            onClick={togglePause}
            disabled={pauseBusy}
            aria-label={isPaused ? 'Resume trek' : 'Pause trek'}
          >
            <Icon name={isPaused ? 'play' : 'pause'} size={17} />
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>
          <button type="button" className="btn btn-outline trek-sos-btn" onClick={openSos}>
            <Icon name="siren" size={17} />
            <span>SOS</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={openFinish}>
            <Icon name="flag" size={17} />
            <span>Finish trek</span>
          </button>
        </div>
      </header>

      {geoState === 'denied' || geoState === 'unavailable' || geoState === 'unsupported' ? (
        <div className="trek-geo-banner" role="status">
          <span className="trek-geo-banner-icon">
            <Icon name="locate" size={18} />
          </span>
          <div>
            <strong>{geoState === 'denied' ? 'Location permission is needed for live tracking' : 'Live GPS is not available right now'}</strong>
            <p>
              {geoState === 'denied'
                ? geoError || 'Allow location access in your browser settings, then retry.'
                : 'You can still follow the route, tick your bucket list and use SOS manually.'}
            </p>
          </div>
          {geoState !== 'unsupported' ? (
            <button type="button" className="btn btn-outline btn-sm" onClick={retryGps}>
              Retry GPS
            </button>
          ) : null}
        </div>
      ) : null}

      <section className="trek-progress-panel panel">
        <div className="trek-progress-head">
          <div>
            <span className="trek-mini-label">Route progress</span>
            <strong>{Math.round(stats.progressPercent)}%</strong>
          </div>
          <span className="trek-progress-sub">
            <Icon name="map-pin" size={14} /> {formatDistance(trail.distanceKm)} route
            {position ? ` · ±${position.accuracy || '—'} m GPS` : ' · GPS waiting for first fix'}
          </span>
        </div>
        <div className="trek-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(stats.progressPercent)}>
          <span style={{ width: `${Math.max(0, Math.min(100, stats.progressPercent))}%` }} />
        </div>
      </section>

      <div className="trek-workspace">
        <div className="trek-primary">
          <section className="panel trek-map-panel">
            <div className="panel-heading">
              <div>
                <h2>Live route</h2>
                <span className="muted-small">Your gold track appears as you move</span>
              </div>
              <span className={`trek-gps-chip ${geoState === 'active' && !isPaused ? 'is-live' : ''}`}>
                <span className="trek-live-dot" /> {gpsLabel}
              </span>
            </div>
            <TrailMap trail={trail} height={390} livePosition={position} track={recordedPoints} />
            <div className="trek-map-legend">
              <span><i className="legend-route" /> TrailAtlas route</span>
              <span><i className="legend-live" /> Your recorded track</span>
              {position ? <span><i className="legend-pin" /> You are here</span> : null}
            </div>
          </section>

          <div className="trek-stat-grid">
            <div className="trek-stat-card">
              <span className="trek-stat-icon"><Icon name="route" size={19} /></span>
              <strong>{formatDistance(stats.distanceKm)}</strong>
              <small>Distance hiked</small>
            </div>
            <div className="trek-stat-card">
              <span className="trek-stat-icon"><Icon name="clock" size={19} /></span>
              <strong>{formatElapsed(elapsedSeconds)}</strong>
              <small>Moving time</small>
            </div>
            <div className="trek-stat-card">
              <span className="trek-stat-icon"><Icon name="elevation" size={19} /></span>
              <strong>{formatElevation(stats.elevationGainM)}</strong>
              <small>Elevation gain</small>
            </div>
            <div className="trek-stat-card">
              <span className="trek-stat-icon"><Icon name="check" size={19} /></span>
              <strong>{listProgress.done}/{listProgress.total}</strong>
              <small>Bucket list done</small>
            </div>
          </div>

          <section className="panel trek-next-card">
            <div className="trek-next-main">
              <span className="trek-next-icon"><Icon name="flag" size={19} /></span>
              <div>
                <span className="trek-mini-label">Next on your route</span>
                {nextStop ? (
                  <>
                    <strong>{nextStop.item.label}</strong>
                    <small>
                      {nextStopDistance || 'Tick it when you arrive'}
                      {nextStop.waypoint?.elevation ? ` · ${nextStop.waypoint.elevation} m` : ''}
                    </small>
                  </>
                ) : (
                  <>
                    <strong>All bucket-list stops complete</strong>
                    <small>Enjoy the view — you have earned it.</small>
                  </>
                )}
              </div>
            </div>
            {nextStop ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => toggleChecklistItem(nextStop.item.id)}
              >
                <Icon name="check" size={15} /> Mark reached
              </button>
            ) : null}
          </section>
        </div>

        <aside className="trek-secondary">
          <section className="panel trek-checklist-panel">
            <div className="panel-heading">
              <div>
                <h2>Bucket list</h2>
                <span className="muted-small">
                  {listProgress.done} of {listProgress.total} ticked as you go
                </span>
              </div>
              <span className="trek-list-count">{listProgress.percent}%</span>
            </div>
            <div className="trek-mini-progress">
              <span style={{ width: `${listProgress.percent}%` }} />
            </div>

            <form className="trek-add-item" onSubmit={handleAddCustomItem}>
              <label className="sr-only" htmlFor="trek-new-item">Add a bucket list item</label>
              <input
                id="trek-new-item"
                type="text"
                placeholder="Add your own must-do…"
                maxLength={160}
                value={newItem}
                onChange={(event) => setNewItem(event.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={!newItem.trim()}>
                <Icon name="plus" size={15} /> Add
              </button>
            </form>

            {checklist.length ? (
              <ul className="trek-checklist">
                {checklist.map((item) => (
                  <li key={item.id} className={item.done ? 'is-done' : ''}>
                    <button
                      type="button"
                      className="trek-check-toggle"
                      role="checkbox"
                      aria-checked={item.done}
                      onClick={() => toggleChecklistItem(item.id)}
                    >
                      <span className="trek-check-box">
                        {item.done ? <Icon name="check" size={14} /> : null}
                      </span>
                      <span className="trek-check-label">{item.label}</span>
                    </button>
                    <button
                      type="button"
                      className="icon-button trek-check-remove"
                      onClick={() => removeChecklistItem(item.id)}
                      aria-label={`Remove ${item.label}`}
                    >
                      <Icon name="close" size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="guide-empty">Your list is empty — add a must-do above or pick something from the local guide.</p>
            )}
            <p className="trek-list-hint">
              <Icon name="info" size={14} /> Waypoint stops tick themselves when you get within 180 m.
            </p>
          </section>

          <section className="panel trek-safety-card">
            <div className="trek-safety-head">
              <span className="trek-safety-icon"><Icon name="shield" size={20} /></span>
              <div>
                <h2>Safety &amp; rescue</h2>
                <span className="muted-small">Call, share live location, or log an SOS</span>
              </div>
            </div>
            <p>
              {trail.safetyNotes || 'Share your plan before heading out and check the weather at the trailhead.'}
            </p>
            {userContactPhone ? (
              <p className="trek-contact-line">
                <Icon name="phone" size={14} /> Emergency contact: {userContactName || 'Saved contact'} · {userContactPhone}
              </p>
            ) : (
              <p className="trek-contact-line">
                <Icon name="info" size={14} /> Add an emergency contact in your <Link to="/profile">profile</Link> for faster help.
              </p>
            )}
            <button type="button" className="btn btn-danger-soft btn-block" onClick={openSos}>
              <Icon name="siren" size={17} /> Open SOS &amp; safety tools
            </button>
          </section>
        </aside>
      </div>

      <section className="panel trek-guide-panel">
        <div className="panel-heading">
          <div>
            <h2>Best-reviewed locally</h2>
            <span className="muted-small">
              Stays, food and things to do around {guide?.region || trail.region || 'this trail'}
            </span>
          </div>
          <span className="trek-guide-note">
            <Icon name="star" size={14} filled /> Sorted by community reviews
          </span>
        </div>
        {guide ? (
          <GuideCards
            guide={guide}
            onAdd={handleAddGuidePlace}
            checklistLabels={checklistLabels}
            compact={false}
          />
        ) : (
          <p className="guide-empty">Loading local guide picks…</p>
        )}
        {guide?.tips?.length ? (
          <div className="trek-tips-grid">
            {guide.tips.map((tip) => (
              <article key={tip.title} className="trek-tip-card">
                <span className="trek-tip-icon"><Icon name="sparkles" size={16} /></span>
                <strong>{tip.title}</strong>
                <p>{tip.body}</p>
              </article>
            ))}
          </div>
        ) : null}
      </section>

      {sosOpen ? (
        <div
          className="trek-sheet-backdrop"
          role="presentation"
          onClick={() => setSosOpen(false)}
        >
          <section
            className="trek-sheet trek-sos-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sos-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="trek-sheet-head">
              <div>
                <span className="trek-sheet-kicker"><Icon name="siren" size={15} /> Emergency</span>
                <h2 id="sos-title">SOS &amp; safety</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setSosOpen(false)} aria-label="Close safety tools">
                <Icon name="close" size={18} />
              </button>
            </div>

            <div className="trek-sos-location">
              <Icon name="locate" size={18} />
              <div>
                <strong>{position ? 'Live location ready' : 'No GPS fix yet'}</strong>
                <span>
                  {position
                    ? `${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)} · ±${position.accuracy || '—'} m`
                    : 'Turn on GPS or move to open sky so responders can find you.'}
                </span>
              </div>
            </div>

            {sosStatus === 'sent' ? (
              <p className="trek-sos-success" role="status">
                <Icon name="check" size={16} /> SOS alert logged at {new Date().toLocaleTimeString('en-US')}. Now call an emergency line or share your message.
              </p>
            ) : null}
            {sosError ? <p className="form-error" role="alert">{sosError}</p> : null}

            <button
              type="button"
              className="trek-sos-primary"
              onClick={raiseSos}
              disabled={sosStatus === 'sending'}
            >
              <Icon name="siren" size={22} />
              <span>
                <strong>{sosStatus === 'sending' ? 'Sending SOS…' : sosStatus === 'sent' ? 'Send another SOS alert' : 'Send SOS alert'}</strong>
                <small>Logs your GPS location &amp; time on TrailAtlas</small>
              </span>
            </button>

            <div className="trek-sos-share-row">
              <button type="button" className="btn btn-outline btn-block" onClick={shareSosMessage}>
                <Icon name="share" size={16} /> Share / copy SOS message
              </button>
            </div>

            {userContactPhone ? (
              <div className="trek-emergency-contact">
                <div>
                  <span className="trek-mini-label">Your emergency contact</span>
                  <strong>{userContactName || 'Saved contact'}</strong>
                  <small>{userContactPhone}</small>
                </div>
                <div className="trek-emergency-contact-actions">
                  <a className="btn btn-primary btn-sm" href={`tel:${userContactPhone.replace(/[^+\d]/g, '')}`}>
                    <Icon name="phone" size={15} /> Call
                  </a>
                  <a
                    className="btn btn-outline btn-sm"
                    href={`sms:${userContactPhone.replace(/[^+\d]/g, '')}?body=${encodeURIComponent(sosMessage)}`}
                  >
                    <Icon name="send" size={15} /> Text SOS
                  </a>
                </div>
              </div>
            ) : (
              <p className="trek-sos-contact-hint">
                <Icon name="info" size={15} /> Add an emergency contact in your{' '}
                <Link to="/profile" onClick={() => setSosOpen(false)}>profile</Link> to call or text them with one tap.
              </p>
            )}

            <div className="trek-emergency-list">
              <h3>Nepal emergency lines</h3>
              {emergencyContacts.map((contact) => (
                <a key={contact.id} className="trek-emergency-row" href={`tel:${contact.tel || contact.number}`}>
                  <span className="trek-emergency-row-icon"><Icon name="phone" size={16} /></span>
                  <span className="trek-emergency-row-copy">
                    <strong>{contact.label}</strong>
                    <small>{contact.description || 'Emergency assistance'}</small>
                  </span>
                  <span className="trek-emergency-row-number">{contact.number}</span>
                </a>
              ))}
            </div>

            <p className="trek-sheet-footnote">
              <Icon name="info" size={14} /> This tool logs your alert and prepares a message, but it does not automatically call emergency services. Use a call button or ask someone nearby for help. If there is no signal, move to higher ground and try SMS.
            </p>
          </section>
        </div>
      ) : null}

      {finishOpen ? (
        <div
          className="trek-sheet-backdrop"
          role="presentation"
          onClick={() => {
            if (!finishing) setFinishOpen(false);
          }}
        >
          <section
            className="trek-sheet trek-finish-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="finish-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="trek-sheet-head">
              <div>
                <span className="trek-sheet-kicker"><Icon name="flag" size={15} /> Almost there</span>
                <h2 id="finish-title">Finish this trek?</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setFinishOpen(false)}
                disabled={finishing}
                aria-label="Keep trekking"
              >
                <Icon name="close" size={18} />
              </button>
            </div>
            <p className="trek-finish-copy">
              Your live stats will be saved as a hike in your passport and you will earn XP. You can add a note for future you.
            </p>
            <div className="trek-finish-stats">
              <div><strong>{formatElapsed(elapsedSeconds)}</strong><span>Time</span></div>
              <div><strong>{formatDistance(stats.distanceKm)}</strong><span>Distance</span></div>
              <div><strong>{formatElevation(stats.elevationGainM)}</strong><span>Elevation</span></div>
              <div><strong>{listProgress.done}/{listProgress.total}</strong><span>Bucket list</span></div>
            </div>
            <label className="field">
              <span>Trip note (optional)</span>
              <textarea
                rows={3}
                maxLength={2000}
                placeholder="How did it feel? Any trail conditions to remember?"
                value={finishNotes}
                onChange={(event) => setFinishNotes(event.target.value)}
              />
            </label>
            <div className="trek-sheet-actions">
              <button type="button" className="btn btn-outline" onClick={() => setFinishOpen(false)} disabled={finishing}>
                Keep trekking
              </button>
              <button type="button" className="btn btn-primary" onClick={confirmFinish} disabled={finishing}>
                <Icon name="check" size={16} /> {finishing ? 'Saving trek…' : 'Save trek & claim XP'}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
