import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../components/Icons';
import TrailForm from '../components/TrailForm';
import { api } from '../services/api';
import { useToast } from '../hooks/useToast';
import { usePageTitle } from '../hooks/usePageTitle';

export default function CreateTrailPage() {
  usePageTitle('Publish a trail · TrailAtlas');
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(payload) {
    setSubmitting(true);
    try {
      const result = await api.createTrail(payload);
      toast.success('Trail published — thanks for sharing!');
      navigate(`/routes/${result.item.slug || result.item._id}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-hero page-hero-left">
      <div className="container">
        <div className="editor-heading">
          <div>
            <h1>Publish a trail</h1>
            <p>Give other hikers the details you wish you had before your first visit.</p>
          </div>
          <span className="editor-badge">
            <Icon name="compass" size={17} /> Trail curator
          </span>
        </div>
        <TrailForm onSubmit={handleSubmit} submitting={submitting} submitLabel="Publish trail" />
      </div>
    </div>
  );
}
