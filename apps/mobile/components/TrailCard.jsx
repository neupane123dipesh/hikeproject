import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { formatDistance, formatDuration, formatElevation } from '@trail-atlas/shared';
import { colors, difficultyColors } from '../constants/theme';
import { assetUrl } from '../services/api';

export default function TrailCard({ trail }) {
  const href = {
    pathname: '/routes/[routeId]',
    params: { routeId: trail.slug || trail._id },
  };
  const cover = assetUrl(trail.coverImage || trail.coverImageUrl);
  const location = [trail.region, trail.country].filter(Boolean).join(', ');

  return (
    <Link href={href} asChild>
      <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
        {cover ? (
          <Image source={{ uri: cover }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={[styles.image, styles.imageFallback]}>
            <Text style={styles.imageFallbackText}>TrailAtlas</Text>
          </View>
        )}
        <View style={styles.body}>
          <View style={styles.topRow}>
            <Text style={styles.location} numberOfLines={1}>
              {location || 'Nepal'}
            </Text>
            <View style={[styles.badge, { backgroundColor: difficultyColors[trail.difficulty] || colors.forest }]}>
              <Text style={styles.badgeText}>{trail.difficulty}</Text>
            </View>
          </View>
          <Text style={styles.name} numberOfLines={2}>
            {trail.name}
          </Text>
          {trail.summary ? (
            <Text style={styles.summary} numberOfLines={2}>
              {trail.summary}
            </Text>
          ) : null}
          <View style={styles.stats}>
            <Text style={styles.stat}>{formatDistance(trail.distanceKm)}</Text>
            <Text style={styles.stat}>{formatDuration(trail.estimatedDurationMinutes)}</Text>
            <Text style={styles.stat}>{formatElevation(trail.elevationGainM)} gain</Text>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: 16,
  },
  pressed: { opacity: 0.9 },
  image: { width: '100%', height: 160, backgroundColor: colors.creamDark },
  imageFallback: { alignItems: 'center', justifyContent: 'center' },
  imageFallbackText: { color: colors.muted, fontWeight: '700', letterSpacing: 1 },
  body: { padding: 16, gap: 6 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  location: { flex: 1, color: colors.clayDark, fontSize: 11, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  badge: { borderRadius: 999, paddingVertical: 3, paddingHorizontal: 10 },
  badgeText: { color: colors.white, fontSize: 10, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8 },
  name: { color: colors.forest, fontSize: 20, fontWeight: '800', lineHeight: 25 },
  summary: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 },
  stat: { color: colors.ink, fontSize: 12, fontWeight: '700' },
});
