import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatDate } from '@trail-atlas/shared';
import Icon from '../components/Icons';
import Stars, { StarInput } from '../components/Stars';
import FavouriteButton from '../components/FavouriteButton';
import TrailMap from '../components/TrailMap';
import { PageLoader } from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { api, assetUrl } from '../services/api';

export default function RouteDetailsPage() {
  const { routeId } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [trail, setTrail] = useState(null);
  const [viewer, setViewer] = useState({ isFavourite: false, review: null });
  const [reviews, setReviews] = useState({ items: [], summary: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewForm, setReviewForm] = useState({ rating: 0, title: '', comment: '' });
  const [reviewBusy, setReviewBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([api.trail(routeId), api.trailReviews(routeId)])
      .then(([trailResult, reviewResult]) => {
        if (!active) return;
        setTrail(trailResult.item);
        setViewer(trailResult.viewer || { isFavourite: false, review: null });
        setReviews({ items: reviewResult.items || [], summary: reviewResult.summary || null });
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

  return (
    <div className="detail-page">
      <div className="container">
        <Link className="back-link" to="/routes">
          <Icon name="arrow-left" size={16} /> Back to all routes
        </Link>

        <header className="detail-hero">
          {trail.coverImage || trail.coverImageUrl || trail.photos?.[0] ? (
            <img src={assetUrl(trail.coverImage || trail.coverImageUrl || trail.photos?.[0])} alt={trail.name} />
          ) : null}
          <div className="detail-hero-shade" />
          <div className="detail-hero-content">
            <div className="detail-badges">
              <span className={`badge badge-${trail.difficulty}`}>{trail.difficulty}</span>
              <span className="pill pill-light">{String(trail.routeType).replace(/-/g, ' ')}</span>
              {trail.featured ? <span className="pill pill-accent">Featured</span> : null}
            </div>
            <h1>{trail.name}</h1>
            <div className="detail-hero-meta">
              <span>
                <Icon name="map-pin" size={16} />
                {[trail.region, trail.country].filter(Boolean).join(', ')}
              </span>
              <span>
                <Stars value={trail.ratingAverage} count={trail.ratingCount} size={16} />
              </span>
            </div>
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
            <strong>{Math.round(trail.estimatedDurationMinutes / 60)}h</strong>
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
                  {trail.coordinates?.length ? `${trail.coordinates.length} waypoints` : 'Start point only'}
                </span>
              </div>
              <TrailMap trail={trail} height={420} />
            </section>

            <section className="panel">
              <h2>About this trail</h2>
              <p className="detail-description">
                {trail.description || trail.summary || 'A new hiking route ready to be explored.'}
              </p>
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
                        {review.title ? <h4>{review.title}</h4> : null}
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
                          window.location.assign('/dashboard');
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
                  <dd>{trail.estimatedDurationMinutes ? `${Math.round(trail.estimatedDurationMinutes / 60)} hours` : '—'}</dd>
                </div>
                <div>
                  <dt>Elevation</dt>
                  <dd>{trail.elevationGainM || 0} m gain</dd>
                </div>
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
    </div>
  );
}
