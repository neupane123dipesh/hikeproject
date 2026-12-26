import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  DIFFICULTY_LABELS,
  TRAIL_CONDITIONS,
  TRAIL_CONDITION_LABELS,
  TRAIL_CONDITION_TONES,
  TRAIL_FEATURE_LABELS,
  WAYPOINT_TYPE_LABELS,
  formatDate,
  formatDuration,
  relativeTime,
  trailXp,
} from '@trail-atlas/shared';
import Icon from '../components/Icons';
import Stars, { StarInput } from '../components/Stars';
import FavouriteButton from '../components/FavouriteButton';
import TrailMap from '../components/TrailMap';
import ElevationProfile from '../components/ElevationProfile';
import WeatherCard from '../components/WeatherCard';
import GuideCards from '../components/GuideCards';
import { PageLoader } from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { usePageTitle } from '../hooks/usePageTitle';
import { api, assetUrl } from '../services/api';

export default function RouteDetailsPage() {
  const { routeId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [trail, setTrail] = useState(null);
  const [viewer, setViewer] = useState({ isFavourite: false, review: null });
  const [reviews, setReviews] = useState({ items: [], summary: null });
  const [reports, setReports] = useState({ items: [], summary: null });
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewForm, setReviewForm] = useState({ rating: 0, title: '', comment: '' });
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reportForm, setReportForm] = useState({ condition: 'clear', note: '' });
  const [reportBusy, setReportBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  usePageTitle(
    trail ? `${trail.name} · TrailAtlas` : 'Route details · TrailAtlas',
    trail?.summary || undefined,
  );

  useEffect(() => {
    let active = true;

    Promise.all([
      api.trail(routeId),
      api.trailReviews(routeId),
      api.trailReports(routeId).catch(() => ({ items: [], summary: null })),
      api.trailGuide(routeId).catch(() => null),
    ])
      .then(([trailResult, reviewResult, reportResult, guideResult]) => {
        if (!active) return;
        setTrail(trailResult.item);
        setViewer(trailResult.viewer || { isFavourite: false, review: null });
        setReviews({ items: reviewResult.items || [], summary: reviewResult.summary || null });
        setReports({ items: reportResult.items || [], summary: reportResult.summary || null });
        setGuide(guideResult?.item || null);
        if (trailResult.viewer?.review) {
          const existing = trailResult.viewer.review;
          setReviewForm({
            rating: existing.rating || 0,
            title: existing.title || '',
            comment: existing.comment || '',
          });
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setLoading(false);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [routeId]);

  async function refreshReviews() {
    const result = await api.trailReviews(routeId);
    setReviews({ items: result.items || [], summary: result.summary || null });
    if (result.summary) {
      setTrail((current) =>
        current
          ? {
              ...current,
              ratingAverage: result.summary.ratingAverage,
              ratingCount: result.summary.ratingCount,
            }
          : current,
      );
    }
  }

  async function submitReview(event) {
    event.preventDefault();
    if (!reviewForm.rating) {
      toast.error('Choose a star rating first');
      return;
    }
    setReviewBusy(true);
    try {
      const result = await api.upsertReview(routeId, reviewForm);
      setViewer((current) => ({ ...current, review: result.item }));
      await refreshReviews();
      toast.success('Thanks for sharing your experience');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReviewBusy(false);
    }
  }

  async function deleteReview(reviewId) {
    if (!window.confirm('Delete this review?')) return;
    try {
      await api.deleteReview(trail._id, reviewId);
      await refreshReviews();
      if (viewer.review?._id === reviewId) {
        setViewer((current) => ({ ...current, review: null }));
        setReviewForm({ rating: 0, title: '', comment: '' });
      }
      toast.success('Review deleted');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function refreshReports() {
    try {
      const result = await api.trailReports(routeId);
      setReports({ items: result.items || [], summary: result.summary || null });
    } catch {
      // Keep the last known reports if a refresh fails.
    }
  }

  async function submitReport(event) {
    event.preventDefault();
    setReportBusy(true);
    try {
      await api.createTrailReport(trail._id, reportForm);
      setReportForm({ condition: 'clear', note: '' });
      await refreshReports();
      toast.success('Condition report posted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReportBusy(false);
    }
  }

  async function deleteReport(reportId) {
    if (!window.confirm('Delete this condition report?')) return;
    try {
      await api.deleteTrailReport(trail._id, reportId);
      await refreshReports();
      toast.success('Condition report deleted');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function shareTrail() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: trail.name,
          text: trail.summary || `Explore ${trail.name} on TrailAtlas`,
          url,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied to clipboard');
    } catch {
      window.prompt('Copy this link', url);
    }
  }

  function downloadGpx() {
    const link = document.createElement('a');
    link.href = api.trailGpxUrl(trail.slug || trail._id);
    link.download = `${trail.slug || 'trail'}.gpx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function uploadPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const result = await api.uploadTrailPhoto(trail._id, file);
      setTrail(result.item);
      toast.success('Photo added');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  async function removePhoto(photoUrl) {
    if (!window.confirm('Remove this photo?')) return;
    try {
      const result = await api.removeTrailPhoto(trail._id, photoUrl);
      setTrail(result.item);
      toast.success('Photo removed');
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) return <PageLoader label="Loading route…" />;

  if (error || !trail) {
    return (
      <section className="container section">
        <div className="empty-state">
          <span className="empty-icon">
            <Icon name="alert" size={28} />
          </span>
          <h3>We could not find that route</h3>
          <p>{error || 'The trail may have been removed or is not published.'}</p>
          <Link className="btn btn-primary" to="/routes">
            Back to routes
          </Link>
        </div>
      </section>
    );
  }

  const author = trail.createdBy;
  const authorId = author?._id || author;
  const isOwner = user && String(authorId) === String(user.id);
  const photoList = trail.photos || [];
  const summary = reviews.summary;
  const xpReward = trailXp(trail);
  const startCoordinates =
    trail.startLocation?.coordinates?.length === 2
      ? trail.startLocation.coordinates
      : trail.coordinates?.[0]
        ? [trail.coordinates[0].longitude, trail.coordinates[0].latitude]
        : null;
  const mapsUrl = startCoordinates
    ? `https://www.google.com/maps/search/?api=1&query=${startCoordinates[1]},${startCoordinates[0]}`
    : null;
  const logHikeUrl = user ? `/dashboard?log=${encodeURIComponent(trail._id)}` : '/login';
  const trekPath = `/routes/${trail.slug || trail._id}/trek`;
  const trekUrl = user ? trekPath : '/login';
  const trekLinkState = user ? undefined : { from: trekPath };

  return (
    <div className="detail-page">
      <div className="container">
        <Link className="back-link" to="/routes">
          <Icon name="arrow-left" size={16} /> Back to all routes
        </Link>

        <header className="detail-hero detail-hero-editorial">
          <div className="detail-hero-media">
            {trail.coverImage || trail.coverImageUrl || trail.photos?.[0] ? (
              <img src={assetUrl(trail.coverImage || trail.coverImageUrl || trail.photos?.[0])} alt={trail.name} />
            ) : (
              <span className="detail-hero-fallback">
                <Icon name="mountain" size={46} />
                <span>Route photography</span>
              </span>
            )}
            <span className="detail-hero-plate">
              Route file / {trail.region || trail.country || 'Nepal'}
            </span>
          </div>
          <div className="detail-hero-content">
            <div className="detail-hero-copy">
              <p className="detail-eyebrow">
                <Icon name="map-pin" size={15} />
                {[trail.region, trail.country].filter(Boolean).join(', ')}
              </p>
              <div className="detail-badges">
                <span className={`badge badge-${trail.difficulty}`}>
                  {DIFFICULTY_LABELS[trail.difficulty] || trail.difficulty}
                </span>
                <span className="detail-tag">{String(trail.routeType).replace(/-/g, ' ')}</span>
                {trail.featured ? <span className="detail-tag detail-tag-strong">Field pick</span> : null}
                <span className="detail-tag detail-tag-xp">+{xpReward} XP</span>
              </div>
              <h1>{trail.name}</h1>
              {trail.summary ? <p className="detail-hero-summary">{trail.summary}</p> : null}
            </div>
            <aside className="detail-hero-rating" aria-label="Community rating">
              <span className="detail-rating-label">Hiker rating</span>
              <strong>{trail.ratingAverage ? Number(trail.ratingAverage).toFixed(1) : '—'}</strong>
              <Stars value={trail.ratingAverage || 0} size={17} showValue={false} />
              <span className="detail-rating-count">
                {trail.ratingCount ? `${trail.ratingCount} review${trail.ratingCount === 1 ? '' : 's'}` : 'No reviews yet'}
              </span>
            </aside>
          </div>
        </header>

        <div className="detail-stats">
          <div>
            <span className="stat-icon"><Icon name="route" size={19} /></span>
            <strong>{trail.distanceKm} km</strong>
            <small>Distance</small>
          </div>
          <div>
            <span className="stat-icon"><Icon name="elevation" size={19} /></span>
            <strong>{trail.elevationGainM || 0} m</strong>
            <small>Elevation gain</small>
          </div>
          <div>
            <span className="stat-icon"><Icon name="mountain" size={19} /></span>
            <strong>{trail.maxAltitudeM ? `${trail.maxAltitudeM} m` : '—'}</strong>
            <small>Max altitude</small>
          </div>
          <div>
            <span className="stat-icon"><Icon name="clock" size={19} /></span>
            <strong>{formatDuration(trail.estimatedDurationMinutes)}</strong>
            <small>Estimated time</small>
          </div>
          <div>
            <span className="stat-icon"><Icon name="flag" size={19} /></span>
            <strong>{String(trail.routeType).replace(/-/g, ' ')}</strong>
            <small>Route type</small>
          </div>
        </div>

        <div className="detail-layout">
          <div className="detail-main">
            <section className="panel">
              <div className="panel-heading">
                <h2>Route map</h2>
                <span className="muted-small">
                  {trail.coordinates?.length
                    ? `${trail.coordinates.length} route points${trail.waypoints?.length ? ` · ${trail.waypoints.length} waypoints` : ''}`
                    : 'Start point only'}
                </span>
              </div>
              <TrailMap trail={trail} height={420} />
            </section>

            <section className="panel">
              <div className="panel-heading">
                <h2>Elevation profile</h2>
                <span className="muted-small">Distance vs altitude</span>
              </div>
              <ElevationProfile trail={trail} />
            </section>

            <WeatherCard trailSlug={trail.slug || trail._id} />

            {guide ? (
              <section className="panel detail-guide-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Best-reviewed locally</h2>
                    <span className="muted-small">
                      Stays, food &amp; things to do around {guide.region || trail.region}
                    </span>
                  </div>
                  <Link className="btn btn-outline btn-sm" to={trekUrl} state={trekLinkState}>
                    <Icon name="navigation" size={15} /> Plan in Trek Mode
                  </Link>
                </div>
                <GuideCards guide={guide} compact initialTab="stay" />
              </section>
            ) : null}

            <section className="panel">
              <h2>About this trail</h2>
              <p className="detail-description">
                {trail.description || trail.summary || 'A new hiking route ready to be explored.'}
              </p>
              {trail.features?.length ? (
                <div className="highlight-block">
                  <h3>Accessibility &amp; features</h3>
                  <div className="feature-tags">
                    {trail.features.map((feature) => (
                      <span key={feature} className="feature-tag">
                        <Icon name="check" size={14} /> {TRAIL_FEATURE_LABELS[feature] || feature}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
              {trail.highlights?.length ? (
                <div className="highlight-block">
                  <h3>Highlights</h3>
                  <div className="highlight-grid">
                    {trail.highlights.map((item) => (
                      <span key={item} className="highlight-item">
                        <Icon name="check" size={15} /> {item}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
              {trail.tags?.length ? (
                <div className="tag-row">
                  {trail.tags.map((tag) => (
                    <span key={tag} className="tag">
                      #{tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </section>

            {trail.waypoints?.length ? (
              <section className="panel">
                <div className="panel-heading">
                  <h2>Waypoints</h2>
                  <span className="muted-small">{trail.waypoints.length} stops</span>
                </div>
                <ol className="waypoint-list">
                  {trail.waypoints.map((waypoint, index) => (
                    <li key={`${waypoint.name}-${index}`}>
                      <span className="waypoint-index">{index + 1}</span>
                      <div>
                        <strong>{waypoint.name}</strong>
                        <small>
                          {WAYPOINT_TYPE_LABELS[waypoint.type] || 'Waypoint'}
                          {waypoint.elevation ? ` · ${waypoint.elevation} m` : ''}
                        </small>
                        {waypoint.description ? <p>{waypoint.description}</p> : null}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            {trail.gettingThere || trail.safetyNotes || trail.permits ? (
              <section className="panel">
                <h2>Know before you go</h2>
                <div className="info-grid">
                  {trail.bestSeason ? (
                    <div className="info-card">
                      <span className="feature-icon"><Icon name="calendar" size={20} /></span>
                      <h3>Best season</h3>
                      <p>{trail.bestSeason}</p>
                    </div>
                  ) : null}
                  {trail.permits ? (
                    <div className="info-card">
                      <span className="feature-icon"><Icon name="shield" size={20} /></span>
                      <h3>Permits</h3>
                      <p>{trail.permits}</p>
                    </div>
                  ) : null}
                  {trail.gettingThere ? (
                    <div className="info-card">
                      <span className="feature-icon"><Icon name="map" size={20} /></span>
                      <h3>Getting there</h3>
                      <p>{trail.gettingThere}</p>
                    </div>
                  ) : null}
                  {trail.safetyNotes ? (
                    <div className="info-card">
                      <span className="feature-icon"><Icon name="alert" size={20} /></span>
                      <h3>Safety notes</h3>
                      <p>{trail.safetyNotes}</p>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            {photoList.length || isOwner ? (
              <section className="panel">
                <div className="panel-heading">
                  <h2>Photos</h2>
                  {isOwner ? (
                    <label className="btn btn-outline btn-sm upload-trigger">
                      <Icon name="camera" size={16} />
                      {uploading ? 'Uploading…' : 'Add photo'}
                      <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={uploadPhoto} hidden />
                    </label>
                  ) : null}
                </div>
                {photoList.length ? (
                  <div className="photo-gallery">
                    {photoList.map((photo) => (
                      <figure key={photo}>
                        <img
                          src={assetUrl(photo)}
                          alt={`${trail.name} trail photo`}
                          loading="lazy"
                        />
                        {isOwner ? (
                          <button type="button" className="photo-remove" onClick={() => removePhoto(photo)} aria-label="Remove photo">
                            <Icon name="close" size={15} />
                          </button>
                        ) : null}
                      </figure>
                    ))}
                  </div>
                ) : (
                  <p className="muted">No photos yet. Be the first to add one.</p>
                )}
              </section>
            ) : null}

            <section className="panel" id="conditions">
              <div className="panel-heading">
                <h2>Trail conditions</h2>
                {reports.summary?.total ? (
                  <span className="muted-small">
                    {reports.summary.total} recent report{reports.summary.total === 1 ? '' : 's'}
                  </span>
                ) : null}
              </div>

              {reports.summary?.counts && Object.keys(reports.summary.counts).length ? (
                <div className="condition-summary">
                  {TRAIL_CONDITIONS.filter((item) => reports.summary.counts[item.value]).map((item) => (
                    <span
                      key={item.value}
                      className={`condition-badge tone-${item.tone}`}
                    >
                      {item.label} · {reports.summary.counts[item.value]}
                    </span>
                  ))}
                </div>
              ) : null}

              {user ? (
                <form className="report-form" onSubmit={submitReport}>
                  <div className="field">
                    <span>How are conditions right now?</span>
                    <div className="chip-options">
                      {TRAIL_CONDITIONS.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          className={`chip condition-chip tone-${item.tone} ${reportForm.condition === item.value ? 'is-active' : ''}`}
                          onClick={() =>
                            setReportForm((current) => ({ ...current, condition: item.value }))
                          }
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="field">
                    <span>Note (optional)</span>
                    <textarea
                      rows={2}
                      maxLength={600}
                      placeholder="Trail is muddy above the teahouse; stream crossing is high."
                      value={reportForm.note}
                      onChange={(event) =>
                        setReportForm((current) => ({ ...current, note: event.target.value }))
                      }
                    />
                  </label>
                  <div className="form-actions">
                    <button className="btn btn-primary" type="submit" disabled={reportBusy}>
                      {reportBusy ? 'Posting…' : 'Post condition report'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="review-cta">
                  <p>
                    Been out recently? <Link to="/login">Sign in</Link> to share current trail conditions.
                  </p>
                </div>
              )}

              <div className="report-list">
                {reports.items.length ? (
                  reports.items.map((report) => {
                    const reportUser = report.user;
                    const reportUserId = reportUser?._id || reportUser;
                    const canDelete =
                      user &&
                      (String(reportUserId) === String(user.id) || isOwner || user.role === 'admin');
                    return (
                      <article className="report-card" key={report._id}>
                        <div className="report-card-head">
                          <div className="review-author">
                            <span className="avatar">
                              {(reportUser?.name || 'H').slice(0, 1).toUpperCase()}
                            </span>
                            <div>
                              <strong>{reportUser?.name || 'Hiker'}</strong>
                              <small>{relativeTime(report.createdAt)}</small>
                            </div>
                          </div>
                          <div className="report-card-actions">
                            <span
                              className={`condition-badge tone-${TRAIL_CONDITION_TONES[report.condition] || 'info'}`}
                            >
                              {TRAIL_CONDITION_LABELS[report.condition] || report.condition}
                            </span>
                            {canDelete ? (
                              <button
                                type="button"
                                className="icon-button"
                                onClick={() => deleteReport(report._id)}
                                aria-label="Delete condition report"
                              >
                                <Icon name="trash" size={16} />
                              </button>
                            ) : null}
                          </div>
                        </div>
                        {report.note ? <p>{report.note}</p> : null}
                      </article>
                    );
                  })
                ) : (
                  <p className="muted">
                    No recent condition reports. Share what you saw to help other hikers.
                  </p>
                )}
              </div>
            </section>

            <section className="panel" id="reviews">
              <div className="panel-heading">
                <h2>Reviews</h2>
                {summary?.ratingCount ? (
                  <span className="muted-small">{summary.ratingCount} hiker{summary.ratingCount === 1 ? '' : 's'} reviewed</span>
                ) : null}
              </div>

              <div className="review-summary">
                <div className="review-score">
                  <strong>{summary?.ratingAverage ? summary.ratingAverage.toFixed(1) : '—'}</strong>
                  <Stars value={summary?.ratingAverage || 0} showValue={false} size={18} />
                  <span>{summary?.ratingCount ? `${summary.ratingCount} reviews` : 'No reviews yet'}</span>
                </div>
                <div className="review-bars">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = summary?.distribution?.[star] || 0;
                    const total = summary?.ratingCount || 0;
                    const width = total ? Math.round((count / total) * 100) : 0;
                    return (
                      <div key={star} className="review-bar-row">
                        <span>{star}★</span>
                        <div className="review-bar">
                          <span style={{ width: `${width}%` }} />
                        </div>
                        <span className="review-bar-count">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {user ? (
                <form className="review-form" onSubmit={submitReview}>
                  <h3>{viewer.review ? 'Update your review' : 'Share your experience'}</h3>
                  <StarInput
                    value={reviewForm.rating}
                    onChange={(rating) => setReviewForm((current) => ({ ...current, rating }))}
                  />
                  <div className="field-row">
                    <label className="field">
                      <span>Title</span>
                      <input
                        type="text"
                        maxLength={120}
                        placeholder="Sum up your hike"
                        value={reviewForm.title}
                        onChange={(event) => setReviewForm((current) => ({ ...current, title: event.target.value }))}
                      />
                    </label>
                  </div>
                  <label className="field">
                    <span>Your review</span>
                    <textarea
                      rows={4}
                      maxLength={2000}
                      placeholder="What should other hikers know?"
                      value={reviewForm.comment}
                      onChange={(event) => setReviewForm((current) => ({ ...current, comment: event.target.value }))}
                    />
                  </label>
                  <div className="form-actions">
                    <button className="btn btn-primary" type="submit" disabled={reviewBusy}>
                      {reviewBusy ? 'Saving…' : viewer.review ? 'Update review' : 'Post review'}
                    </button>
                    {viewer.review ? (
                      <button type="button" className="btn btn-ghost" onClick={() => deleteReview(viewer.review._id)}>
                        Delete my review
                      </button>
                    ) : null}
                  </div>
                </form>
              ) : (
                <div className="review-cta">
                  <p>
                    Been on this trail? <Link to="/login">Sign in</Link> to leave a review and help other hikers.
                  </p>
                </div>
              )}

              <div className="review-list">
                {reviews.items.length ? (
                  reviews.items.map((review) => {
                    const reviewUser = review.user;
                    const reviewUserId = reviewUser?._id || reviewUser;
                    const canDelete = user && (String(reviewUserId) === String(user.id) || isOwner);
                    return (
                      <article className="review-card" key={review._id}>
                        <div className="review-card-head">
                          <div className="review-author">
                            <span className="avatar">
                              {(reviewUser?.name || 'H').slice(0, 1).toUpperCase()}
                            </span>
                            <div>
                              <strong>{reviewUser?.name || 'Hiker'}</strong>
                              <small>{formatDate(review.createdAt)}</small>
                            </div>
                          </div>
                          <div className="review-card-actions">
                            <Stars value={review.rating} showValue={false} size={15} />
                            {canDelete ? (
                              <button
                                type="button"
                                className="icon-button"
                                onClick={() => deleteReview(review._id)}
                                aria-label="Delete review"
                              >
                                <Icon name="trash" size={16} />
                              </button>
                            ) : null}
                          </div>
                        </div>
                        {review.title ? <h3>{review.title}</h3> : null}
                        {review.comment ? <p>{review.comment}</p> : null}
                      </article>
                    );
                  })
                ) : (
                  <p className="muted">No reviews yet. Be the first to share your experience.</p>
                )}
              </div>
            </section>
          </div>

          <aside className="detail-side">
            <div className="panel sticky-card">
              <Link className="btn btn-primary trek-start-cta" to={trekUrl} state={trekLinkState}>
                <Icon name="navigation" size={17} />
                <span>{user ? 'Start Trek Mode' : 'Sign in to start Trek Mode'}</span>
              </Link>
              <div className="side-actions">
                <FavouriteButton
                  trailId={trail._id}
                  initial={viewer.isFavourite}
                  className="btn btn-outline"
                  label="Save route"
                  savedLabel="Saved"
                />
                {isOwner ? (
                  <>
                    <Link className="btn btn-primary btn-sm" to={`/routes/${trail.slug || trail._id}/edit`}>
                      <Icon name="edit" size={16} /> Edit trail
                    </Link>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm danger"
                      onClick={async () => {
                        if (!window.confirm('Delete this trail permanently?')) return;
                        try {
                          await api.deleteTrail(trail._id);
                          toast.success('Trail deleted');
                          navigate('/dashboard');
                        } catch (err) {
                          toast.error(err.message);
                        }
                      }}
                    >
                      <Icon name="trash" size={16} /> Delete
                    </button>
                  </>
                ) : null}
              </div>

              <div className="side-share-actions">
                <button type="button" className="btn btn-outline btn-sm" onClick={shareTrail}>
                  <Icon name="share" size={16} /> Share
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={downloadGpx}>
                  <Icon name="download" size={16} /> Download GPX
                </button>
                {mapsUrl ? (
                  <a
                    className="btn btn-outline btn-sm"
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Icon name="external" size={16} /> Open in Maps
                  </a>
                ) : null}
              </div>

              <div className="quest-card">
                <div className="quest-card-head">
                  <span className="quest-label">
                    <Icon name="flag" size={15} /> Trail reward
                  </span>
                  <strong className="quest-xp">+{xpReward} XP</strong>
                </div>
                <p>
                  {trail.difficulty === 'hard' || trail.difficulty === 'expert'
                    ? 'A demanding climb. Log it to claim your XP and add the ascent to your passport.'
                    : 'Log this hike to claim your XP and add the distance to your passport.'}
                </p>
                <Link
                  className={`btn btn-sm btn-block ${user ? 'btn-accent' : 'btn-outline'}`}
                  to={logHikeUrl}
                >
                  <Icon name="flag" size={15} /> {user ? 'Log this hike' : 'Sign in to collect XP'}
                </Link>
              </div>

              <h3>Trail facts</h3>
              <dl className="fact-list">
                <div>
                  <dt>Difficulty</dt>
                  <dd>{trail.difficulty}</dd>
                </div>
                <div>
                  <dt>Route type</dt>
                  <dd>{String(trail.routeType).replace(/-/g, ' ')}</dd>
                </div>
                <div>
                  <dt>Best season</dt>
                  <dd>{trail.bestSeason || 'Check locally'}</dd>
                </div>
                <div>
                  <dt>Duration</dt>
                  <dd>{formatDuration(trail.estimatedDurationMinutes)}</dd>
                </div>
                <div>
                  <dt>Elevation</dt>
                  <dd>{trail.elevationGainM || 0} m gain</dd>
                </div>
                {trail.features?.length ? (
                  <div>
                    <dt>Features</dt>
                    <dd>{trail.features.map((feature) => TRAIL_FEATURE_LABELS[feature] || feature).join(', ')}</dd>
                  </div>
                ) : null}
              </dl>

              {author?.name ? (
                <div className="author-card">
                  <span className="avatar">{author.name.slice(0, 1).toUpperCase()}</span>
                  <div>
                    <small>Curated by</small>
                    <strong>{author.name}</strong>
                    <small>{formatDate(trail.createdAt)}</small>
                  </div>
                </div>
              ) : null}

              <p className="side-note">
                <Icon name="info" size={15} /> Trail conditions change with the seasons. Confirm
                access and safety with local guides before you go.
              </p>
            </div>
          </aside>
        </div>
      </div>

      <div className="detail-mobile-bar">
        <FavouriteButton
          trailId={trail._id}
          initial={viewer.isFavourite}
          className="btn btn-outline btn-sm"
          label="Save"
          savedLabel="Saved"
        />
        <button
          type="button"
          className="btn btn-outline btn-sm detail-mobile-icon"
          onClick={shareTrail}
          aria-label="Share this trail"
        >
          <Icon name="share" size={17} />
        </button>
        <Link className="btn btn-primary btn-sm detail-mobile-log" to={trekUrl} state={trekLinkState}>
          <Icon name="navigation" size={16} /> Start trek
        </Link>
      </div>
    </div>
  );
}
