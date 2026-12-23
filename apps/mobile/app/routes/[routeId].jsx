import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import {
  formatDistance,
  formatDuration,
  formatElevation,
  ROUTE_TYPE_LABELS,
} from '@trail-atlas/shared';
import { ErrorState, LoadingState } from '../../components/States';
import { useAuth } from '../../hooks/useAuth';
import { assetUrl, mobileApi } from '../../services/api';
import { colors, difficultyColors } from '../../constants/theme';

function InfoBlock({ title, children }) {
  if (!children) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {typeof children === 'string' ? <Text style={styles.paragraph}>{children}</Text> : children}
    </View>
  );
}

export default function RouteDetailsScreen() {
  const { routeId } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [trail, setTrail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setError('');
    const result = await mobileApi.trail(routeId);
    setTrail(result.item || result.trail || result);
  }, [routeId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setTrail(null);
    mobileApi
      .trail(routeId)
      .then((result) => {
        if (active) setTrail(result.item || result.trail || result);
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
  }, [routeId, reloadKey]);

  async function toggleFavourite() {
    if (!user) {
      router.push('/login');
      return;
    }
    if (saving) return;
    setSaving(true);
    setSaveError('');
    try {
      if (trail.isFavourite) {
        const result = await mobileApi.unfavourite(trail._id);
        setTrail((current) => ({
          ...current,
          isFavourite: false,
          favouriteCount: result.favouriteCount ?? current.favouriteCount,
        }));
      } else {
        const result = await mobileApi.favourite(trail._id);
        setTrail((current) => ({
          ...current,
          isFavourite: true,
          favouriteCount: result.favouriteCount ?? current.favouriteCount,
        }));
      }
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function openInMaps() {
    const coords = trail.startLocation?.coordinates;
    let lat;
    let lng;
    if (Array.isArray(coords) && coords.length === 2) {
      [lng, lat] = coords;
    } else if (trail.coordinates?.[0]) {
      lat = trail.coordinates[0].latitude;
      lng = trail.coordinates[0].longitude;
    }
    if (lat === undefined || lng === undefined) return;
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`,
    ).catch(() => setSaveError('Could not open maps.'));
  }

  if (loading) return <LoadingState label="Loading route…" />;
  if (error || !trail) {
    return (
      <ErrorState
        message={error || 'This route could not be found.'}
        onRetry={() => setReloadKey((value) => value + 1)}
      />
    );
  }

  const cover = assetUrl(trail.coverImage || trail.coverImageUrl);
  const location = [trail.region, trail.country].filter(Boolean).join(', ');
  const hasCoords = Boolean(
    trail.startLocation?.coordinates?.length === 2 || trail.coordinates?.[0],
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {cover ? (
        <Image source={{ uri: cover }} style={styles.cover} resizeMode="cover" />
      ) : (
        <View style={[styles.cover, styles.coverFallback]}>
          <Text style={styles.coverFallbackText}>TrailAtlas</Text>
        </View>
      )}

      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text style={styles.location}>{location || 'Nepal'}</Text>
          <View style={[styles.badge, { backgroundColor: difficultyColors[trail.difficulty] || colors.forest }]}>
            <Text style={styles.badgeText}>{trail.difficulty}</Text>
          </View>
        </View>
        <Text style={styles.title}>{trail.name}</Text>
        {trail.summary ? <Text style={styles.summary}>{trail.summary}</Text> : null}

        <View style={styles.statsGrid}>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{formatDistance(trail.distanceKm)}</Text>
            <Text style={styles.statLabel}>Distance</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{formatDuration(trail.estimatedDurationMinutes)}</Text>
            <Text style={styles.statLabel}>Duration</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{formatElevation(trail.elevationGainM)}</Text>
            <Text style={styles.statLabel}>Ascent</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{formatElevation(trail.maxAltitudeM)}</Text>
            <Text style={styles.statLabel}>Max altitude</Text>
          </View>
        </View>

        <View style={styles.factsRow}>
          {trail.routeType ? (
            <Text style={styles.fact}>
              {ROUTE_TYPE_LABELS[trail.routeType] || trail.routeType}
            </Text>
          ) : null}
          {trail.bestSeason ? <Text style={styles.fact}>{trail.bestSeason}</Text> : null}
          {trail.ratingCount ? (
            <Text style={styles.fact}>
              ★ {Number(trail.ratingAverage || 0).toFixed(1)} ({trail.ratingCount})
            </Text>
          ) : null}
        </View>

        <View style={styles.actions}>
          <Pressable
            style={[styles.saveButton, trail.isFavourite && styles.saveButtonActive]}
            onPress={toggleFavourite}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={trail.isFavourite ? colors.forest : colors.white} />
            ) : (
              <Text style={[styles.saveButtonText, trail.isFavourite && styles.saveButtonTextActive]}>
                {trail.isFavourite ? '♥ Saved' : '♡ Save route'}
                {trail.favouriteCount ? ` · ${trail.favouriteCount}` : ''}
              </Text>
            )}
          </Pressable>
          {hasCoords ? (
            <Pressable style={styles.mapsButton} onPress={openInMaps}>
              <Text style={styles.mapsButtonText}>Open in Maps</Text>
            </Pressable>
          ) : null}
        </View>
        {saveError ? <Text style={styles.error}>{saveError}</Text> : null}
        {!user ? (
          <Link href="/login" style={styles.loginHint}>
            Sign in to save routes and track your hikes →
          </Link>
        ) : null}

        <InfoBlock title="About this route">
          {trail.description ? <Text style={styles.paragraph}>{trail.description}</Text> : null}
        </InfoBlock>

        <InfoBlock title="Highlights">
          {trail.highlights?.length ? (
            <View style={styles.list}>
              {trail.highlights.map((item, index) => (
                <View key={`${item}-${index}`} style={styles.listRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.listText}>{item}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </InfoBlock>

        <InfoBlock title="Permits">{trail.permits}</InfoBlock>
        <InfoBlock title="Getting there">{trail.gettingThere}</InfoBlock>
        <InfoBlock title="Safety notes">{trail.safetyNotes}</InfoBlock>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { paddingBottom: 48 },
  cover: { width: '100%', height: 240, backgroundColor: colors.creamDark },
  coverFallback: { alignItems: 'center', justifyContent: 'center' },
  coverFallbackText: { color: colors.muted, fontWeight: '800', letterSpacing: 1 },
  body: { padding: 20, gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  location: {
    flex: 1,
    color: colors.clayDark,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  badge: { borderRadius: 999, paddingVertical: 4, paddingHorizontal: 11 },
  badgeText: { color: colors.white, fontSize: 10, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8 },
  title: { color: colors.forest, fontSize: 30, lineHeight: 35, fontWeight: '800' },
  summary: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  statCell: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
  },
  statValue: { color: colors.forest, fontSize: 18, fontWeight: '800' },
  statLabel: { marginTop: 3, color: colors.muted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  factsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  fact: {
    backgroundColor: colors.creamDark,
    color: colors.ink,
    fontSize: 12,
    fontWeight: '700',
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 999,
    overflow: 'hidden',
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  saveButton: {
    backgroundColor: colors.forest,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 22,
    minWidth: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonActive: { backgroundColor: colors.creamDark, borderWidth: 1, borderColor: colors.forest },
  saveButtonText: { color: colors.white, fontWeight: '800' },
  saveButtonTextActive: { color: colors.forest },
  mapsButton: {
    borderWidth: 1,
    borderColor: colors.forest,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 22,
  },
  mapsButtonText: { color: colors.forest, fontWeight: '800' },
  error: { color: colors.danger, fontSize: 13 },
  loginHint: { color: colors.clayDark, fontWeight: '700', fontSize: 13, marginTop: 2 },
  section: { marginTop: 18 },
  sectionTitle: { color: colors.forest, fontSize: 19, fontWeight: '800', marginBottom: 8 },
  paragraph: { color: colors.ink, fontSize: 15, lineHeight: 24 },
  list: { gap: 8 },
  listRow: { flexDirection: 'row', gap: 8 },
  bullet: { color: colors.clay, fontWeight: '800', fontSize: 15, lineHeight: 23 },
  listText: { flex: 1, color: colors.ink, fontSize: 15, lineHeight: 23 },
});
