import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Icon from '../components/Icons';
import TrailForm from '../components/TrailForm';
import EmptyState, { PageLoader } from '../components/EmptyState';
import { api } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { usePageTitle } from '../hooks/usePageTitle';

export default function EditTrailPage() {
  usePageTitle('Edit trail · TrailAtlas');
  const { routeId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [trail, setTrail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .trail(routeId)
      .then((result) => {
        if (!active) return;
        setTrail(result.item);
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

  async function handleSubmit(payload) {
    setSubmitting(true);
    try {
      const result = await api.updateTrail(trail.slug || trail._id, payload);
      toast.success('Trail updated');
      navigate(`/routes/${result.item.slug || result.item._id}`);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <PageLoader label="Loading trail…" />;

  if (error || !trail) {
    return (
      <div className="container section">
        <EmptyState icon="alert" title="Trail not found" text={error || 'This trail could not be loaded.'} />
      </div>
    );
  }

  const ownerId = trail.createdBy?._id || trail.createdBy;
  if (String(ownerId) !== String(user.id)) {
    return (
      <div className="container section">
        <EmptyState
          icon="lock"
          title="You cannot edit this trail"
          text="Only the curator who published this route can make changes."
        />
      </div>
    );
  }

  return (
    <div className="page-hero page-hero-left">
      <div className="container">
        <div className="editor-heading">
          <div>
            <h1>Edit trail</h1>
            <p>Update route details, waypoints, and photos for {trail.name}.</p>
          </div>
          <span className="editor-badge">
            <Icon name="edit" size={17} /> Editing
          </span>
        </div>
        <TrailForm
          initialTrail={trail}
          onSubmit={handleSubmit}
          submitting={submitting}
          submitLabel="Save changes"
        />
      </div>
    </div>
  );
}
